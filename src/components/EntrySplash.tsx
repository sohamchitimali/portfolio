import { useEffect, useId, useRef, useState } from 'react'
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

const STAR_COLORS = ['#ffffff', '#f4f4ff', '#e8eeff', '#fff3d6', '#d8e2ff']

const LEFT_EYE = { cx: 253.5, cy: 389, rx: 39.5, ryTop: 31, ryBot: 29 }
const RIGHT_EYE = { cx: 447.5, cy: 389, rx: 39.5, ryTop: 31, ryBot: 29 }

// Default resting gaze looks upward toward the title (YouTube model-release thumbnail vibe)
const REST_GAZE_X = 0
const REST_GAZE_Y = -9.5

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

function eyeSocketPath(e: typeof LEFT_EYE): string {
  const { cx, cy, rx, ryTop, ryBot } = e
  return [
    `M ${(cx - rx).toFixed(1)} ${cy.toFixed(1)}`,
    `C ${(cx - rx).toFixed(1)} ${(cy - ryTop * 0.95).toFixed(1)} ${(cx - rx * 0.5).toFixed(1)} ${(cy - ryTop).toFixed(1)} ${cx.toFixed(1)} ${(cy - ryTop).toFixed(1)}`,
    `C ${(cx + rx * 0.5).toFixed(1)} ${(cy - ryTop).toFixed(1)} ${(cx + rx).toFixed(1)} ${(cy - ryTop * 0.95).toFixed(1)} ${(cx + rx).toFixed(1)} ${cy.toFixed(1)}`,
    `C ${(cx + rx).toFixed(1)} ${(cy + ryBot * 0.92).toFixed(1)} ${(cx + rx * 0.5).toFixed(1)} ${(cy + ryBot).toFixed(1)} ${cx.toFixed(1)} ${(cy + ryBot).toFixed(1)}`,
    `C ${(cx - rx * 0.5).toFixed(1)} ${(cy + ryBot).toFixed(1)} ${(cx - rx).toFixed(1)} ${(cy + ryBot * 0.92).toFixed(1)} ${(cx - rx).toFixed(1)} ${cy.toFixed(1)}`,
    'Z',
  ].join(' ')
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
  const uid = useId().replace(/:/g, '')
  const leftClipId = `entry-eye-l-${uid}`
  const rightClipId = `entry-eye-r-${uid}`
  const irisGradId = `entry-iris-${uid}`
  const scleraGradId = `entry-sclera-${uid}`
  const haloGradId = `entry-halo-${uid}`

  const overlayRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const faceSvgRef = useRef<SVGSVGElement | null>(null)
  const headLayerRef = useRef<SVGGElement | null>(null)

  const leftIrisRef = useRef<SVGGElement | null>(null)
  const rightIrisRef = useRef<SVGGElement | null>(null)
  const leftLidRef = useRef<SVGGElement | null>(null)
  const rightLidRef = useRef<SVGGElement | null>(null)
  const hintRef = useRef<HTMLButtonElement | null>(null)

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

    // Pointer & gaze state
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

    // Blink scheduler
    let nextBlinkAt = performance.now() + 2200
    let blinkStartAt = -1
    let doubleBlinkPending = false
    const BLINK_DURATION = 165

    let lastTime = performance.now()
    let rafId = 0

    const frame = (now: number) => {
      rafId = requestAnimationFrame(frame)
      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now

      if (!lastScrollActive) return

      // --- 1. Draw glittery interactive starfield ---
      ctx.clearRect(0, 0, width, height)

      const normPX = (pointerX / Math.max(1, width) - 0.5) * 2
      const normPY = (pointerY / Math.max(1, height) - 0.5) * 2
      const t = now * 0.001

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i]
        if (!reducedMotion) {
          // Gentle ambient drift
          s.oy -= s.depth * 3.5 * dt
          if (s.oy < -12) {
            s.oy = height + 12
            s.ox = Math.random() * width
            s.x = s.ox
            s.y = s.oy
          }

          // Pointer parallax target
          const targetX = s.ox - normPX * s.depth * 22
          const targetY = s.oy - normPY * s.depth * 14

          // Interactive cursor repel + sparkle boost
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

      // Cursor glitter trail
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

      // --- 2. Eye gaze tracking toward mouse (or upward to title at rest) ---
      let targetGazeX = REST_GAZE_X
      let targetGazeY = REST_GAZE_Y
      let targetHeadTx = 0
      let targetHeadTy = 0
      let targetHeadRot = 0

      if (pointerActive && faceSvgRef.current) {
        const rect = faceSvgRef.current.getBoundingClientRect()
        // Midpoint of both eyes on screen in SVG viewBox (66, 8, 528, 478)
        const eyesScreenX = rect.left + ((350 - 66) / 528) * rect.width
        const eyesScreenY = rect.top + ((389 - 8) / 478) * rect.height
        const dx = pointerX - eyesScreenX
        const dy = pointerY - eyesScreenY
        const dist = Math.hypot(dx, dy)
        const norm = Math.min(1, dist / Math.max(220, width * 0.34))
        const ang = Math.atan2(dy, dx)

        targetGazeX = Math.cos(ang) * norm * 13.5
        targetGazeY = Math.sin(ang) * norm * 11.5

        targetHeadTx = normPX * 8
        targetHeadTy = normPY * 4
        targetHeadRot = normPX * 1.15
      } else if (!reducedMotion) {
        // Gentle living breathing micro-shift while gazing upward
        targetGazeX = Math.sin(t * 0.55) * 1.8
        targetGazeY = REST_GAZE_Y + Math.cos(t * 0.7) * 0.8
        targetHeadTy = Math.sin(t * 1.15) * 2.2
      }

      const damp = reducedMotion ? 1 : 1 - Math.exp(-dt * 11)
      gazeX += (targetGazeX - gazeX) * damp
      gazeY += (targetGazeY - gazeY) * damp
      headTx += (targetHeadTx - headTx) * (1 - Math.exp(-dt * 5))
      headTy += (targetHeadTy - headTy) * (1 - Math.exp(-dt * 5))
      headRot += (targetHeadRot - headRot) * (1 - Math.exp(-dt * 5))

      const eyeTransform = `translate(${gazeX.toFixed(2)}, ${gazeY.toFixed(2)})`
      leftIrisRef.current?.setAttribute('transform', eyeTransform)
      rightIrisRef.current?.setAttribute('transform', eyeTransform)

      headLayerRef.current?.setAttribute(
        'transform',
        `translate(${headTx.toFixed(2)}, ${(headTy + scrollProgress * 26).toFixed(2)}) rotate(${headRot.toFixed(2)} 350 420)`,
      )

      // --- 3. Alive blinking animation ---
      let blinkAmount = 0
      if (!reducedMotion) {
        if (blinkStartAt < 0 && now >= nextBlinkAt) {
          blinkStartAt = now
        }
        if (blinkStartAt >= 0) {
          const elapsed = now - blinkStartAt
          if (elapsed >= BLINK_DURATION) {
            blinkStartAt = -1
            if (doubleBlinkPending) {
              doubleBlinkPending = false
              nextBlinkAt = now + 150
            } else {
              const willDouble = Math.random() < 0.22
              doubleBlinkPending = willDouble
              nextBlinkAt = now + 2800 + Math.random() * 2600
            }
          } else {
            const p = elapsed / BLINK_DURATION
            // Smooth close -> brief shut -> smooth open
            blinkAmount = p < 0.42 ? Math.sin((p / 0.42) * (Math.PI / 2)) : p > 0.56 ? Math.cos(((p - 0.56) / 0.44) * (Math.PI / 2)) : 1
          }
        }
      }

      const lidScaleY = clamp(blinkAmount, 0, 1)
      const lidVisible = lidScaleY > 0.02
      for (const [lidRef, eye] of [
        [leftLidRef, LEFT_EYE],
        [rightLidRef, RIGHT_EYE],
      ] as const) {
        const g = lidRef.current
        if (!g) continue
        g.setAttribute('opacity', lidVisible ? '1' : '0')
        const topY = eye.cy - eye.ryTop - 4
        const fullH = eye.ryTop + eye.ryBot + 10
        g.setAttribute(
          'transform',
          `translate(0, ${topY}) scale(1, ${lidScaleY.toFixed(3)}) translate(0, ${-topY})`,
        )
        const rect = g.querySelector('rect')
        if (rect) {
          rect.setAttribute('y', String(topY))
          rect.setAttribute('height', String(fullH))
        }
      }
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
          <p className="entry-splash__subtitle">
            Full-Stack &amp; AI Engineer
          </p>

          <button
            ref={hintRef}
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
            viewBox="66 8 528 478"
            preserveAspectRatio="xMidYMax meet"
          >
            <defs>
              <clipPath id={leftClipId}>
                <path d={eyeSocketPath(LEFT_EYE)} />
              </clipPath>
              <clipPath id={rightClipId}>
                <path d={eyeSocketPath(RIGHT_EYE)} />
              </clipPath>

              <radialGradient id={irisGradId} cx="50%" cy="62%" r="54%">
                <stop offset="0%" stopColor="#d9893d" />
                <stop offset="48%" stopColor="#8c4b22" />
                <stop offset="86%" stopColor="#3c1e10" />
                <stop offset="100%" stopColor="#1b0c06" />
              </radialGradient>

              <linearGradient id={scleraGradId} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#cfb5a6" />
                <stop offset="28%" stopColor="#f6eee7" />
                <stop offset="100%" stopColor="#fffaf5" />
              </linearGradient>

              <radialGradient id={haloGradId} cx="50%" cy="62%" r="52%">
                <stop offset="0%" stopColor="rgba(196, 210, 255, 0.22)" />
                <stop offset="48%" stopColor="rgba(130, 152, 230, 0.08)" />
                <stop offset="100%" stopColor="rgba(12, 14, 26, 0)" />
              </radialGradient>
            </defs>

            {/* Subtle celestial rim glow behind hair silhouette */}
            <ellipse cx="342" cy="285" rx="285" ry="225" fill={`url(#${haloGradId})`} />

            <g ref={headLayerRef}>
              {/* Layer 1: Left Eye socket (sclera + mouse-tracking iris + blinking lid) */}
              <g clipPath={`url(#${leftClipId})`}>
                <rect
                  x={LEFT_EYE.cx - 46}
                  y={LEFT_EYE.cy - 38}
                  width="92"
                  height="78"
                  fill={`url(#${scleraGradId})`}
                />
                <g ref={leftIrisRef} transform={`translate(${REST_GAZE_X}, ${REST_GAZE_Y})`}>
                  <ellipse
                    cx={LEFT_EYE.cx}
                    cy={LEFT_EYE.cy + 1}
                    rx="23.5"
                    ry="25"
                    fill={`url(#${irisGradId})`}
                  />
                  <ellipse
                    cx={LEFT_EYE.cx}
                    cy={LEFT_EYE.cy + 0.5}
                    rx="11.5"
                    ry="13"
                    fill="#140905"
                  />
                  {/* Starlight catchlights */}
                  <ellipse
                    cx={LEFT_EYE.cx - 8}
                    cy={LEFT_EYE.cy - 9}
                    rx="6.2"
                    ry="5.2"
                    fill="#ffffff"
                    opacity="0.96"
                  />
                  <circle
                    cx={LEFT_EYE.cx + 8.5}
                    cy={LEFT_EYE.cy + 9}
                    r="2.8"
                    fill="#fff1cf"
                    opacity="0.88"
                  />
                </g>
                {/* Eyelid blink */}
                <g ref={leftLidRef} opacity="0">
                  <rect
                    x={LEFT_EYE.cx - 48}
                    y={LEFT_EYE.cy - 35}
                    width="96"
                    height="70"
                    fill="#c89264"
                  />
                  <path
                    d={`M ${LEFT_EYE.cx - 40} ${LEFT_EYE.cy + 30} Q ${LEFT_EYE.cx} ${LEFT_EYE.cy + 37} ${LEFT_EYE.cx + 40} ${LEFT_EYE.cy + 30}`}
                    fill="none"
                    stroke="#1b110c"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                </g>
              </g>

              {/* Layer 1: Right Eye socket */}
              <g clipPath={`url(#${rightClipId})`}>
                <rect
                  x={RIGHT_EYE.cx - 46}
                  y={RIGHT_EYE.cy - 38}
                  width="92"
                  height="78"
                  fill={`url(#${scleraGradId})`}
                />
                <g ref={rightIrisRef} transform={`translate(${REST_GAZE_X}, ${REST_GAZE_Y})`}>
                  <ellipse
                    cx={RIGHT_EYE.cx}
                    cy={RIGHT_EYE.cy + 1}
                    rx="23.5"
                    ry="25"
                    fill={`url(#${irisGradId})`}
                  />
                  <ellipse
                    cx={RIGHT_EYE.cx}
                    cy={RIGHT_EYE.cy + 0.5}
                    rx="11.5"
                    ry="13"
                    fill="#140905"
                  />
                  <ellipse
                    cx={RIGHT_EYE.cx - 8}
                    cy={RIGHT_EYE.cy - 9}
                    rx="6.2"
                    ry="5.2"
                    fill="#ffffff"
                    opacity="0.96"
                  />
                  <circle
                    cx={RIGHT_EYE.cx + 8.5}
                    cy={RIGHT_EYE.cy + 9}
                    r="2.8"
                    fill="#fff1cf"
                    opacity="0.88"
                  />
                </g>
                <g ref={rightLidRef} opacity="0">
                  <rect
                    x={RIGHT_EYE.cx - 48}
                    y={RIGHT_EYE.cy - 35}
                    width="96"
                    height="70"
                    fill="#c89264"
                  />
                  <path
                    d={`M ${RIGHT_EYE.cx - 40} ${RIGHT_EYE.cy + 30} Q ${RIGHT_EYE.cx} ${RIGHT_EYE.cy + 37} ${RIGHT_EYE.cx + 40} ${RIGHT_EYE.cy + 30}`}
                    fill="none"
                    stroke="#1b110c"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                </g>
              </g>

              {/* Layer 2: Authentic Ghibli head & black glasses cutout ON TOP of moving eyes */}
              <image
                href="/rig/head-entry-cutout.webp"
                x="0"
                y="0"
                width="660"
                height="705"
              />
            </g>
          </svg>
        </div>
      </div>
    </div>
  )
}
