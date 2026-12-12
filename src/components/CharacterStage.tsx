import { useEffect, useRef, useState } from 'react'
import { ChevronUp, Eye, EyeOff } from 'lucide-react'
import {
  ArticulatedCharacter,
  type CharacterPose,
  type JointAngles,
} from './ArticulatedCharacter'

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

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3)
}

function targetAnglesForPose(pose: CharacterPose, timeSec: number): JointAngles {
  const breath = Math.sin(timeSec * 2.4)

  switch (pose) {
    case 'idle': {
      const wave = Math.sin(timeSec * 5.2)
      const wave2 = Math.sin(timeSec * 5.2 - 0.7)
      return {
        torsoX: 0,
        torsoY: breath * 1.6,
        torsoRot: breath * 1.1,
        headRot: breath * 2.2 - 2,
        lShoulder: 14 + breath * 2,
        lElbow: -14,
        rShoulder: -132 + wave * 14,
        rElbow: -36 + wave2 * 22,
        lHip: 4,
        lKnee: -2,
        lAnkle: 0,
        rHip: -4,
        rKnee: 2,
        rAnkle: 0,
        scaleY: 1,
      }
    }
    case 'climb': {
      const scramble = Math.sin(timeSec * 16) * 8
      return {
        torsoX: 4,
        torsoY: -8,
        torsoRot: 18,
        headRot: -12,
        lShoulder: -78 + scramble,
        lElbow: -58,
        rShoulder: -92 - scramble,
        rElbow: -48,
        lHip: -68 + scramble,
        lKnee: 92,
        lAnkle: -18,
        rHip: 22 - scramble,
        rKnee: 36,
        rAnkle: 12,
        scaleY: 0.96,
      }
    }
    case 'crouch':
      return {
        torsoX: 0,
        torsoY: 18,
        torsoRot: 18,
        headRot: -10,
        lShoulder: 38,
        lElbow: -28,
        rShoulder: 34,
        rElbow: -24,
        lHip: -54,
        lKnee: 98,
        lAnkle: -32,
        rHip: -46,
        rKnee: 90,
        rAnkle: -30,
        scaleY: 0.9,
      }
    case 'jump':
      return {
        torsoX: 0,
        torsoY: -10,
        torsoRot: -8,
        headRot: 6,
        lShoulder: -128,
        lElbow: -24,
        rShoulder: -112,
        rElbow: -32,
        lHip: 34,
        lKnee: 24,
        lAnkle: 20,
        rHip: -64,
        rKnee: 94,
        rAnkle: -12,
        scaleY: 1.05,
      }
    case 'land':
      return {
        torsoX: 0,
        torsoY: 14,
        torsoRot: 11,
        headRot: -6,
        lShoulder: 28,
        lElbow: -25,
        rShoulder: -26,
        rElbow: -25,
        lHip: -38,
        lKnee: 74,
        lAnkle: -24,
        rHip: -34,
        rKnee: 68,
        rAnkle: -22,
        scaleY: 0.91,
      }
    case 'perched':
    default: {
      const sway = Math.sin(timeSec * 2.1)
      return {
        torsoX: 0,
        torsoY: sway * 1.4,
        torsoRot: sway * 1.2,
        headRot: -4 + sway * 2.5,
        lShoulder: 12,
        lElbow: -16,
        rShoulder: -18 + sway * 4,
        rElbow: -24,
        lHip: 3,
        lKnee: 0,
        lAnkle: 0,
        rHip: -3,
        rKnee: 0,
        rAnkle: 0,
        scaleY: 1,
      }
    }
  }
}

function lerpJoints(curr: JointAngles, target: JointAngles, k: number): JointAngles {
  return {
    torsoX: lerp(curr.torsoX, target.torsoX, k),
    torsoY: lerp(curr.torsoY, target.torsoY, k),
    torsoRot: lerp(curr.torsoRot, target.torsoRot, k),
    headRot: lerp(curr.headRot, target.headRot, k),
    lShoulder: lerp(curr.lShoulder, target.lShoulder, k),
    lElbow: lerp(curr.lElbow, target.lElbow, k),
    rShoulder: lerp(curr.rShoulder, target.rShoulder, k),
    rElbow: lerp(curr.rElbow, target.rElbow, k),
    lHip: lerp(curr.lHip, target.lHip, k),
    lKnee: lerp(curr.lKnee, target.lKnee, k),
    lAnkle: lerp(curr.lAnkle, target.lAnkle, k),
    rHip: lerp(curr.rHip, target.rHip, k),
    rKnee: lerp(curr.rKnee, target.rKnee, k),
    rAnkle: lerp(curr.rAnkle, target.rAnkle, k),
    scaleY: lerp(curr.scaleY, target.scaleY, k),
  }
}

type LocState = 'inside' | 'climbing-out' | 'climbing-in' | 'outside'
type MotionPhase = 'still' | 'crouch' | 'airborne' | 'land'

