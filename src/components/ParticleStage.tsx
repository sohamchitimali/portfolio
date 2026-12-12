import { useEffect, useRef, useState } from 'react'
import { Pause, Play, RotateCcw } from 'lucide-react'

type FormationMode = 'contour' | 'torii' | 'wave' | 'radar'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  tx: number
  ty: number
  size: number
  alpha: number
  phase: number
}

interface Ripple {
  x: number
  y: number
  radius: number
  maxRadius: number
  strength: number
}

const PARTICLE_COUNT = 820

const MODES: { id: FormationMode; label: string }[] = [
  { id: 'contour', label: 'CONTOUR' },
  { id: 'torii', label: 'TORII' },
  { id: 'wave', label: 'WAVE' },
  { id: 'radar', label: 'RADAR' },
]

function sampleFormation(
  mode: FormationMode,
  width: number,
  height: number,
  count: number,
): { x: number; y: number; alpha: number; size: number }[] {
  const cx = width / 2
  const cy = height / 2
  const scale = Math.min(width / 640, height / 300)
  const targets: { x: number; y: number; alpha: number; size: number }[] = []

  for (let i = 0; i < count; i += 1) {
    const t = i / count

    if (mode === 'contour') {
      // Layered 2D topographic ridge arcs + central elevation rings + horizon baseline
      if (i < count * 0.56) {
        const layer = i % 7
        const u = ((i / 7) / (count * 0.56 / 7)) * 2 - 1
        const px = cx + u * 250 * scale
        const ridge1 = Math.exp(-Math.pow(u * 1.8 - 0.35, 2) * 2.2) * (95 - layer * 10)
        const ridge2 = Math.exp(-Math.pow(u * 2.0 + 0.55, 2) * 2.6) * (66 - layer * 7)
        const py = cy + 68 * scale - (ridge1 + ridge2) * scale + layer * 12 * scale
        targets.push({
          x: px,
          y: py,
          alpha: 0.9 - layer * 0.08,
          size: layer === 0 ? 1.8 : 1.35,
        })
      } else if (i < count * 0.84) {
        // Concentric 2D contour rings around summit
        const ring = i % 4
        const angle = t * Math.PI * 2 * 19
        const rx = (52 + ring * 24) * scale
        const ry = (30 + ring * 14) * scale
        const wobble = Math.sin(angle * 3 + ring) * 5 * scale
        targets.push({
          x: cx + 28 * scale + Math.cos(angle) * (rx + wobble),
          y: cy - 18 * scale + Math.sin(angle) * (ry + wobble * 0.6),
          alpha: 0.72 - ring * 0.1,
          size: 1.3,
        })
      } else {
        // Crisp 2D coordinate axis & tick marks
        const alongX = i % 2 === 0
        const pos = ((i % 40) / 39) * 2 - 1
        targets.push({
          x: alongX ? cx + pos * 260 * scale : cx + 28 * scale,
          y: alongX ? cy + 78 * scale : cy + pos * 105 * scale,
          alpha: 0.42,
          size: 1.1,
        })
      }
    } else if (mode === 'torii') {
      // Minimalist 2D Japanese Torii silhouette + water reflection ripples
      const p = i / count
      if (p < 0.24) {
        // Top curved kasagi beam
        const u = (p / 0.24) * 2 - 1
        const curve = Math.pow(u, 2) * 14 * scale
        targets.push({
          x: cx + u * 135 * scale,
          y: cy - 78 * scale - curve + ((i % 3) - 1) * 3.5 * scale,
          alpha: 0.95,
          size: 1.7,
        })
      } else if (p < 0.38) {
        // Secondary nuki beam
        const u = ((p - 0.24) / 0.14) * 2 - 1
        targets.push({
          x: cx + u * 106 * scale,
          y: cy - 42 * scale + ((i % 2) - 0.5) * 3 * scale,
          alpha: 0.85,
          size: 1.5,
        })
      } else if (p < 0.68) {
        // Two pillars (hashira)
        const left = i % 2 === 0
        const v = ((p - 0.38) / 0.3) * 145 * scale
        targets.push({
          x: cx + (left ? -68 : 68) * scale + ((i % 3) - 1) * 2.5 * scale,
          y: cy - 72 * scale + v,
          alpha: 0.9,
          size: 1.6,
        })
      } else {
        // Reflection ripples + subtle topo halo
        const ring = i % 5
        const u = (((i % 60) / 59) * 2 - 1) * (150 - ring * 20) * scale
        targets.push({
          x: cx + u,
          y: cy + (82 + ring * 11) * scale + Math.sin(u * 0.08 + ring) * 2.5 * scale,
          alpha: 0.55 - ring * 0.07,
          size: 1.25,
        })
      }
    } else if (mode === 'wave') {
      // Multi-band 2D voice/signal waveform
      const band = i % 5
      const u = ((Math.floor(i / 5) / Math.ceil(count / 5)) * 2 - 1)
      const envelope = Math.exp(-u * u * 2.1)
      const freq = 6.5 + band * 2.4
      const amp = (62 - band * 8) * envelope * scale
      const py = cy + Math.sin(u * freq + band * 0.9) * amp
      targets.push({
        x: cx + u * 255 * scale,
        y: py,
        alpha: 0.92 - band * 0.12,
        size: band === 0 ? 1.75 : 1.35,
      })
    } else {
      // 2D Concentric radar rings + crosshairs + sweeping markers
      if (i < count * 0.72) {
        const ring = i % 5
        const angle = (i / (count * 0.72)) * Math.PI * 2 * 5
        const radius = (26 + ring * 24) * scale
        targets.push({
          x: cx + Math.cos(angle) * radius,
          y: cy + Math.sin(angle) * radius,
          alpha: 0.85 - ring * 0.11,
          size: 1.45,
        })
      } else {
        const radial = i % 4
        const angle = (radial * Math.PI) / 2 + Math.PI / 4
        const dist = (((i % 45) / 44) * 124) * scale
        targets.push({
          x: cx + Math.cos(angle) * dist,
          y: cy + Math.sin(angle) * dist,
          alpha: 0.6,
          size: 1.2,
        })
      }
    }
  }

  return targets
}

