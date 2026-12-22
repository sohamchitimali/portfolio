export interface SkyStar {
  x: number
  y: number
  radius: number
  baseAlpha: number
  twinkleAmp: number
  twinkleSpeed: number
  twinklePhase: number
  color: string
  rgb: [number, number, number]
  sparkle: boolean
  rotSpeed: number
}

export interface ShootingStar {
  x: number
  y: number
  vx: number
  vy: number
  length: number
  life: number
  maxLife: number
  thickness: number
}

export interface TrailSpark {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
  color: string
  rot: number
  rotVel: number
  diamond: boolean
}

const SPECTRAL_STARS: Array<{ hex: string; rgb: [number, number, number]; weight: number }> = [
  { hex: '#d8e7ff', rgb: [216, 231, 255], weight: 0.26 },
  { hex: '#ffffff', rgb: [255, 255, 255], weight: 0.42 },
  { hex: '#fff5e0', rgb: [255, 245, 224], weight: 0.19 },
  { hex: '#ffe2b8', rgb: [255, 226, 184], weight: 0.09 },
  { hex: '#ffd1aa', rgb: [255, 209, 170], weight: 0.04 },
]

function pickSpectralStar() {
  let r = Math.random()
  for (const s of SPECTRAL_STARS) {
    if (r <= s.weight) return s
    r -= s.weight
  }
  return SPECTRAL_STARS[1]
}

/** Pre-render seamless deep zenith-to-horizon night sky (ZERO geometric stripes!). */
export function buildSkyBackdrop(width: number, height: number): HTMLCanvasElement {
  const off = document.createElement('canvas')
  off.width = Math.max(1, Math.floor(width))
  off.height = Math.max(1, Math.floor(height))
  const octx = off.getContext('2d')
  if (!octx) return off

  const skyGrad = octx.createLinearGradient(0, 0, 0, height)
  skyGrad.addColorStop(0, '#010206')
  skyGrad.addColorStop(0.45, '#040713')
  skyGrad.addColorStop(0.84, '#070d1e')
  skyGrad.addColorStop(1, '#0b1225')
  octx.fillStyle = skyGrad
  octx.fillRect(0, 0, width, height)

  // Soft wide cosmic dome depth glow (completely organic, no bands or lines)
  const zenithGlow = octx.createRadialGradient(
    width * 0.5,
    height * 0.28,
    20,
    width * 0.5,
    height * 0.28,
    Math.max(width, height) * 0.72,
  )
  zenithGlow.addColorStop(0, 'rgba(66, 88, 158, 0.11)')
  zenithGlow.addColorStop(0.5, 'rgba(34, 48, 96, 0.045)')
  zenithGlow.addColorStop(1, 'rgba(0, 0, 0, 0)')
  octx.fillStyle = zenithGlow
  octx.fillRect(0, 0, width, height)

  // Fine distant deep-field background micro-stars baked once
  const dustCount = Math.min(750, Math.floor((width * height) / 1700))
  for (let i = 0; i < dustCount; i++) {
    const x = Math.random() * width
    const y = Math.random() * height * 0.94
    const alpha = 0.08 + Math.random() * 0.22
    octx.fillStyle = `rgba(220, 232, 255, ${alpha.toFixed(2)})`
    octx.fillRect(x, y, 1, 1)
  }

  return off
}

/** Populate stationary realistic spectral stars + luminous 4-point twinkling sparkles. */
export function buildRealisticStars(width: number, height: number): SkyStar[] {
  const count = Math.min(400, Math.max(200, Math.floor((width * height) / 3400)))
  const stars: SkyStar[] = []

  for (let i = 0; i < count; i++) {
    const x = Math.random() * width
    const y = Math.pow(Math.random(), 1.08) * height * 0.95
    const spec = pickSpectralStar()
    const sparkle = Math.random() < 0.17 // signature shimmering 4-point stars

    if (sparkle) {
      stars.push({
        x,
        y,
        radius: 2.8 + Math.random() * 3.4,
        baseAlpha: 0.42 + Math.random() * 0.48,
        twinkleAmp: 0.48,
        twinkleSpeed: 1.0 + Math.random() * 2.1,
        twinklePhase: Math.random() * Math.PI * 2,
        color: spec.hex,
        rgb: spec.rgb,
        sparkle: true,
        rotSpeed: (Math.random() < 0.5 ? 1 : -1) * (0.08 + Math.random() * 0.18),
      })
    } else {
      stars.push({
        x,
        y,
        radius: 0.45 + Math.random() * 0.95,
        baseAlpha: 0.28 + Math.random() * 0.62,
        twinkleAmp: 0.24,
        twinkleSpeed: 0.8 + Math.random() * 2.2,
        twinklePhase: Math.random() * Math.PI * 2,
        color: spec.hex,
        rgb: spec.rgb,
        sparkle: false,
        rotSpeed: 0,
      })
    }
  }
  return stars
}

