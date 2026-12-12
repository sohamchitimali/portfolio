import { useEffect, useRef, useState } from 'react'
import { ChevronUp, Eye, EyeOff } from 'lucide-react'
import { CharacterCanvas } from './CharacterCanvas'
import { clamp, easeOutCubic, lerp, type PoseState } from '../rig/kinematics'

interface CharacterStageProps {
  activeSection: string
}

const SECTION_LINES: Record<string, string> = {
  hero: 'Hello! Scroll down — watch me climb out!',
  projects: 'Projects! Tap DETAILS on any build.',
  experience: 'Hitachi Digital & Viswam.AI.',
  skills: 'Python, TypeScript, Java & GenAI.',
  achievements: 'Hackathons & certifications.',
  footer: 'Want to collaborate? Reach out!',
}

type LocState = 'inside' | 'climbing-out' | 'climbing-in' | 'outside'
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
  const [customGreet, setCustomGreet] = useState<string | null>(null)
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
      const charW = vw < 680 ? 148 : 186
      const charH = Math.round(charW * (272 / 196))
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
          const targetY = clamp(sy + vh * 0.46, homeY + 110, docHeight - charH - 28)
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
        const dur = 580
        const p = clamp((now - phaseStart) / dur, 0, 1)
        const e = easeOutCubic(p)
        const arc = -Math.sin(p * Math.PI) * 90

        worldX = lerp(fromX, homeX, e)
        worldY = lerp(fromY, homeY, e) + arc

        if (p > 0.62) {
          poseRef.current = 'climb'
          phaseProgressRef.current = (p - 0.62) / 0.38
          airborneRef.current = false
        } else {
          poseRef.current = 'jump'
          phaseProgressRef.current = p / 0.62
          airborneRef.current = true
        }

        if (p >= 1) {
          locState = 'inside'
          phase = 'still'
          worldX = homeX
          worldY = homeY
          airborneRef.current = false
          poseRef.current = 'wave'
          setDeparted(false)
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
            startTransition('climbing-in', 'airborne', homeX, homeY, now)
          } else if (screenY < 84) {
            const nextY = clamp(
              sy + vh * 0.54,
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

      if (locState === 'inside') {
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
        const renderH = Math.round(renderW * (272 / 196))
        const renderTop = worldY - sy

        jumper.style.position = 'fixed'
        jumper.style.left = `${worldX.toFixed(1)}px`
        jumper.style.top = `${renderTop.toFixed(1)}px`
        jumper.style.width = `${renderW.toFixed(1)}px`
        jumper.style.height = `${renderH.toFixed(1)}px`
        jumper.style.zIndex = '40'

        if (ledge) {
          const showLedge =
            locState === 'outside' && (phase === 'still' || phase === 'land' || phase === 'crouch')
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

  const bubbleText =
    customGreet ?? SECTION_LINES[activeSection] ?? SECTION_LINES.hero

  const handleCharacterTap = () => {
    if (departed) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    const greetings = [
      'Hello! Welcome to my portfolio.',
      'Scroll down — watch me climb out!',
      'Black glasses & B&W topo hoodie.',
    ]
    const next =
      greetings[(greetings.indexOf(customGreet ?? '') + 1) % greetings.length]
    setCustomGreet(next)
  }

  return (
    <div className="character-box">
      <div className="character-box__hud">
        <span className="mono-tag">
          {departed ? 'STATUS // CLIMBED OUT · JUMPING' : 'AVATAR // 2D IK GHIBLI RIG'}
        </span>
        <button
          type="button"
          className="pill-btn"
          onClick={() => setLockedInBox((prev) => !prev)}
          aria-label={
            lockedInBox
              ? 'Let character climb out and jump on scroll'
              : 'Lock character inside hero box'
          }
        >
          {lockedInBox ? (
            <Eye size={13} aria-hidden="true" />
          ) : (
            <EyeOff size={13} aria-hidden="true" />
          )}
          <span>{lockedInBox ? 'UNLOCK CLIMB' : 'LOCK IN BOX'}</span>
        </button>
      </div>

      <div className="character-box__stage">
        <div className="character-box__copy">
          <span className="mono-tag">INTERACTIVE 2D COMPANION</span>
          <p className="character-box__headline">
            {departed
              ? 'Climbed out of the box to follow your scroll.'
              : 'Hello! Scroll down — watch me climb out and jump along.'}
          </p>
          <p className="character-box__sub">
            {departed
              ? 'Keep scrolling down: right before I go off-screen, I crouch and leap to the next ledge.'
              : '60fps 2-bone IK Ghibli animation · Moves with your cursor & scroll.'}
          </p>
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
            <div className="character-bubble" aria-live="polite">
              <span>{bubbleText}</span>
              {departed && (
                <ChevronUp size={13} aria-hidden="true" className="bubble-up" />
              )}
            </div>

            <button
              type="button"
              className="character-sprite-btn"
              onClick={handleCharacterTap}
              aria-label={
                departed
                  ? 'Scroll back to top with Soham avatar'
                  : 'Wave hello to Soham avatar'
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
      </div>

      <div ref={ledgeRef} className="character-ledge" aria-hidden="true" />
    </div>
  )
}
