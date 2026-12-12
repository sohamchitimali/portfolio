import { useEffect, useRef, useState } from 'react'
import { ChevronUp, Eye, EyeOff } from 'lucide-react'

interface CharacterStageProps {
  activeSection: string
}

type CharacterPose = 'wave' | 'stand' | 'climb' | 'crouch' | 'jump'

const POSE_ASSETS: Record<
  CharacterPose,
  { src: string; scale: number; alt: string }
> = {
  wave: {
    src: '/poses/pose-wave.webp',
    scale: 1,
    alt: '2D Studio Ghibli illustration of Soham waving hello',
  },
  stand: {
    src: '/poses/pose-stand.webp',
    scale: 1,
    alt: '2D Studio Ghibli illustration of Soham standing with hands in hoodie pocket',
  },
  climb: {
    src: '/poses/pose-climb.webp',
    scale: 0.9,
    alt: '2D Studio Ghibli illustration of Soham climbing out of his frame',
  },
  crouch: {
    src: '/poses/pose-crouch.webp',
    scale: 0.85,
    alt: '2D Studio Ghibli illustration of Soham crouching before or after a jump',
  },
  jump: {
    src: '/poses/pose-jump.webp',
    scale: 0.95,
    alt: '2D Studio Ghibli illustration of Soham leaping mid-air',
  },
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

type LocState = 'inside' | 'climbing-out' | 'climbing-in' | 'outside'
type MotionPhase = 'still' | 'crouch' | 'airborne' | 'land'

export function CharacterStage({ activeSection }: CharacterStageProps) {
  const slotRef = useRef<HTMLDivElement | null>(null)
  const jumperRef = useRef<HTMLDivElement | null>(null)
  const ledgeRef = useRef<HTMLDivElement | null>(null)

  const [departed, setDeparted] = useState(false)
  const [lockedInBox, setLockedInBox] = useState(false)
  const [customGreet, setCustomGreet] = useState<string | null>(null)
  const [pose, setPose] = useState<CharacterPose>('wave')
  const [showDust, setShowDust] = useState(false)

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
    let lastPoseSent: CharacterPose = 'wave'
    let lastDustSent = false
    let rafId = 0

    const setPoseSafe = (next: CharacterPose) => {
      if (next !== lastPoseSent) {
        lastPoseSent = next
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
      // Keep generous width so wide action poses (climb/jump) stay unclipped
      const charW = vw < 680 ? 156 : 196
      const charH = vw < 680 ? 200 : 252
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
        setPoseSafe('wave')
        return
      }

      const sy = window.scrollY

      // 1. Inside hero box -> detect scroll down to climb out
      if (locState === 'inside') {
        worldX = homeX
        worldY = homeY
        setPoseSafe('wave')
        setDustSafe(false)
        setDeparted(false)

        if (sy > 55) {
          const targetY = clamp(sy + vh * 0.46, homeY + 110, docHeight - charH - 28)
          startTransition('climbing-out', 'airborne', sideX, targetY, now)
          setDeparted(true)
        }
      }

      // 2. Climbing out of hero box -> vault -> jump -> crouch land -> stand
      else if (locState === 'climbing-out') {
        const dur = 620
        const p = clamp((now - phaseStart) / dur, 0, 1)
        const e = easeOutCubic(p)
        const arc = -Math.sin(p * Math.PI) * 96

        worldX = lerp(fromX, toX, e)
        worldY = lerp(fromY, toY, e) + arc

        setPoseSafe(p < 0.46 ? 'climb' : 'jump')

        if (p >= 1) {
          worldX = toX
          worldY = toY
          locState = 'outside'
          phase = 'land'
          phaseStart = now
          setPoseSafe('crouch')
          setDustSafe(true)
        }
      }

      // 3. Returning back into hero box when scrolled back to top
      else if (locState === 'climbing-in') {
        const dur = 540
        const p = clamp((now - phaseStart) / dur, 0, 1)
        const e = easeOutCubic(p)
        const arc = -Math.sin(p * Math.PI) * 90

        worldX = lerp(fromX, homeX, e)
        worldY = lerp(fromY, homeY, e) + arc
        setPoseSafe(p > 0.62 ? 'climb' : 'jump')

        if (p >= 1) {
          locState = 'inside'
          phase = 'still'
          worldX = homeX
          worldY = homeY
          setDeparted(false)
          setPoseSafe('wave')
        }
      }

      // 4. Outside on checkpoint ledges — jump down right before going off-screen
      else if (locState === 'outside') {
        setDeparted(true)
        const screenY = worldY - sy

        if (phase === 'land') {
          setPoseSafe('crouch')
          if (now - phaseStart > 180) {
            phase = 'still'
            setDustSafe(false)
            setPoseSafe('stand')
          }
        } else if (phase === 'crouch') {
          setPoseSafe('crouch')
          if (now - phaseStart > 115) {
            phase = 'airborne'
            phaseStart = now
            setPoseSafe('jump')
          }
        } else if (phase === 'airborne') {
          const dur = 460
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
            setPoseSafe('crouch')
            setDustSafe(true)
          }
        } else {
          setPoseSafe('stand')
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
              setPoseSafe('crouch')
            }
          } else if (screenY > vh - charH - 22) {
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
                easeOutCubic(clamp((now - phaseStart) / 560, 0, 1)),
              )
            : charW
        const renderH = Math.round(renderW * (252 / 196))
        const renderTop = worldY - sy

        jumper.style.position = 'fixed'
        jumper.style.left = `${worldX.toFixed(1)}px`
        jumper.style.top = `${renderTop.toFixed(1)}px`
        jumper.style.width = `${renderW.toFixed(1)}px`
        jumper.style.height = `${renderH.toFixed(1)}px`
        jumper.style.zIndex = '40'

        if (ledge) {
          const showLedge =
            locState === 'outside' && (phase === 'still' || phase === 'land')
          ledge.style.opacity = showLedge ? '1' : '0'
          ledge.style.left = `${(worldX + renderW * 0.2).toFixed(1)}px`
          ledge.style.top = `${(renderTop + renderH - 2).toFixed(1)}px`
          ledge.style.width = `${(renderW * 0.6).toFixed(1)}px`
        }
      }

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
          {departed ? 'STATUS // CLIMBED OUT · JUMPING' : 'AVATAR // 2D GHIBLI'}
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
              : '2D Ghibli animation poses · Tap character to say hi.'}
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
              <div className="character-sprite-stack">
                {(Object.keys(POSE_ASSETS) as CharacterPose[]).map((key) => {
                  const asset = POSE_ASSETS[key]
                  const active = pose === key
                  return (
                    <img
                      key={key}
                      src={asset.src}
                      alt={active ? asset.alt : ''}
                      aria-hidden={!active}
                      className={
                        active
                          ? `character-pose-img character-pose-img--active character-pose-img--${key}`
                          : 'character-pose-img'
                      }
                      style={{
                        transform: `scale(${asset.scale})`,
                      }}
                    />
                  )
                })}

                {showDust && (
                  <svg
                    viewBox="0 0 180 40"
                    className="pose-dust"
                    aria-hidden="true"
                  >
                    <path
                      d="M42 26 Q30 16 20 26 Q12 18 4 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <path
                      d="M138 26 Q150 16 160 26 Q168 18 176 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                  </svg>
                )}
              </div>
            </button>
          </div>
        </div>
      </div>

      <div ref={ledgeRef} className="character-ledge" aria-hidden="true" />
    </div>
  )
}