export function CharacterStage({ activeSection }: CharacterStageProps) {
  const slotRef = useRef<HTMLDivElement | null>(null)
  const jumperRef = useRef<HTMLDivElement | null>(null)
  const ledgeRef = useRef<HTMLDivElement | null>(null)

  const [departed, setDeparted] = useState(false)
  const [lockedInBox, setLockedInBox] = useState(false)
  const [customGreet, setCustomGreet] = useState<string | null>(null)
  const [pose, setPose] = useState<CharacterPose>('idle')
  const [showDust, setShowDust] = useState(false)
  const [angles, setAngles] = useState<JointAngles>(() =>
    targetAnglesForPose('idle', 0),
  )

  const poseRef = useRef<CharacterPose>('idle')
  const anglesRef = useRef<JointAngles>(angles)

  useEffect(() => {
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches

    let locState: LocState = 'inside'
    let phase: MotionPhase = 'still'
    let phaseStart = performance.now()
    let worldX = 0
    let worldY = 0
    let fromX = 0
    let fromY = 0
    let toX = 0
    let toY = 0
    let lastPoseSent: CharacterPose = 'idle'
    let lastDustSent = false
    let rafId = 0

    const setPoseSafe = (next: CharacterPose) => {
      if (next !== lastPoseSent) {
        lastPoseSent = next
        poseRef.current = next
        setPose(next)
      }
    }

    const setDustSafe = (next: boolean) => {
      if (next !== lastDustSent) {
        lastDustSent = next
        setShowDust(next)
      }
    }

    const getDims = () => {
      const vw = window.innerWidth
      const vh = window.innerHeight
      const charW = vw < 680 ? 104 : 134
      const charH = Math.round(charW * (250 / 180))
      const sideX = Math.max(12, vw - charW - (vw < 680 ? 12 : 24))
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

      const timeSec = now * 0.001
      const { vh, charW, charH, sideX } = getDims()
      const slotRect = slot.getBoundingClientRect()
      const homeX = slotRect.left
      const homeY = slotRect.top + window.scrollY
      const docHeight = document.documentElement.scrollHeight

      if (reducedMotion || lockedInBox) {
        locState = 'inside'
        phase = 'still'
        jumper.style.position = 'relative'
        jumper.style.left = ''
        jumper.style.top = ''
        jumper.style.width = '100%'
        jumper.style.height = '100%'
        jumper.style.transform = ''
        jumper.style.zIndex = ''
        if (ledge) ledge.style.opacity = '0'
        setDeparted(false)
        setDustSafe(false)
        setPoseSafe('idle')

        if (!reducedMotion) {
          const target = targetAnglesForPose('idle', timeSec)
          anglesRef.current = lerpJoints(anglesRef.current, target, 0.2)
          setAngles(anglesRef.current)
          rafId = requestAnimationFrame(tick)
        } else {
          setAngles(targetAnglesForPose('idle', 0))
        }
        return
      }

      const sy = window.scrollY

      // 1. Inside hero rectangular box -> check if user scrolled down to trigger climb-out
      if (locState === 'inside') {
        worldX = homeX
        worldY = homeY
        setPoseSafe('idle')
        setDustSafe(false)
        setDeparted(false)

        if (sy > 55) {
          const targetY = clamp(sy + vh * 0.46, homeY + 110, docHeight - charH - 28)
          startTransition('climbing-out', 'airborne', sideX, targetY, now)
          setDeparted(true)
        }
      }

      // 2. Climbing out over the box border
      else if (locState === 'climbing-out') {
        const dur = 600
        const p = clamp((now - phaseStart) / dur, 0, 1)
        const e = easeOutCubic(p)
        const arc = -Math.sin(p * Math.PI) * 95

        worldX = lerp(fromX, toX, e)
        worldY = lerp(fromY, toY, e) + arc

        setPoseSafe(p < 0.42 ? 'climb' : 'jump')

        if (p >= 1) {
          worldX = toX
          worldY = toY
          locState = 'outside'
          phase = 'land'
          phaseStart = now
          setPoseSafe('land')
          setDustSafe(true)
        }
      }

      // 3. Climbing back into the hero rectangular box when scrolled to top
      else if (locState === 'climbing-in') {
        const dur = 520
        const p = clamp((now - phaseStart) / dur, 0, 1)
        const e = easeOutCubic(p)
        const arc = -Math.sin(p * Math.PI) * 90

        worldX = lerp(fromX, homeX, e)
        worldY = lerp(fromY, homeY, e) + arc
        setPoseSafe(p > 0.65 ? 'climb' : 'jump')

        if (p >= 1) {
          locState = 'inside'
          phase = 'still'
          worldX = homeX
          worldY = homeY
          setDeparted(false)
          setPoseSafe('idle')
        }
      }

      // 4. Outside on checkpoint ledges — jump down before scrolling off-screen!
      else if (locState === 'outside') {
        setDeparted(true)
        const screenY = worldY - sy

        if (phase === 'land') {
          if (now - phaseStart > 190) {
            phase = 'still'
            setDustSafe(false)
            setPoseSafe('perched')
          }
        } else if (phase === 'crouch') {
          if (now - phaseStart > 110) {
            phase = 'airborne'
            phaseStart = now
            setPoseSafe('jump')
          }
        } else if (phase === 'airborne') {
          const dur = 450
          const p = clamp((now - phaseStart) / dur, 0, 1)
          const e = easeOutCubic(p)
          const arc = -Math.sin(p * Math.PI) * 92

          worldX = lerp(fromX, toX, e)
          worldY = lerp(fromY, toY, e) + arc
          setPoseSafe('jump')

          if (p >= 1) {
            worldX = toX
            worldY = toY
            phase = 'land'
            phaseStart = now
            setPoseSafe('land')
            setDustSafe(true)
          }
        } else {
          // Standing perched on current ledge — check viewport bounds!
          setPoseSafe('perched')
          worldX = sideX

          if (sy <= 55) {
            startTransition('climbing-in', 'airborne', homeX, homeY, now)
          } else if (screenY < 84) {
            // About to scroll off the TOP of screen -> crouch & jump LOWER!
            const nextY = clamp(
              sy + vh * 0.56,
              homeY + 120,
              docHeight - charH - 26,
            )
            if (nextY > worldY + 24) {
              startTransition('outside', 'crouch', sideX, nextY, now)
              setPoseSafe('crouch')
            }
          } else if (screenY > vh - charH - 22) {
            // About to scroll off the BOTTOM of screen -> crouch & jump HIGHER!
            const nextY = clamp(
              sy + vh * 0.24,
              homeY + 90,
              docHeight - charH - 26,
            )
            if (nextY < worldY - 24) {
              startTransition('outside', 'crouch', sideX, nextY, now)
              setPoseSafe('crouch')
            }
          }
        }
      }

      // Position jumper element (inside box vs fixed world-projected screen coords)
      if (locState === 'inside') {
        jumper.style.position = 'relative'
        jumper.style.left = ''
        jumper.style.top = ''
        jumper.style.width = '100%'
        jumper.style.height = '100%'
        jumper.style.zIndex = ''
        if (ledge) ledge.style.opacity = '0'
      } else {
        const renderW = locState === 'climbing-out' || locState === 'climbing-in'
          ? lerp(
              locState === 'climbing-out' ? slotRect.width : charW,
              locState === 'climbing-out' ? charW : slotRect.width,
              easeOutCubic(clamp((now - phaseStart) / 560, 0, 1)),
            )
          : charW
        const renderH = Math.round(renderW * (250 / 180))
        const renderTop = worldY - sy

        jumper.style.position = 'fixed'
        jumper.style.left = `${worldX.toFixed(1)}px`
        jumper.style.top = `${renderTop.toFixed(1)}px`
        jumper.style.width = `${renderW.toFixed(1)}px`
        jumper.style.height = `${renderH.toFixed(1)}px`
        jumper.style.zIndex = '40'

        if (ledge) {
          const showLedge = locState === 'outside' && (phase === 'still' || phase === 'land')
          ledge.style.opacity = showLedge ? '1' : '0'
          ledge.style.left = `${(worldX + renderW * 0.16).toFixed(1)}px`
          ledge.style.top = `${(renderTop + renderH - 6).toFixed(1)}px`
          ledge.style.width = `${(renderW * 0.68).toFixed(1)}px`
        }
      }

      // Smooth skeletal joint interpolation at 60fps
      const desired = targetAnglesForPose(poseRef.current, timeSec)
      anglesRef.current = lerpJoints(anglesRef.current, desired, 0.22)
      setAngles(anglesRef.current)

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [lockedInBox])

  const bubbleText =
    customGreet ?? SECTION_LINES[activeSection] ?? SECTION_LINES.hero

  const handleCharacterTap = () => {
    if (departed) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    const greetings = [
      'Hello! Welcome to my portfolio.',
      'Scroll down — I climb out & jump along!',
      'Black glasses, B&W topo hoodie.',
    ]
    const next =
      greetings[(greetings.indexOf(customGreet ?? '') + 1) % greetings.length]
    setCustomGreet(next)
  }

  return (
    <div className="character-box">
      <div className="character-box__hud">
        <span className="mono-tag">
          {departed ? 'STATUS // CLIMBED OUT · JUMPING' : 'AVATAR // 2D ARTICULATED RIG'}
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
              ? 'Keep scrolling down: right before I go off-screen, I jump down to the next ledge.'
              : '2D jointed rig with articulated shoulders, elbows, hips & knees. Tap to say hi.'}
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
              <ArticulatedCharacter
                pose={pose}
                angles={angles}
                showDust={showDust}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Monochrome checkpoint ledge that appears beneath his feet on each landing */}
      <div ref={ledgeRef} className="character-ledge" aria-hidden="true" />
    </div>
  )
}