export function ParticleStage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [mode, setMode] = useState<FormationMode>('contour')
  const [introLocked, setIntroLocked] = useState(false)
  const [paused, setPaused] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })
  const [introSeed, setIntroSeed] = useState(0)

  const modeRef = useRef<FormationMode>(mode)
  const pausedRef = useRef<boolean>(paused)
  const particlesRef = useRef<Particle[]>([])
  const ripplesRef = useRef<Ripple[]>([])
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: -9999,
    y: -9999,
    active: false,
  })
  const sizeRef = useRef<{ width: number; height: number }>({
    width: 720,
    height: 290,
  })

  useEffect(() => {
    modeRef.current = mode
    const { width, height } = sizeRef.current
    const nextTargets = sampleFormation(mode, width, height, PARTICLE_COUNT)
    const particles = particlesRef.current
    for (let i = 0; i < particles.length; i += 1) {
      const target = nextTargets[i]
      if (!target) continue
      particles[i].tx = target.x
      particles[i].ty = target.y
      particles[i].alpha = target.alpha
      particles[i].size = target.size
    }
  }, [mode])

  useEffect(() => {
    pausedRef.current = paused
  }, [paused])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches

    let rafId = 0
    let startTime = performance.now()
    let settledAnnounced = false

    const setupSize = () => {
      const rect = canvas.getBoundingClientRect()
      const width = Math.max(300, Math.round(rect.width))
      const height = Math.max(220, Math.round(rect.height))
      const dpr = Math.min(window.devicePixelRatio || 1, 2)

      canvas.width = width * dpr
      canvas.height = height * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      sizeRef.current = { width, height }

      const targets = sampleFormation(modeRef.current, width, height, PARTICLE_COUNT)
      const cx = width / 2
      const cy = height / 2

      if (particlesRef.current.length === 0 || introSeed > 0) {
        particlesRef.current = targets.map((t, idx) => {
          const angle = (idx / PARTICLE_COUNT) * Math.PI * 10
          const burst = 40 + (idx % 9) * 26
          return {
            x: reducedMotion ? t.x : cx + Math.cos(angle) * burst,
            y: reducedMotion ? t.y : cy + Math.sin(angle) * burst * 0.55,
            vx: reducedMotion ? 0 : Math.cos(angle) * 2.4,
            vy: reducedMotion ? 0 : Math.sin(angle) * 1.4,
            tx: t.x,
            ty: t.y,
            size: t.size,
            alpha: t.alpha,
            phase: (idx * 0.17) % (Math.PI * 2),
          }
        })
      } else {
        for (let i = 0; i < particlesRef.current.length; i += 1) {
          particlesRef.current[i].tx = targets[i].x
          particlesRef.current[i].ty = targets[i].y
        }
      }
    }

    setupSize()
    setIntroLocked(reducedMotion)
    startTime = performance.now()

    const renderFrame = (now: number) => {
      const { width, height } = sizeRef.current
      const elapsed = now - startTime
      if (!settledAnnounced && elapsed > 1050) {
        settledAnnounced = true
        setIntroLocked(true)
      }

      const inkColor = getComputedStyle(canvas).color || '#f4f4f5'
      ctx.clearRect(0, 0, width, height)

      // Subtle 2D coordinate grid crosshair
      ctx.save()
      ctx.strokeStyle = inkColor
      ctx.globalAlpha = 0.08
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(width / 2, 16)
      ctx.lineTo(width / 2, height - 16)
      ctx.moveTo(20, height / 2)
      ctx.lineTo(width - 20, height / 2)
      ctx.stroke()
      ctx.restore()

      // Expanding click shockwaves
      const activeRipples = ripplesRef.current
      for (let r = activeRipples.length - 1; r >= 0; r -= 1) {
        const rip = activeRipples[r]
        rip.radius += 5.5
        const life = 1 - rip.radius / rip.maxRadius
        if (life <= 0) {
          activeRipples.splice(r, 1)
          continue
        }
        ctx.save()
        ctx.strokeStyle = inkColor
        ctx.globalAlpha = life * 0.35
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.arc(rip.x, rip.y, rip.radius, 0, Math.PI * 2)
        ctx.stroke()
        ctx.restore()
      }

      const particles = particlesRef.current
      const pointer = pointerRef.current
      const isPaused = pausedRef.current
      const timeSec = now * 0.0014

      ctx.fillStyle = inkColor
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i]
        if (!isPaused) {
          // Gentle ambient drift around target
          const floatX = Math.cos(timeSec + p.phase) * 1.4
          const floatY = Math.sin(timeSec * 1.15 + p.phase) * 1.4
          const spring = elapsed < 1200 ? 0.085 : 0.065

          p.vx += (p.tx + floatX - p.x) * spring
          p.vy += (p.ty + floatY - p.y) * spring

          // Pointer repulsion
          if (pointer.active) {
            const dx = p.x - pointer.x
            const dy = p.y - pointer.y
            const distSq = dx * dx + dy * dy
            const maxDist = 92
            if (distSq > 0.1 && distSq < maxDist * maxDist) {
              const dist = Math.sqrt(distSq)
              const force = (1 - dist / maxDist) * 3.8
              p.vx += (dx / dist) * force
              p.vy += (dy / dist) * force
            }
          }

          // Shockwave ring impulse
          for (let r = 0; r < activeRipples.length; r += 1) {
            const rip = activeRipples[r]
            const dx = p.x - rip.x
            const dy = p.y - rip.y
            const dist = Math.sqrt(dx * dx + dy * dy) || 1
            if (Math.abs(dist - rip.radius) < 22) {
              p.vx += (dx / dist) * rip.strength
              p.vy += (dy / dist) * rip.strength
            }
          }

          p.vx *= 0.84
          p.vy *= 0.84
          p.x += p.vx
          p.y += p.vy
        }

        ctx.globalAlpha = p.alpha
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
        ctx.fill()
      }

      if (!isPaused || activeRipples.length > 0) {
        rafId = requestAnimationFrame(renderFrame)
      }
    }

    rafId = requestAnimationFrame(renderFrame)

    const onResize = () => setupSize()
    window.addEventListener('resize', onResize)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', onResize)
    }
  }, [introSeed, paused])

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    pointerRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    }
  }

  const handlePointerLeave = () => {
    pointerRef.current.active = false
  }

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    ripplesRef.current.push({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      radius: 4,
      maxRadius: 210,
      strength: 3.1,
    })
  }

  const handleReplayIntro = () => {
    setIntroLocked(false)
    setPaused(false)
    setIntroSeed((s) => s + 1)
  }

  return (
    <div className="particle-stage">
      <div className="particle-stage__hud">
        <span className="mono-tag">
          {introLocked ? 'FORMATION // LOCKED' : 'INIT // CONVERGING'}
        </span>
        <span className="mono-tag">HOVER TO PART · CLICK TO PULSE</span>
      </div>

      <canvas
        ref={canvasRef}
        className="particle-canvas"
        aria-label="Interactive monochrome 2D particle formation"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onClick={handleCanvasClick}
      />

      <div className="particle-controls">
        <div className="mode-group" role="group" aria-label="Particle formations">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              className={mode === m.id ? 'pill-btn pill-btn--active' : 'pill-btn'}
              aria-pressed={mode === m.id}
              onClick={() => setMode(m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="stage-actions">
          <button
            type="button"
            className="pill-btn"
            onClick={handleReplayIntro}
            aria-label="Replay intro animation"
          >
            <RotateCcw size={13} aria-hidden="true" />
            <span>INTRO</span>
          </button>
          <button
            type="button"
            className="pill-btn"
            onClick={() => setPaused((prev) => !prev)}
            aria-label={paused ? 'Play particle animation' : 'Pause particle animation'}
          >
            {paused ? <Play size={13} aria-hidden="true" /> : <Pause size={13} aria-hidden="true" />}
            <span>{paused ? 'PLAY' : 'PAUSE'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
