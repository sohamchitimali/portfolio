import { useEffect, useRef, useState } from 'react'
import { ChevronUp, Eye, EyeOff } from 'lucide-react'

interface CharacterStageProps {
  activeSection: string
}

const SECTION_LINES: Record<string, string> = {
  hero: 'Hello! Scroll down — I will tag along.',
  projects: 'Tap DETAILS on any checkpoint.',
  experience: 'Hitachi Digital & Viswam.AI.',
  skills: 'Python, TypeScript, Java & GenAI.',
  achievements: 'Hackathons & certifications.',
  footer: 'Want to collaborate? Reach out!',
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3)
}

export function CharacterStage({ activeSection }: CharacterStageProps) {
  const boxRef = useRef<HTMLDivElement | null>(null)
  const slotRef = useRef<HTMLDivElement | null>(null)
  const jumperRef = useRef<HTMLDivElement | null>(null)

  const [departed, setDeparted] = useState(false)
  const [hiddenCompanion, setHiddenCompanion] = useState(false)
  const [customGreet, setCustomGreet] = useState<string | null>(null)

  useEffect(() => {
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches

    let rafId = 0

    const updatePosition = () => {
      const box = boxRef.current
      const slot = slotRef.current
      const jumper = jumperRef.current
      if (!box || !slot || !jumper) return

      if (reducedMotion || hiddenCompanion) {
        jumper.style.position = 'relative'
        jumper.style.left = ''
        jumper.style.top = ''
        jumper.style.width = ''
        jumper.style.height = ''
        jumper.style.transform = ''
        jumper.style.zIndex = ''
        setDeparted(false)
        return
      }

      const slotRect = slot.getBoundingClientRect()
      const vw = window.innerWidth
      const vh = window.innerHeight

      // Trigger jump-out as the hero box scrolls past the upper viewport
      const startY = 90
      const jumpDistance = 240
      const rawProgress = clamp((window.scrollY - startY) / jumpDistance, 0, 1)
      const t = easeOutCubic(rawProgress)

      const isOut = rawProgress > 0.04
      setDeparted(isOut)

      if (!isOut) {
        // Seated naturally inside the hero rectangular box
        jumper.style.position = 'relative'
        jumper.style.left = ''
        jumper.style.top = ''
        jumper.style.width = '100%'
        jumper.style.height = '100%'
        jumper.style.transform = ''
        jumper.style.zIndex = ''
        return
      }

      // Target resting spot in bottom-right corner
      const dockWidth = vw < 640 ? 86 : 114
      const dockHeight = Math.round(dockWidth * (slotRect.height / Math.max(1, slotRect.width)))
      const targetLeft = vw - dockWidth - (vw < 640 ? 14 : 24)
      const targetTop = vh - dockHeight - (vw < 640 ? 14 : 20)

      // 2D parabolic jump arc peaking mid-flight so he visibly leaps OVER the box border
      const arcLift = -Math.sin(t * Math.PI) * (vw < 640 ? 78 : 115)
      const tiltDeg = Math.sin(t * Math.PI) * -9

      const currentLeft = slotRect.left + (targetLeft - slotRect.left) * t
      const currentTop = slotRect.top + (targetTop - slotRect.top) * t + arcLift
      const currentWidth = slotRect.width + (dockWidth - slotRect.width) * t
      const currentHeight = slotRect.height + (dockHeight - slotRect.height) * t

      jumper.style.position = 'fixed'
      jumper.style.left = `${currentLeft.toFixed(1)}px`
      jumper.style.top = `${currentTop.toFixed(1)}px`
      jumper.style.width = `${currentWidth.toFixed(1)}px`
      jumper.style.height = `${currentHeight.toFixed(1)}px`
      jumper.style.transform = `rotate(${tiltDeg.toFixed(2)}deg)`
      jumper.style.zIndex = '40'
    }

    const scheduleUpdate = () => {
      cancelAnimationFrame(rafId)
      rafId = requestAnimationFrame(updatePosition)
    }

    updatePosition()
    window.addEventListener('scroll', scheduleUpdate, { passive: true })
    window.addEventListener('resize', scheduleUpdate, { passive: true })

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', scheduleUpdate)
      window.removeEventListener('resize', scheduleUpdate)
    }
  }, [hiddenCompanion])

  const bubbleText =
    customGreet ?? SECTION_LINES[activeSection] ?? SECTION_LINES.hero

  const handleCharacterTap = () => {
    if (departed) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    const greetings = [
      'Hello! Welcome in.',
      'Scroll down — watch me jump out!',
      'Black glasses, B&W topo hoodie.',
    ]
    const next =
      greetings[(greetings.indexOf(customGreet ?? '') + 1) % greetings.length]
    setCustomGreet(next)
  }

  return (
    <div ref={boxRef} className="character-box">
      <div className="character-box__hud">
        <span className="mono-tag">
          {departed ? 'STATUS // JUMPED OUT' : 'AVATAR // 2D GHIBLI'}
        </span>
        <button
          type="button"
          className="pill-btn"
          onClick={() => setHiddenCompanion((h) => !h)}
          aria-label={
            hiddenCompanion
              ? 'Enable scroll-along character'
              : 'Keep character inside hero box'
          }
        >
          {hiddenCompanion ? (
            <Eye size={13} aria-hidden="true" />
          ) : (
            <EyeOff size={13} aria-hidden="true" />
          )}
          <span>{hiddenCompanion ? 'FOLLOW ON' : 'LOCK IN BOX'}</span>
        </button>
      </div>

      <div className="character-box__stage">
        <div className="character-box__copy">
          <span className="mono-tag">COMPANION GUIDE</span>
          <p className="character-box__headline">
            {departed
              ? 'Out exploring the page with you.'
              : 'Hello! Scroll down to watch me jump out of this box.'}
          </p>
          <p className="character-box__sub">
            {departed
              ? 'Scroll back up to land back inside the frame, or tap me in the corner to jump to top.'
              : '2D hand-drawn Ghibli avatar · Tap character to say hi.'}
          </p>
        </div>

        <div ref={slotRef} className="character-slot">
          {departed && (
            <div className="character-slot__ghost" aria-hidden="true">
              <span className="mono-tag">LEFT BOX</span>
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
              <img
                src="/soham-character.webp"
                alt="2D Studio Ghibli illustration of Soham wearing black glasses and a black-and-white topographic hoodie, waving hello"
                className="character-sprite"
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
