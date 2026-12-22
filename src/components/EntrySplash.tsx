import { useEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { PROFILE } from '../data/portfolio'
import {
  buildRealisticStars,
  buildSkyBackdrop,
  drawOpticalSparkle,
  drawRealisticStar,
  drawShootingStar,
  spawnShootingStar,
  type ShootingStar,
  type SkyStar,
  type TrailSpark,
} from '../utils/nightSkyCanvas'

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

// Oversized eye socket backing layers tucked completely BEHIND the punched-out lashes
// in /rig/entry-head-real.webp so there are ZERO seams or gaps during gaze or blink.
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

// Default resting gaze clearly looks UP toward Soham Chitimali
const REST_GAZE_X = 0
const REST_GAZE_Y = -9.5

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

// Organic Ghibli blink sweep: upper lid descends 80%, lower lid rises 20%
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

    let skyBackdrop: HTMLCanvasElement = buildSkyBackdrop(width, height)
    let stars: SkyStar[] = buildRealisticStars(width, height)
    const meteors: ShootingStar[] = []
    const sparks: TrailSpark[] = []

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      skyBackdrop = buildSkyBackdrop(width, height)
      stars = buildRealisticStars(width, height)
    }
    resize()
    window.addEventListener('resize', resize)

    // Gaze stays cleanly looking UP on load until real cursor travel occurs
    let mouseEngaged = false
    let originX: number | null = null
    let originY: number | null = null
    let pointerX = width * 0.5
    let pointerY = height * 0.2
    let lastGlintX = pointerX
    let lastGlintY = pointerY

    let gazeX = REST_GAZE_X
    let gazeY = REST_GAZE_Y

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
      if (e.clientX === 0 && e.clientY === 0 && originX === null) return

      if (originX === null || originY === null) {
        originX = e.clientX
        originY = e.clientY
      }
      pointerX = e.clientX
      pointerY = e.clientY

      // Engage eye tracking once cursor genuinely travels >= 6px after load
      if (!mouseEngaged) {
        if (Math.hypot(pointerX - originX, pointerY - originY) >= 6) {
          mouseEngaged = true
          lastGlintX = pointerX
          lastGlintY = pointerY
        }
        return
      }

      // Luminous multi-particle sparkly stardust cursor trail (without shifting background stars!)
      if (!reducedMotion && lastScrollActive) {
        const dist = Math.hypot(pointerX - lastGlintX, pointerY - lastGlintY)
        if (dist > 10 && sparks.length < 75) {
          lastGlintX = pointerX
          lastGlintY = pointerY
          const count = dist > 26 ? 3 : 2
          for (let i = 0; i < count; i++) {
            const diamond = Math.random() < 0.65
            const sparkPalette = ['#ffffff', '#dcebff', '#fff2cf', '#e8eeff']
            sparks.push({
              x: pointerX + (Math.random() - 0.5) * 14,
              y: pointerY + (Math.random() - 0.5) * 14,
              vx: (Math.random() - 0.5) * 26,
              vy: (Math.random() - 0.5) * 26 - 14,
              life: 0,
              maxLife: 0.55 + Math.random() * 0.45,
              size: diamond ? 2.6 + Math.random() * 3.8 : 0.9 + Math.random() * 1.1,
              color: sparkPalette[Math.floor(Math.random() * sparkPalette.length)],
              rot: Math.random() * Math.PI,
              rotVel: (Math.random() - 0.5) * 2.2,
              diamond,
            })
          }
        }
      }
    }

    const onPointerLeave = () => {
      mouseEngaged = false
      originX = null
      originY = null
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    document.addEventListener('pointerleave', onPointerLeave)

    // Schedule first shooting star ~1.05s after entrance, then natural intervals every 2.6-5.2s
    const startNow = performance.now()
    let nextMeteorAt = startNow + 1050

    // Natural asymmetric blink curve
    let nextBlinkAt = startNow + 2300
    let blinkStartAt = -1
    let doubleBlinkPending = false
    const BLINK_CLOSE_MS = 68
    const BLINK_HOLD_MS = 30
    const BLINK_OPEN_MS = 128
    const BLINK_TOTAL_MS = BLINK_CLOSE_MS + BLINK_HOLD_MS + BLINK_OPEN_MS

    let lastTime = startNow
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

      // --- 1. Rock-steady realistic night sky + Milky Way + shooting stars ---
      ctx.drawImage(skyBackdrop, 0, 0, width, height)
      const t = now * 0.001

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i]
        if (reducedMotion) {
          drawRealisticStar(ctx, s, s.baseAlpha * 0.85, 0, 0)
          continue
        }

        const tw = 0.55 + 0.45 * Math.sin(t * s.twinkleSpeed + s.twinklePhase)
        let flareBoost = 0
        if (mouseEngaged) {
          const dSq = (s.x - pointerX) ** 2 + (s.y - pointerY) ** 2
          if (dSq < 12100) {
            flareBoost = 1 - Math.sqrt(dSq) / 110
          }
        }
        const alpha = clamp(s.baseAlpha * (1 - s.twinkleAmp + s.twinkleAmp * tw) + flareBoost * 0.55, 0.1, 1)
        drawRealisticStar(ctx, s, alpha, flareBoost, t)
      }

      // Shooting stars / meteors
      if (!reducedMotion) {
        if (now >= nextMeteorAt) {
          meteors.push(spawnShootingStar(width, height))
          nextMeteorAt = now + 2400 + Math.random() * 2400
        }
        for (let i = meteors.length - 1; i >= 0; i--) {
          const m = meteors[i]
          m.life += dt
          if (m.life >= m.maxLife) {
            meteors.splice(i, 1)
            continue
          }
          m.x += m.vx * dt
          m.y += m.vy * dt
          drawShootingStar(ctx, m)
        }

        // Shimmering cursor diamond & stardust trail
        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i]
          sp.life += dt
          if (sp.life >= sp.maxLife) {
            sparks.splice(i, 1)
            continue
          }
          sp.x += sp.vx * dt
          sp.y += sp.vy * dt
          sp.vx *= 0.96
          sp.vy *= 0.96
          sp.rot += sp.rotVel * dt
          const p = sp.life / sp.maxLife
          const alpha = Math.pow(1 - p, 1.35) * 0.92
          if (sp.diamond) {
            drawOpticalSparkle(
              ctx,
              sp.x,
              sp.y,
              sp.size * (1 - p * 0.35),
              alpha,
              [224, 238, 255],
              sp.color,
              sp.rot,
            )
          } else {
            ctx.globalAlpha = alpha
            ctx.fillStyle = sp.color
            ctx.beginPath()
            ctx.arc(sp.x, sp.y, sp.size * (1 - p * 0.3), 0, Math.PI * 2)
            ctx.fill()
          }
        }
        ctx.globalAlpha = 1
      }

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

      // --- 3. Upward gaze at rest -> tracks pointer strictly after mouse movement starts ---
      let targetGazeX = REST_GAZE_X
      let targetGazeY = REST_GAZE_Y

      if (mouseEngaged && faceSvgRef.current) {
        const rect = faceSvgRef.current.getBoundingClientRect()
        const eyesScreenX = rect.left + (363 / HEAD_W) * rect.width
        const eyesScreenY = rect.top + (403 / HEAD_H) * rect.height
        const dx = pointerX - eyesScreenX
        const dy = pointerY - eyesScreenY
        const dist = Math.hypot(dx, dy)
        const norm = Math.min(1, dist / Math.max(220, width * 0.34))
        const ang = Math.atan2(dy, dx)

        targetGazeX = Math.cos(ang) * norm * 12.0
        targetGazeY = Math.sin(ang) * norm * 9.0
      }

      const damp = reducedMotion ? 1 : 1 - Math.exp(-dt * 11)
      gazeX += (targetGazeX - gazeX) * damp
      gazeY += (targetGazeY - gazeY) * damp

      const irisTuckY = blinkAmount * 3.0
      const eyeTransform = `translate(${gazeX.toFixed(2)}, ${(gazeY + irisTuckY).toFixed(2)})`
      leftIrisRef.current?.setAttribute('transform', eyeTransform)
      rightIrisRef.current?.setAttribute('transform', eyeTransform)

      // Keep head completely steady (zero jarring cursor shift); gentle breathing + scroll dip only
      const breatheY = reducedMotion ? 0 : Math.sin(t * 1.1) * 1.1
      headLayerRef.current?.setAttribute(
        'transform',
        `translate(0, ${(breatheY + 8 + scrollProgress * 22).toFixed(2)})`,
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
      <div className="entry-splash__flash" aria-hidden="true" />

      <div className="entry-splash__content">
        <div className="entry-splash__copy">
          <span className="entry-splash__eyebrow">
            <span>{PROFILE.coords}</span>
            <span className="entry-splash__eyebrow-sep" aria-hidden="true">·</span>
            <span lang="hi">{PROFILE.hiName}</span>
            <span className="entry-splash__eyebrow-sep" aria-hidden="true">·</span>
            <span lang="ja">{PROFILE.jpName}</span>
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
                <path ref={leftUpperLidRef} fill={`url(#${LEFT_EYE.lidGradId})`} opacity="0" />
                <path ref={leftLowerLidRef} fill={`url(#${LEFT_EYE.lidGradId})`} opacity="0" />
                <path
                  ref={leftLashRef}
                  fill="none"
                  stroke="#1b1411"
                  strokeLinecap="round"
                  strokeWidth="5"
                  opacity="0"
                />
              </g>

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
                <path ref={rightUpperLidRef} fill={`url(#${RIGHT_EYE.lidGradId})`} opacity="0" />
                <path ref={rightLowerLidRef} fill={`url(#${RIGHT_EYE.lidGradId})`} opacity="0" />
                <path
                  ref={rightLashRef}
                  fill="none"
                  stroke="#1b1411"
                  strokeLinecap="round"
                  strokeWidth="5"
                  opacity="0"
                />
              </g>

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