/** Draw a sleek needle-sharp 4-point realistic optical sparkle with soft radial core bloom. */
export function drawOpticalSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  alpha: number,
  rgb: [number, number, number],
  color: string,
  rot: number,
) {
  const [cr, cg, cb] = rgb
  // Soft atmospheric halo around bright star center
  const halo = ctx.createRadialGradient(x, y, 0, x, y, r * 1.45)
  halo.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${(alpha * 0.58).toFixed(3)})`)
  halo.addColorStop(0.35, `rgba(${cr}, ${cg}, ${cb}, ${(alpha * 0.18).toFixed(3)})`)
  halo.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`)
  ctx.fillStyle = halo
  ctx.beginPath()
  ctx.arc(x, y, r * 1.45, 0, Math.PI * 2)
  ctx.fill()

  // Delicate elongated 4-point diffraction star flare
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rot)
  ctx.globalAlpha = alpha
  ctx.fillStyle = color
  ctx.beginPath()
  const inner = r * 0.14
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

export function drawRealisticStar(
  ctx: CanvasRenderingContext2D,
  s: SkyStar,
  alpha: number,
  flareBoost: number,
  t: number,
) {
  if (s.sparkle || flareBoost > 0.32) {
    const r = (s.sparkle ? s.radius : 2.2) * (0.85 + alpha * 0.25) + flareBoost * 3.8
    drawOpticalSparkle(
      ctx,
      s.x,
      s.y,
      r,
      alpha,
      s.rgb,
      s.color,
      t * s.rotSpeed + s.twinklePhase * 0.25,
    )
    return
  }

  ctx.globalAlpha = alpha
  ctx.fillStyle = s.color
  ctx.beginPath()
  ctx.arc(s.x, s.y, s.radius + flareBoost * 0.7, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1
}

export function spawnShootingStar(width: number, height: number): ShootingStar {
  const fromLeft = Math.random() < 0.58
  const startX = fromLeft ? width * (0.08 + Math.random() * 0.52) : width * (0.42 + Math.random() * 0.5)
  const startY = height * (0.04 + Math.random() * 0.26)
  const angle = fromLeft ? 0.32 + Math.random() * 0.34 : Math.PI - (0.32 + Math.random() * 0.34)
  const speed = 780 + Math.random() * 440

  return {
    x: startX,
    y: startY,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    length: 135 + Math.random() * 145,
    life: 0,
    maxLife: 0.65 + Math.random() * 0.42,
    thickness: 1.3 + Math.random() * 0.65,
  }
}

export function drawShootingStar(ctx: CanvasRenderingContext2D, m: ShootingStar) {
  const progress = m.life / m.maxLife
  const env = Math.sin(Math.min(1, progress) * Math.PI)
  if (env <= 0.01) return

  const speed = Math.hypot(m.vx, m.vy) || 1
  const dirX = m.vx / speed
  const dirY = m.vy / speed
  const tailLen = m.length * (0.45 + 0.65 * Math.sin(progress * Math.PI * 0.85))
  const tailX = m.x - dirX * tailLen
  const tailY = m.y - dirY * tailLen

  const grad = ctx.createLinearGradient(tailX, tailY, m.x, m.y)
  grad.addColorStop(0, 'rgba(180, 215, 255, 0)')
  grad.addColorStop(0.55, `rgba(210, 232, 255, ${(env * 0.38).toFixed(3)})`)
  grad.addColorStop(0.9, `rgba(255, 255, 255, ${(env * 0.88).toFixed(3)})`)
  grad.addColorStop(1, `rgba(255, 255, 255, ${env.toFixed(3)})`)

  ctx.save()
  ctx.lineCap = 'round'
  ctx.strokeStyle = grad
  ctx.lineWidth = m.thickness
  ctx.beginPath()
  ctx.moveTo(tailX, tailY)
  ctx.lineTo(m.x, m.y)
  ctx.stroke()

  const headGlow = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.thickness * 3.8)
  headGlow.addColorStop(0, `rgba(255, 255, 255, ${(env * 0.96).toFixed(3)})`)
  headGlow.addColorStop(0.4, `rgba(212, 236, 255, ${(env * 0.45).toFixed(3)})`)
  headGlow.addColorStop(1, 'rgba(212, 236, 255, 0)')
  ctx.fillStyle = headGlow
  ctx.beginPath()
  ctx.arc(m.x, m.y, m.thickness * 3.8, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}
