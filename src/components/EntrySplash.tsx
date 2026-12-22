import { useEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { PROFILE } from '../data/portfolio'

interface Star {
  x: number
  y: number
  ox: number
  oy: number
  vx: number
  vy: number
  size: number
  depth: number
  alpha: number
  twinkleSpeed: number
  twinklePhase: number
  sparkle: boolean
  color: string
}

interface TrailSpark {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
  color: string
}

interface EyeAperture {
  cx: number
  cy: number
  rx: number
  ryTop: number
  ryBot: number
  irisX: number
  irisY: number
  irisSize: number
  clipId: string
  scleraGradId: string
  lidGradId: string
  scleraTop: string
  scleraMid: string
  scleraBot: string
  lidShadow: string
  lidMid: string
  lidLight: string
}

const HEAD_W = 710
const HEAD_H = 512

// Oversized eye socket backing layers tucked completely BEHIND the real punched-out lashes
// in /rig/entry-head-real.webp (710×512) so there are ZERO seams or gaps during gaze or blink!
const LEFT_EYE: EyeAperture = {
  cx: 253.0,
  cy: 396.5,
  rx: 58.0,
  ryTop: 45.0,
  ryBot: 45.0,
  irisX: 258,
  irisY: 400,
  irisSize: 84,
  clipId: 'entry-real-eye-clip-l',
  scleraGradId: 'entry-real-sclera-l',
  lidGradId: 'entry-real-lid-l',
  scleraTop: '#d7cec9',
  scleraMid: '#f3ede9',
  scleraBot: '#f8f2ee',
  lidShadow: '#9e623e',
  lidMid: '#c07d53',
  lidLight: '#cb875b',
}

const RIGHT_EYE: EyeAperture = {
  cx: 472.0,
  cy: 405.5,
  rx: 55.0,
  ryTop: 44.0,
  ryBot: 44.0,
  irisX: 466,
  irisY: 405,
  irisSize: 84,
  clipId: 'entry-real-eye-clip-r',
  scleraGradId: 'entry-real-sclera-r',
  lidGradId: 'entry-real-lid-r',
  scleraTop: '#dcd3cd',
  scleraMid: '#f7f1ed',
  scleraBot: '#fcf8f5',
  lidShadow: '#a66642',
  lidMid: '#c67f57',
  lidLight: '#e4a46d',
}

const STAR_COLORS = ['#ffffff', '#f4f4ff', '#e8eeff', '#fff3d6', '#d8e2ff']

// Default resting gaze looks upward toward the title
const REST_GAZE_X = 0
const REST_GAZE_Y = -6.5

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

function buildEyeClipPath(eye: EyeAperture): string {
  const { cx, cy, rx, ryTop, ryBot } = eye
  const lx = cx - rx
  const rxEdge = cx + rx
  return [
    `M ${lx.toFixed(1)} ${cy.toFixed(1)}`,
    `C ${(lx + rx * 0.25).toFixed(1)} ${(cy - ryTop * 1.15).toFixed(1)}, ${(rxEdge - rx * 0.25).toFixed(1)} ${(cy - ryTop * 1.15).toFixed(1)}, ${rxEdge.toFixed(1)} ${cy.toFixed(1)}`,
    `C ${(rxEdge - rx * 0.25).toFixed(1)} ${(cy + ryBot * 1.15).toFixed(1)}, ${(lx + rx * 0.25).toFixed(1)} ${(cy + ryBot * 1.15).toFixed(1)}, ${lx.toFixed(1)} ${cy.toFixed(1)}`,
    'Z',
  ].join(' ')
}

// Natural organic Ghibli blink sweep: upper lid descends 80%, lower lid rises 20%
function computeBlinkPaths(eye: EyeAperture, b: number) {
  const { cx, cy, rx, ryTop, ryBot } = eye
  const padX = rx + 12
  const x0 = cx - padX
  const x1 = cx + padX
  const topAnchor = cy - ryTop - 30
  const botAnchor = cy + ryBot + 30
  const closedMidY = cy + 8.0

  const topEdgeStartY = cy - ryTop * 0.92
  const upperY = topEdgeStartY + (closedMidY - topEdgeStartY) * Math.min(1, b * 1.02)
  // Calm downward-curved Ghibli closed eyelid at b=1
  const upperCurveCtrlY = upperY - (1 - b * 1.38) * (ryTop * 0.42)

  const topLidFill = [
    `M ${x0.toFixed(1)} ${topAnchor.toFixed(1)}`,
    `L ${x1.toFixed(1)} ${topAnchor.toFixed(1)}`,
    `L ${x1.toFixed(1)} ${(upperY + 2).toFixed(1)}`,
    `Q ${cx.toFixed(1)} ${upperCurveCtrlY.toFixed(1)}, ${x0.toFixed(1)} ${(upperY + 2).toFixed(1)}`,
    'Z',
  ].join(' ')

  const lashLine = `M ${(cx - rx + 2).toFixed(1)} ${(upperY + 1.5).toFixed(1)} Q ${cx.toFixed(1)} ${(upperCurveCtrlY + 1.5).toFixed(1)}, ${(cx + rx - 2).toFixed(1)} ${(upperY + 1.5).toFixed(1)}`

  const botEdgeStartY = cy + ryBot * 0.95
  const lowerY = botEdgeStartY - (botEdgeStartY - (closedMidY - 1.5)) * Math.min(1, b * 0.96)
  const lowerCurveCtrlY = lowerY + (1 - b * 1.35) * (ryBot * 0.25)

  const lowerLidFill = [
    `M ${x0.toFixed(1)} ${botAnchor.toFixed(1)}`,
    `L ${x1.toFixed(1)} ${botAnchor.toFixed(1)}`,
    `L ${x1.toFixed(1)} ${(lowerY - 1).toFixed(1)}`,
    `Q ${cx.toFixed(1)} ${lowerCurveCtrlY.toFixed(1)}, ${x0.toFixed(1)} ${(lowerY - 1).toFixed(1)}`,
    'Z',
  ].join(' ')

  return { topLidFill, lashLine, lowerLidFill }
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  alpha: number,
  color: string,
  rot: number,
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rot)
  ctx.globalAlpha = alpha
  ctx.fillStyle = color
  ctx.beginPath()
  const inner = r * 0.22
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : inner
    const ang = (i * Math.PI) / 4
    const px = Math.cos(ang) * rad
    const py = Math.sin(ang) * rad
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

export function EntrySplash() {
  const overlayRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const faceSvgRef = useRef<SVGSVGElement | null>(null)
  const headLayerRef = useRef<SVGGElement | null>(null)

  const leftIrisRef = useRef<SVGGElement | null>(null)
  const rightIrisRef = useRef<SVGGElement | null>(null)
  const leftUpperLidRef = useRef<SVGPathElement | null>(null)
  const leftLashRef = useRef<SVGPathElement | null>(null)
  const leftLowerLidRef = useRef<SVGPathElement | null>(null)
  const rightUpperLidRef = useRef<SVGPathElement | null>(null)
  const rightLashRef = useRef<SVGPathElement | null>(null)
  const rightLowerLidRef = useRef<SVGPathElement | null>(null)

  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    let width = window.innerWidth
    let height = window.innerHeight
    let dpr = Math.min(window.devicePixelRatio || 1, 2)

    const buildStars = (): Star[] => {
      const count = Math.min(240, Math.max(110, Math.floor((width * height) / 6200)))
      return Array.from({ length: count }, () => {
        const depth = 0.25 + Math.random() * 0.75
        const ox = Math.random() * width
        const oy = Math.random() * height
        const sparkle = Math.random() < 0.22
        return {
          x: ox,
          y: oy,
          ox,
          oy,
          vx: 0,
          vy: 0,
          size: sparkle ? 3.2 + Math.random() * 3.8 : 0.7 + depth * 1.9,
          depth,
          alpha: 0.25 + Math.random() * 0.65,
          twinkleSpeed: 0.8 + Math.random() * 2.2,
          twinklePhase: Math.random() * Math.PI * 2,
          sparkle,
          color: STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)],
        }
      })
    }

    let stars: Star[] = []
    let sparks: TrailSpark[] = []

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      stars = buildStars()
    }
    resize()
    window.addEventListener('resize', resize)

    let pointerActive = false
    let pointerX = width * 0.5
    let pointerY = height * 0.22
    let lastSparkX = pointerX
    let lastSparkY = pointerY

    let gazeX = REST_GAZE_X
    let gazeY = REST_GAZE_Y
    let headTx = 0
    let headTy = 0
    let headRot = 0

    let scrollProgress = 0
    let lastScrollActive = true

    const updateScroll = () => {
      const p = clamp(window.scrollY / Math.max(1, window.innerHeight), 0, 1)
      scrollProgress = p
      const eased = 1 - Math.pow(1 - p, 2.2)

      if (overlayRef.current) {
        const yPct = -(eased * 104)
        const radius = Math.round(Math.sin(p * Math.PI * 0.5) * 44)
        overlayRef.current.style.transform = `translate3d(0, ${yPct.toFixed(2)}%, 0)`
        overlayRef.current.style.borderBottomLeftRadius = `${radius}px`
        overlayRef.current.style.borderBottomRightRadius = `${radius}px`
        const hidden = p >= 0.995
        overlayRef.current.style.visibility = hidden ? 'hidden' : 'visible'
        overlayRef.current.style.pointerEvents = p > 0.65 ? 'none' : 'auto'
        lastScrollActive = !hidden
      }
      setDismissed(p >= 0.995)
    }
    updateScroll()
    window.addEventListener('scroll', updateScroll, { passive: true })

    const onPointerMove = (e: PointerEvent) => {
      pointerActive = true
      pointerX = e.clientX
      pointerY = e.clientY

      if (!reducedMotion && lastScrollActive) {
        const dist = Math.hypot(pointerX - lastSparkX, pointerY - lastSparkY)
        if (dist > 14 && sparks.length < 70) {
          lastSparkX = pointerX
          lastSparkY = pointerY
          for (let i = 0; i < 2; i++) {
            sparks.push({
              x: pointerX + (Math.random() - 0.5) * 14,
              y: pointerY + (Math.random() - 0.5) * 14,
              vx: (Math.random() - 0.5) * 0.9,
              vy: (Math.random() - 0.5) * 0.9 - 0.25,
              life: 0,
              maxLife: 0.45 + Math.random() * 0.45,
              size: 1.8 + Math.random() * 4.2,
              color: STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)],
            })
          }
        }
      }
    }

    const onPointerLeave = () => {
      pointerActive = false
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    document.addEventListener('pointerleave', onPointerLeave)

    // Natural asymmetric blink curve: snappy close (68ms) -> short hold (30ms) -> smooth ease-out open (128ms)
    let nextBlinkAt = performance.now() + 2100
    let blinkStartAt = -1
    let doubleBlinkPending = false
    const BLINK_CLOSE_MS = 68
    const BLINK_HOLD_MS = 30
    const BLINK_OPEN_MS = 128
    const BLINK_TOTAL_MS = BLINK_CLOSE_MS + BLINK_HOLD_MS + BLINK_OPEN_MS

    let lastTime = performance.now()
    let rafId = 0

    const applyBlink = (
      eye: EyeAperture,
      b: number,
      upperLid: SVGPathElement | null,
      lash: SVGPathElement | null,
      lowerLid: SVGPathElement | null,
    ) => {
      const { topLidFill, lashLine, lowerLidFill } = computeBlinkPaths(eye, b)
      const visible = b > 0.015
      if (upperLid) {
        upperLid.setAttribute('d', topLidFill)
        upperLid.setAttribute('opacity', visible ? '1' : '0')
      }
      if (lowerLid) {
        lowerLid.setAttribute('d', lowerLidFill)
        lowerLid.setAttribute('opacity', visible ? '1' : '0')
      }
      if (lash) {
        lash.setAttribute('d', lashLine)
        lash.setAttribute('opacity', visible ? clamp(b * 2.2, 0, 1).toFixed(2) : '0')
        lash.setAttribute('stroke-width', (5.4 - b * 1.1).toFixed(2))
      }
    }

    const frame = (now: number) => {
      rafId = requestAnimationFrame(frame)
      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now

      if (!lastScrollActive) return

      // --- 1. Glittery interactive starfield ---
      ctx.clearRect(0, 0, width, height)

      const normPX = (pointerX / Math.max(1, width) - 0.5) * 2
      const normPY = (pointerY / Math.max(1, height) - 0.5) * 2
      const t = now * 0.001

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i]
        if (!reducedMotion) {
          s.oy -= s.depth * 3.5 * dt
          if (s.oy < -12) {
            s.oy = height + 12
            s.ox = Math.random() * width
            s.x = s.ox
            s.y = s.oy
          }

          const targetX = s.ox - normPX * s.depth * 22
          const targetY = s.oy - normPY * s.depth * 14

          const dx = s.x - pointerX
          const dy = s.y - pointerY
          const distSq = dx * dx + dy * dy
          const influence = 165
          let flare = 0

          if (pointerActive && distSq < influence * influence && distSq > 1) {
            const dist = Math.sqrt(distSq)
            const force = (1 - dist / influence) * (1.8 + s.depth * 2.1)
            s.vx += (dx / dist) * force * dt * 16
            s.vy += (dy / dist) * force * dt * 16
            flare = 1 - dist / influence
          }

          s.vx += (targetX - s.x) * 4.5 * dt
          s.vy += (targetY - s.y) * 4.5 * dt
          s.vx *= 0.88
          s.vy *= 0.88
          s.x += s.vx
          s.y += s.vy

          const tw = 0.55 + 0.45 * Math.sin(t * s.twinkleSpeed + s.twinklePhase)
          const alpha = clamp(s.alpha * tw + flare * 0.65, 0.08, 1)

          if (s.sparkle || flare > 0.35) {
            const r = s.size * (0.85 + tw * 0.35) + flare * 5.2
            drawFourPointStar(
              ctx,
              s.x,
              s.y,
              r,
              alpha,
              s.color,
              t * 0.25 * (s.depth > 0.6 ? 1 : -1) + s.twinklePhase,
            )
          } else {
            ctx.globalAlpha = alpha
            ctx.fillStyle = s.color
            ctx.beginPath()
            ctx.arc(s.x, s.y, s.size + flare * 1.4, 0, Math.PI * 2)
            ctx.fill()
          }
        } else {
          ctx.globalAlpha = s.alpha * 0.75
          ctx.fillStyle = s.color
          ctx.beginPath()
          ctx.arc(s.ox, s.oy, s.sparkle ? s.size * 0.4 : s.size, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      if (!reducedMotion && sparks.length > 0) {
        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i]
          sp.life += dt
          if (sp.life >= sp.maxLife) {
            sparks.splice(i, 1)
            continue
          }
          sp.x += sp.vx
          sp.y += sp.vy
          const progress = sp.life / sp.maxLife
          const alpha = (1 - progress) * 0.9
          drawFourPointStar(
            ctx,
            sp.x,
            sp.y,
            sp.size * (1 - progress * 0.45),
            alpha,
            sp.color,
            progress * Math.PI * 0.5,
          )
        }
      }
      ctx.globalAlpha = 1

      // --- 2. Natural blinking curve ---
      let blinkAmount = 0
      if (!reducedMotion) {
        if (blinkStartAt < 0 && now >= nextBlinkAt) {
          blinkStartAt = now
        }
        if (blinkStartAt >= 0) {
          const elapsed = now - blinkStartAt
          if (elapsed >= BLINK_TOTAL_MS) {
            blinkStartAt = -1
            if (doubleBlinkPending) {
              doubleBlinkPending = false
              nextBlinkAt = now + 145
            } else {
              doubleBlinkPending = Math.random() < 0.22
              nextBlinkAt = now + 2900 + Math.random() * 2600
            }
          } else if (elapsed < BLINK_CLOSE_MS) {
            const p = elapsed / BLINK_CLOSE_MS
            blinkAmount = p * p
          } else if (elapsed < BLINK_CLOSE_MS + BLINK_HOLD_MS) {
            blinkAmount = 1
          } else {
            const p = (elapsed - BLINK_CLOSE_MS - BLINK_HOLD_MS) / BLINK_OPEN_MS
            blinkAmount = Math.pow(1 - p, 2.2)
          }
        }
      }

      // --- 3. Smooth damped eye gaze tracking (with subtle iris tuck on blink) ---
      let targetGazeX = REST_GAZE_X
      let targetGazeY = REST_GAZE_Y
      let targetHeadTx = 0
      let targetHeadTy = 0
      let targetHeadRot = 0

      if (pointerActive && faceSvgRef.current) {
        const rect = faceSvgRef.current.getBoundingClientRect()
        // Eye midpoint in viewBox "0 0 710 512" is (363, 403)
        const eyesScreenX = rect.left + (363 / HEAD_W) * rect.width
        const eyesScreenY = rect.top + (403 / HEAD_H) * rect.height
        const dx = pointerX - eyesScreenX
        const dy = pointerY - eyesScreenY
        const dist = Math.hypot(dx, dy)
        const norm = Math.min(1, dist / Math.max(220, width * 0.34))
        const ang = Math.atan2(dy, dx)

        targetGazeX = Math.cos(ang) * norm * 11.5
        targetGazeY = Math.sin(ang) * norm * 8.5

        targetHeadTx = normPX * 6.0
        targetHeadTy = normPY * 2.5
        targetHeadRot = normPX * 0.9
      } else if (!reducedMotion) {
        targetGazeX = Math.sin(t * 0.55) * 1.6
        targetGazeY = REST_GAZE_Y + Math.cos(t * 0.7) * 0.7
        targetHeadTy = Math.sin(t * 1.15) * 1.8
      }

      const damp = reducedMotion ? 1 : 1 - Math.exp(-dt * 11)
      gazeX += (targetGazeX - gazeX) * damp
      gazeY += (targetGazeY - gazeY) * damp
      headTx += (targetHeadTx - headTx) * (1 - Math.exp(-dt * 5))
      headTy += (targetHeadTy - headTy) * (1 - Math.exp(-dt * 5))
      headRot += (targetHeadRot - headRot) * (1 - Math.exp(-dt * 5))

      const irisTuckY = blinkAmount * 3.0
      const eyeTransform = `translate(${gazeX.toFixed(2)}, ${(gazeY + irisTuckY).toFixed(2)})`
      leftIrisRef.current?.setAttribute('transform', eyeTransform)
      rightIrisRef.current?.setAttribute('transform', eyeTransform)

      // Offset down slightly (+8) so gentle breathing motion never reveals a gap at the bottom screen edge
      headLayerRef.current?.setAttribute(
        'transform',
        `translate(${headTx.toFixed(2)}, ${(headTy + 8 + scrollProgress * 24).toFixed(2)}) rotate(${headRot.toFixed(2)} 355 512)`,
      )

      applyBlink(
        LEFT_EYE,
        blinkAmount,
        leftUpperLidRef.current,
        leftLashRef.current,
        leftLowerLidRef.current,
      )
      applyBlink(
        RIGHT_EYE,
        blinkAmount,
        rightUpperLidRef.current,
        rightLashRef.current,
        rightLowerLidRef.current,
      )
    }

    rafId = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
      window.removeEventListener('scroll', updateScroll)
      window.removeEventListener('pointermove', onPointerMove)
      document.removeEventListener('pointerleave', onPointerLeave)
    }
  }, [])

  const handleEnter = () => {
    window.scrollTo({ top: window.innerHeight, behavior: 'smooth' })
  }

  return (
    <div
      ref={overlayRef}
      className="entry-splash"
      aria-label="Portfolio entry screen"
      aria-hidden={dismissed}
    >
      <canvas ref={canvasRef} className="entry-splash__stars" aria-hidden="true" />

      <div className="entry-splash__content">
        <div className="entry-splash__copy">
          <span className="entry-splash__eyebrow">
            {PROFILE.coords} · <span lang="ja">{PROFILE.jpName}</span>
          </span>
          <h2 className="entry-splash__title">{PROFILE.name}</h2>
          <p className="entry-splash__subtitle">Full-Stack &amp; AI Engineer</p>

          <button
            type="button"
            className="entry-splash__enter"
            onClick={handleEnter}
            tabIndex={dismissed ? -1 : 0}
          >
            <span>SCROLL TO ENTER</span>
            <ChevronDown size={15} aria-hidden="true" />
          </button>
        </div>

        <div className="entry-splash__character" aria-hidden="true">
          <svg
            ref={faceSvgRef}
            className="entry-splash__face-svg"
            viewBox={`0 0 ${HEAD_W} ${HEAD_H}`}
            preserveAspectRatio="xMidYMax meet"
          >
            <defs>
              <radialGradient id="entry-head-halo" cx="50%" cy="56%" r="52%">
                <stop offset="0%" stopColor="rgba(164, 184, 255, 0.22)" />
                <stop offset="55%" stopColor="rgba(120, 142, 224, 0.08)" />
                <stop offset="100%" stopColor="rgba(0, 0, 0, 0)" />
              </radialGradient>

              <clipPath id={LEFT_EYE.clipId}>
                <path d={buildEyeClipPath(LEFT_EYE)} />
              </clipPath>
              <clipPath id={RIGHT_EYE.clipId}>
                <path d={buildEyeClipPath(RIGHT_EYE)} />
              </clipPath>

              <linearGradient id={LEFT_EYE.scleraGradId} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={LEFT_EYE.scleraTop} />
                <stop offset="28%" stopColor={LEFT_EYE.scleraMid} />
                <stop offset="100%" stopColor={LEFT_EYE.scleraBot} />
              </linearGradient>
              <linearGradient id={RIGHT_EYE.scleraGradId} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={RIGHT_EYE.scleraTop} />
                <stop offset="28%" stopColor={RIGHT_EYE.scleraMid} />
                <stop offset="100%" stopColor={RIGHT_EYE.scleraBot} />
              </linearGradient>

              <linearGradient id={LEFT_EYE.lidGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={LEFT_EYE.lidShadow} />
                <stop offset="52%" stopColor={LEFT_EYE.lidMid} />
                <stop offset="100%" stopColor={LEFT_EYE.lidLight} />
              </linearGradient>
              <linearGradient id={RIGHT_EYE.lidGradId} x1="0%" y1="0%" x2="100%" y2="85%">
                <stop offset="0%" stopColor={RIGHT_EYE.lidShadow} />
                <stop offset="48%" stopColor={RIGHT_EYE.lidMid} />
                <stop offset="100%" stopColor={RIGHT_EYE.lidLight} />
              </linearGradient>
            </defs>

            <ellipse cx="355" cy="315" rx="340" ry="265" fill="url(#entry-head-halo)" />

            <g ref={headLayerRef} transform="translate(0, 8)">
              {/* Left eye socket behind painted cutout */}
              <g clipPath={`url(#${LEFT_EYE.clipId})`}>
                <rect
                  x={LEFT_EYE.cx - LEFT_EYE.rx - 6}
                  y={LEFT_EYE.cy - LEFT_EYE.ryTop - 6}
                  width={(LEFT_EYE.rx + 6) * 2}
                  height={LEFT_EYE.ryTop + LEFT_EYE.ryBot + 12}
                  fill={`url(#${LEFT_EYE.scleraGradId})`}
                />
                <g ref={leftIrisRef} transform={`translate(${REST_GAZE_X}, ${REST_GAZE_Y})`}>
                  <image
                    href="/rig/entry-iris-l.webp"
                    x={LEFT_EYE.irisX - LEFT_EYE.irisSize / 2}
                    y={LEFT_EYE.irisY - LEFT_EYE.irisSize / 2}
                    width={LEFT_EYE.irisSize}
                    height={LEFT_EYE.irisSize}
                  />
                </g>
                <path
                  ref={leftUpperLidRef}
                  fill={`url(#${LEFT_EYE.lidGradId})`}
                  opacity="0"
                />
                <path
                  ref={leftLowerLidRef}
                  fill={`url(#${LEFT_EYE.lidGradId})`}
                  opacity="0"
                />
                <path
                  ref={leftLashRef}
                  fill="none"
                  stroke="#1b1411"
                  strokeLinecap="round"
                  strokeWidth="5"
                  opacity="0"
                />
              </g>

              {/* Right eye socket behind painted cutout */}
              <g clipPath={`url(#${RIGHT_EYE.clipId})`}>
                <rect
                  x={RIGHT_EYE.cx - RIGHT_EYE.rx - 6}
                  y={RIGHT_EYE.cy - RIGHT_EYE.ryTop - 6}
                  width={(RIGHT_EYE.rx + 6) * 2}
                  height={RIGHT_EYE.ryTop + RIGHT_EYE.ryBot + 12}
                  fill={`url(#${RIGHT_EYE.scleraGradId})`}
                />
                <g ref={rightIrisRef} transform={`translate(${REST_GAZE_X}, ${REST_GAZE_Y})`}>
                  <image
                    href="/rig/entry-iris-r.webp"
                    x={RIGHT_EYE.irisX - RIGHT_EYE.irisSize / 2}
                    y={RIGHT_EYE.irisY - RIGHT_EYE.irisSize / 2}
                    width={RIGHT_EYE.irisSize}
                    height={RIGHT_EYE.irisSize}
                  />
                </g>
                <path
                  ref={rightUpperLidRef}
                  fill={`url(#${RIGHT_EYE.lidGradId})`}
                  opacity="0"
                />
                <path
                  ref={rightLowerLidRef}
                  fill={`url(#${RIGHT_EYE.lidGradId})`}
                  opacity="0"
                />
                <path
                  ref={rightLashRef}
                  fill="none"
                  stroke="#1b1411"
                  strokeLinecap="round"
                  strokeWidth="5"
                  opacity="0"
                />
              </g>

              {/* Real high-res painted Studio Ghibli head overlay with matte-black glasses */}
              <image
                href="/rig/entry-head-real.webp"
                x="0"
                y="0"
                width={HEAD_W}
                height={HEAD_H}
              />
            </g>
          </svg>
        </div>
      </div>
    </div>
  )
}
