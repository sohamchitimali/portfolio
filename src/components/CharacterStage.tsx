import { useEffect, useRef, useState } from 'react'
import { ChevronUp, Eye, EyeOff } from 'lucide-react'
import { CharacterCanvas } from './CharacterCanvas'
import { clamp, easeOutCubic, lerp, type PoseState } from '../rig/kinematics'

interface CharacterStageProps {
  activeSection: string
}

const SECTION_LINES: Record<string, string> = {
  hero: 'Scroll down — I am tagging along!',
  projects: 'Projects! Tap DETAILS on any build.',
  experience: 'Hitachi Digital & Viswam.AI.',
  skills: 'Python, TypeScript, Java & GenAI.',
  achievements: 'Hackathons & certifications.',
  footer: 'Want to collaborate? Reach out!',
}

type LocState =
  | 'inside'
  | 'lower-wave'
  | 'climbing-out'
  | 'climbing-in'
  | 'raise-wave'
  | 'outside'
type MotionPhase = 'still' | 'crouch' | 'airborne' | 'land'

export function CharacterStage({ activeSection }: CharacterStageProps) {
  const slotRef = useRef<HTMLDivElement | null>(null)
  const jumperRef = useRef<HTMLDivElement | null>(null)
  const ledgeRef = useRef<HTMLDivElement | null>(null)

  const poseRef = useRef<PoseState>('wave')
  const phaseProgressRef = useRef<number>(0)
  const dustBurstRef = useRef<number>(0)
  const airborneRef = useRef<boolean>(false)

  const [departed, setDeparted] = useState(false)
  const [lockedInBox, setLockedInBox] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setReducedMotion(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    let locState: LocState = 'inside'
    let phase: MotionPhase = 'still'
    let phaseStart = performance.now()
    let worldX = 0
    let worldY = 0
    let fromX = 0
    let fromY = 0
    let toX = 0
    let toY = 0
    let rafId = 0

    const getDims = () => {
      const vw = window.innerWidth
      const vh = window.innerHeight
      const charW = vw < 680 ? 156 : 194
      const charH = Math.round(charW * (320 / 220))
      const sideX = Math.max(8, vw - charW - (vw < 680 ? 6 : 16))
      return { vw, vh, charW, charH, sideX }
    }

    const startTransition = (
      nextLoc: LocState,
      nextPhase: MotionPhase,
      tx: number,
      ty: number,
      now: number,
    ) => {
      locState = nextLoc
      phase = nextPhase
      phaseStart = now
      fromX = worldX
      fromY = worldY
      toX = tx
      toY = ty
    }

    const tick = (now: number) => {
      const slot = slotRef.current
      const jumper = jumperRef.current
      const ledge = ledgeRef.current
      if (!slot || !jumper) return

      const { vh, charW, charH, sideX } = getDims()
      const slotRect = slot.getBoundingClientRect()
      const homeX = slotRect.left
      const homeY = slotRect.top + window.scrollY
      const docHeight = document.documentElement.scrollHeight

      if (reducedMotion || lockedInBox) {
        locState = 'inside'
        phase = 'still'
        poseRef.current = 'wave'
        phaseProgressRef.current = 0
        airborneRef.current = false
        jumper.style.position = 'relative'
        jumper.style.left = ''
        jumper.style.top = ''
        jumper.style.width = '100%'
        jumper.style.height = '100%'
        jumper.style.zIndex = ''
        if (ledge) ledge.style.opacity = '0'
        setDeparted(false)
        if (!reducedMotion) {
          rafId = requestAnimationFrame(tick)
        }
        return
      }

      const sy = window.scrollY

      if (locState === 'inside') {
        worldX = homeX
        worldY = homeY
        poseRef.current = 'wave'
        phaseProgressRef.current = 0
        airborneRef.current = false
        setDeparted(false)

        if (sy > 55) {
          // Smoothly lower waving arm & prepare crouch BEFORE jumping out
          locState = 'lower-wave'
          phase = 'crouch'
          phaseStart = now
          poseRef.current = 'lower-wave'
          phaseProgressRef.current = 0
        }
      } else if (locState === 'lower-wave') {
        const dur = 240
        const p = clamp((now - phaseStart) / dur, 0, 1)
        worldX = homeX
        worldY = homeY
        poseRef.current = 'lower-wave'
        phaseProgressRef.current = p

        if (sy <= 30) {
          // Scrolled right back to top before jumping out -> smoothly raise arm back
          startTransition('raise-wave', 'still', homeX, homeY, now)
          poseRef.current = 'raise-wave'
        } else if (p >= 1) {
          const targetY = clamp(sy + vh * 0.44, homeY + 100, docHeight - charH - 28)
          startTransition('climbing-out', 'airborne', sideX, targetY, now)
          setDeparted(true)
        }
      } else if (locState === 'climbing-out') {
        const dur = 680
        const p = clamp((now - phaseStart) / dur, 0, 1)
        const e = easeOutCubic(p)
        const arc = -Math.sin(p * Math.PI) * 96

        worldX = lerp(fromX, toX, e)
        worldY = lerp(fromY, toY, e) + arc

        if (p < 0.45) {
          poseRef.current = 'climb'
          phaseProgressRef.current = p / 0.45
          airborneRef.current = false
        } else {
          poseRef.current = 'jump'
          phaseProgressRef.current = (p - 0.45) / 0.55
          airborneRef.current = true
        }

        if (p >= 1) {
          worldX = toX
          worldY = toY
          locState = 'outside'
          phase = 'land'
          phaseStart = now
          poseRef.current = 'land'
          airborneRef.current = false
          dustBurstRef.current = 1
        }
      } else if (locState === 'climbing-in') {
        if (phase === 'crouch') {
          poseRef.current = 'crouch'
          phaseProgressRef.current = clamp((now - phaseStart) / 130, 0, 1)
          if (now - phaseStart > 130) {
            phase = 'airborne'
            phaseStart = now
          }
        } else {
          const dur = 580
          const p = clamp((now - phaseStart) / dur, 0, 1)
          const e = easeOutCubic(p)
          const arc = -Math.sin(p * Math.PI) * 90

          worldX = lerp(fromX, homeX, e)
          worldY = lerp(fromY, homeY, e) + arc

          if (p > 0.65) {
            poseRef.current = 'climb'
            phaseProgressRef.current = (p - 0.65) / 0.35
            airborneRef.current = false
          } else {
            poseRef.current = 'jump'
            phaseProgressRef.current = p / 0.65
            airborneRef.current = true
          }

          if (p >= 1) {
            locState = 'raise-wave'
            phase = 'land'
            phaseStart = now
            worldX = homeX
            worldY = homeY
            airborneRef.current = false
            setDeparted(false)
            poseRef.current = 'land'
          }
        }
      } else if (locState === 'raise-wave') {
        worldX = homeX
        worldY = homeY
        if (phase === 'land') {
          poseRef.current = 'land'
          if (now - phaseStart > 160) {
            phase = 'still'
            phaseStart = now
            poseRef.current = 'raise-wave'
            phaseProgressRef.current = 0
          }
        } else {
          const dur = 280
          const p = clamp((now - phaseStart) / dur, 0, 1)
          poseRef.current = 'raise-wave'
          phaseProgressRef.current = p
          if (p >= 1) {
            locState = 'inside'
            phase = 'still'
            poseRef.current = 'wave'
            phaseProgressRef.current = 0
          }
        }
      } else if (locState === 'outside') {
        setDeparted(true)
        const screenY = worldY - sy

        if (phase === 'land') {
          poseRef.current = 'land'
          airborneRef.current = false
          if (now - phaseStart > 210) {
            phase = 'still'
            poseRef.current = 'stand'
          }
        } else if (phase === 'crouch') {
          poseRef.current = 'crouch'
          airborneRef.current = false
          if (now - phaseStart > 140) {
            phase = 'airborne'
            phaseStart = now
            poseRef.current = 'jump'
            airborneRef.current = true
          }
        } else if (phase === 'airborne') {
          const dur = 480
          const p = clamp((now - phaseStart) / dur, 0, 1)
          const e = easeOutCubic(p)
          const arc = -Math.sin(p * Math.PI) * 95

          worldX = lerp(fromX, toX, e)
          worldY = lerp(fromY, toY, e) + arc
          poseRef.current = 'jump'
          phaseProgressRef.current = p
          airborneRef.current = true

          if (p >= 1) {
            worldX = toX
            worldY = toY
            phase = 'land'
            phaseStart = now
            poseRef.current = 'land'
            airborneRef.current = false
            dustBurstRef.current = 1
          }
        } else {
          poseRef.current = 'stand'
          phaseProgressRef.current = 0
          airborneRef.current = false
          worldX = sideX

          if (sy <= 55) {
            startTransition('climbing-in', 'crouch', homeX, homeY, now)
          } else if (screenY < 84) {
            const nextY = clamp(
              sy + vh * 0.52,
              homeY + 120,
              docHeight - charH - 26,
            )
            if (nextY > worldY + 24) {
              startTransition('outside', 'crouch', sideX, nextY, now)
              poseRef.current = 'crouch'
            }
          } else if (screenY > vh - charH - 22) {
            const nextY = clamp(
              sy + vh * 0.24,
              homeY + 90,
              docHeight - charH - 26,
            )
            if (nextY < worldY - 24) {
              startTransition('outside', 'crouch', sideX, nextY, now)
              poseRef.current = 'crouch'
            }
          }
        }
      }

      if (locState === 'inside' || locState === 'lower-wave' || locState === 'raise-wave') {
        jumper.style.position = 'relative'
        jumper.style.left = ''
        jumper.style.top = ''
        jumper.style.width = '100%'
        jumper.style.height = '100%'
        jumper.style.zIndex = ''
        if (ledge) ledge.style.opacity = '0'
      } else {
        const renderW =
          locState === 'climbing-out' || locState === 'climbing-in'
            ? lerp(
                locState === 'climbing-out' ? slotRect.width : charW,
                locState === 'climbing-out' ? charW : slotRect.width,
                easeOutCubic(clamp((now - phaseStart) / 600, 0, 1)),
              )
            : charW
        const renderH = Math.round(renderW * (320 / 220))
        const renderTop = worldY - sy

        jumper.style.position = 'fixed'
        jumper.style.left = `${worldX.toFixed(1)}px`
        jumper.style.top = `${renderTop.toFixed(1)}px`
        jumper.style.width = `${renderW.toFixed(1)}px`
        jumper.style.height = `${renderH.toFixed(1)}px`
        jumper.style.zIndex = '40'

        if (ledge) {
          const showLedge =
            locState === 'outside' &&
            (phase === 'still' || phase === 'land' || phase === 'crouch')
          ledge.style.opacity = showLedge ? '1' : '0'
          ledge.style.left = `${(worldX + renderW * 0.22).toFixed(1)}px`
          ledge.style.top = `${(renderTop + renderH - 8).toFixed(1)}px`
          ledge.style.width = `${(renderW * 0.56).toFixed(1)}px`
        }
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [lockedInBox, reducedMotion])

  const bubbleText = SECTION_LINES[activeSection] ?? SECTION_LINES.hero

  const handleCharacterTap = () => {
    if (departed) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="character-box">
      <div className="character-box__hud">
        <span className="mono-tag">
          {departed ? 'CLIMBED OUT' : 'AVATAR // 2D'}
        </span>
        <button
          type="button"
          className="pill-btn pill-btn--compact"
          onClick={() => setLockedInBox((prev) => !prev)}
          aria-label={
            lockedInBox
              ? 'Let character climb out and jump on scroll'
              : 'Lock character inside hero box'
          }
        >
          {lockedInBox ? (
            <Eye size={12} aria-hidden="true" />
          ) : (
            <EyeOff size={12} aria-hidden="true" />
          )}
          <span>{lockedInBox ? 'UNLOCK' : 'LOCK'}</span>
        </button>
      </div>

      <div ref={slotRef} className="character-slot">
        {departed && (
          <div className="character-slot__ghost" aria-hidden="true">
            <span className="mono-tag">CLIMBED OUT</span>
          </div>
        )}

        <div
          ref={jumperRef}
          className={
            departed
              ? 'character-jumper character-jumper--floating'
              : 'character-jumper'
          }
        >
          {departed && (
            <div className="character-bubble" aria-live="polite">
              <span>{bubbleText}</span>
              <ChevronUp size={13} aria-hidden="true" className="bubble-up" />
            </div>
          )}

          <button
            type="button"
            className="character-sprite-btn"
            onClick={handleCharacterTap}
            aria-label={
              departed
                ? 'Scroll back to top with Soham avatar'
                : 'Scroll to projects with Soham avatar'
            }
          >
            <CharacterCanvas
              poseRef={poseRef}
              phaseProgressRef={phaseProgressRef}
              dustBurstRef={dustBurstRef}
              airborneRef={airborneRef}
              reducedMotion={reducedMotion}
            />
          </button>
        </div>
      </div>

      <div ref={ledgeRef} className="character-ledge" aria-hidden="true" />
    </div>
  )
}
