import { useEffect, useRef } from 'react'
import {
  RIG_ORIGINS,
  computeTargetPose,
  dampRigPose,
  type PoseState,
  type RigPose,
} from '../rig/kinematics'

export interface CharacterCanvasProps {
  poseRef: React.MutableRefObject<PoseState>
  phaseProgressRef: React.MutableRefObject<number>
  dustBurstRef: React.MutableRefObject<number>
  airborneRef: React.MutableRefObject<boolean>
  reducedMotion: boolean
}

const PART_URLS = {
  torso: '/rig/torso.webp',
  pelvis: '/rig/pelvis.webp',
  headSmile: '/rig/head-smile.webp',
  headHappy: '/rig/head-happy.webp',
  waveUpperL: '/rig/wave-upper-l.webp',
  waveForearmL: '/rig/wave-forearm-l.webp',
  armUpperL: '/rig/arm-upper-l.webp',
  armUpperR: '/rig/arm-upper-r.webp',
  armLowerL: '/rig/arm-lower-l.webp',
  armLowerR: '/rig/arm-lower-r.webp',
  thighL: '/rig/thigh-l.webp',
  thighR: '/rig/thigh-r.webp',
  shinL: '/rig/shin-l.webp',
  shinR: '/rig/shin-r.webp',
  shoeL: '/rig/shoe-l.webp',
  shoeR: '/rig/shoe-r.webp',
} as const

type PartKey = keyof typeof PART_URLS

export function CharacterCanvas({
  poseRef,
  phaseProgressRef,
  dustBurstRef,
  airborneRef,
  reducedMotion,
}: CharacterCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const pointerLookRef = useRef<number>(0)

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const norm = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1
      pointerLookRef.current = norm
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    return () => window.removeEventListener('pointermove', onPointerMove)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const images = new Map<PartKey, HTMLImageElement>()
    let loadedCount = 0
    const totalParts = Object.keys(PART_URLS).length

    for (const [key, url] of Object.entries(PART_URLS) as [PartKey, string][]) {
      const img = new Image()
      img.src = url
      img.onload = () => {
        loadedCount += 1
      }
      images.set(key, img)
    }

    let currentPose: RigPose = computeTargetPose('wave', 0, 0, 0)
    let lastTime = performance.now()
    let nextBlinkAt = lastTime + 2400
    let rafId = 0

    const drawPart = (
      key: PartKey,
      ax: number,
      ay: number,
      w: number,
      h: number,
    ) => {
      const img = images.get(key)
      if (!img || !img.complete || img.naturalWidth === 0) return
      ctx.drawImage(img, -ax, -ay, w, h)
    }

    const drawBlinkLids = (blinkAmount: number, happy: boolean) => {
      if (blinkAmount <= 0.05 || happy) return
      const eyeY = -98
      const leftEyeX = -32
      const rightEyeX = 32
      const lidH = 26 * blinkAmount

      ctx.save()
      ctx.fillStyle = '#cd8c5b'
      ctx.strokeStyle = '#1d1714'
      ctx.lineWidth = 3.2
      ctx.lineCap = 'round'

      for (const ex of [leftEyeX, rightEyeX]) {
        ctx.beginPath()
        ctx.ellipse(
          ex,
          eyeY - 12 + lidH * 0.5,
          22,
          Math.max(2, lidH * 0.55),
          0,
          0,
          Math.PI * 2,
        )
        ctx.fill()
        if (blinkAmount > 0.65) {
          ctx.beginPath()
          ctx.moveTo(ex - 18, eyeY)
          ctx.quadraticCurveTo(ex, eyeY + 5, ex + 18, eyeY)
          ctx.stroke()
        }
      }
      ctx.restore()
    }

    const renderFrame = (now: number) => {
      const dt = Math.max(0.001, (now - lastTime) / 1000)
      lastTime = now

      const rect = canvas.getBoundingClientRect()
      const cssW = Math.max(120, Math.round(rect.width))
      const cssH = Math.max(180, Math.round(rect.height))
      // Allow up to 4x DPR so browser zoom never blurs the canvas
      const dpr = Math.min(window.devicePixelRatio || 1, 4)

      const targetW = Math.round(cssW * dpr)
      const targetH = Math.round(cssH * dpr)
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW
        canvas.height = targetH
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      ctx.clearRect(0, 0, cssW, cssH)

      if (loadedCount < totalParts) {
        rafId = requestAnimationFrame(renderFrame)
        return
      }

      const activeState = reducedMotion ? 'wave' : poseRef.current
      const target = computeTargetPose(
        activeState,
        reducedMotion ? 0 : now * 0.001,
        phaseProgressRef.current,
        reducedMotion ? 0 : pointerLookRef.current,
      )

      const springSpeed =
        activeState === 'jump' || activeState === 'climb' ? 20 : 14
      currentPose = reducedMotion
        ? target
        : dampRigPose(currentPose, target, dt, springSpeed)

      let blinkAmount = 0
      if (!reducedMotion) {
        if (now > nextBlinkAt) {
          const blinkElapsed = now - nextBlinkAt
          const blinkDur = 150
          if (blinkElapsed < blinkDur) {
            blinkAmount = Math.sin((blinkElapsed / blinkDur) * Math.PI)
          } else {
            nextBlinkAt = now + 2600 + Math.random() * 2400
          }
        }
      }

      // Generous headroom (~680px above hip, ~510px below hip) so hair and waving hand never clip
      const rigScale = Math.min(cssW / 660, cssH / 1200)
      const originX = cssW / 2
      const originY = cssH * 0.57
      const inkColor = getComputedStyle(canvas).color || '#f4f4f5'

      ctx.save()
      ctx.translate(originX, originY)
      ctx.scale(rigScale, rigScale)

      // Ground shadow ellipse
      ctx.save()
      ctx.fillStyle = inkColor
      ctx.globalAlpha = airborneRef.current ? 0.13 : 0.24
      ctx.beginPath()
      ctx.ellipse(
        currentPose.hipX * 0.4,
        462,
        airborneRef.current ? 105 : 162,
        18,
        0,
        0,
        Math.PI * 2,
      )
      ctx.fill()
      ctx.restore()

      // 2D Manga wind streaks while airborne
      if (airborneRef.current && !reducedMotion) {
        ctx.save()
        ctx.strokeStyle = inkColor
        ctx.globalAlpha = 0.26
        ctx.lineWidth = 4
        ctx.lineCap = 'round'
        for (const [sx, sy, len] of [
          [-210, -240, 85],
          [-240, -70, 110],
          [220, -180, 95],
          [205, 40, 75],
        ]) {
          ctx.beginPath()
          ctx.moveTo(sx, sy)
          ctx.lineTo(sx, sy + len)
          ctx.stroke()
        }
        ctx.restore()
      }

      // Landing dust puffs
      if (dustBurstRef.current > 0.02) {
        const dp = 1 - dustBurstRef.current
        ctx.save()
        ctx.strokeStyle = inkColor
        ctx.globalAlpha = dustBurstRef.current * 0.65
        ctx.lineWidth = 4.5
        ctx.lineCap = 'round'
        const spread = dp * 95
        ctx.beginPath()
        ctx.moveTo(-115 - spread, 452)
        ctx.quadraticCurveTo(-155 - spread, 412, -195 - spread, 448)
        ctx.moveTo(115 + spread, 452)
        ctx.quadraticCurveTo(155 + spread, 412, 195 + spread, 448)
        ctx.stroke()
        ctx.restore()
        dustBurstRef.current = Math.max(0, dustBurstRef.current - dt * 3.4)
      }

      // Root hip transform + squash & stretch
      ctx.translate(currentPose.hipX, currentPose.hipY)
      ctx.scale(currentPose.scaleX, currentPose.scaleY)
      ctx.rotate(currentPose.torsoRot)

      // 1. PELVIS / HIP BRIDGE (seals hips seamlessly behind thighs)
      const pelvisImg = images.get('pelvis')
      if (pelvisImg && pelvisImg.complete) {
        ctx.drawImage(
          pelvisImg,
          RIG_ORIGINS.pelvis.x,
          RIG_ORIGINS.pelvis.y,
          RIG_ORIGINS.pelvis.w,
          RIG_ORIGINS.pelvis.h,
        )
      }

      // 2. LEFT LEG
      ctx.save()
      ctx.translate(RIG_ORIGINS.lHip.x, RIG_ORIGINS.lHip.y)
      ctx.rotate(currentPose.lHip)
      drawPart(
        'thighL',
        RIG_ORIGINS.thighL.ax,
        RIG_ORIGINS.thighL.ay,
        RIG_ORIGINS.thighL.w,
        RIG_ORIGINS.thighL.h,
      )
      ctx.translate(0, RIG_ORIGINS.thighL.len)
      ctx.rotate(currentPose.lKnee)
      ctx.save()
      ctx.translate(0, RIG_ORIGINS.shinL.len)
      ctx.rotate(currentPose.lAnkle)
      drawPart(
        'shoeL',
        RIG_ORIGINS.shoeL.ax,
        RIG_ORIGINS.shoeL.ay,
        RIG_ORIGINS.shoeL.w,
        RIG_ORIGINS.shoeL.h,
      )
      ctx.restore()
      drawPart(
        'shinL',
        RIG_ORIGINS.shinL.ax,
        RIG_ORIGINS.shinL.ay,
        RIG_ORIGINS.shinL.w,
        RIG_ORIGINS.shinL.h,
      )
      ctx.restore()

      // 3. RIGHT LEG
      ctx.save()
      ctx.translate(RIG_ORIGINS.rHip.x, RIG_ORIGINS.rHip.y)
      ctx.rotate(currentPose.rHip)
      drawPart(
        'thighR',
        RIG_ORIGINS.thighR.ax,
        RIG_ORIGINS.thighR.ay,
        RIG_ORIGINS.thighR.w,
        RIG_ORIGINS.thighR.h,
      )
      ctx.translate(0, RIG_ORIGINS.thighR.len)
      ctx.rotate(currentPose.rKnee)
      ctx.save()
      ctx.translate(0, RIG_ORIGINS.shinR.len)
      ctx.rotate(currentPose.rAnkle)
      drawPart(
        'shoeR',
        RIG_ORIGINS.shoeR.ax,
        RIG_ORIGINS.shoeR.ay,
        RIG_ORIGINS.shoeR.w,
        RIG_ORIGINS.shoeR.h,
      )
      ctx.restore()
      drawPart(
        'shinR',
        RIG_ORIGINS.shinR.ax,
        RIG_ORIGINS.shinR.ay,
        RIG_ORIGINS.shinR.w,
        RIG_ORIGINS.shinR.h,
      )
      ctx.restore()

      // 4. VIEWER-RIGHT HANGING ARM
      ctx.save()
      ctx.translate(RIG_ORIGINS.rShoulder.x, RIG_ORIGINS.rShoulder.y)
      ctx.rotate(currentPose.rShoulder)
      drawPart(
        'armUpperR',
        RIG_ORIGINS.armUpperR.ax,
        RIG_ORIGINS.armUpperR.ay,
        RIG_ORIGINS.armUpperR.w,
        RIG_ORIGINS.armUpperR.h,
      )
      ctx.translate(0, RIG_ORIGINS.armUpperR.len)
      ctx.rotate(currentPose.rElbow)
      drawPart(
        'armLowerR',
        RIG_ORIGINS.armLowerR.ax,
        RIG_ORIGINS.armLowerR.ay,
        RIG_ORIGINS.armLowerR.w,
        RIG_ORIGINS.armLowerR.h,
      )
      ctx.restore()

      // 5. TORSO
      const torsoImg = images.get('torso')
      if (torsoImg && torsoImg.complete) {
        ctx.drawImage(
          torsoImg,
          RIG_ORIGINS.torso.x,
          RIG_ORIGINS.torso.y,
          RIG_ORIGINS.torso.w,
          RIG_ORIGINS.torso.h,
        )
      }

      // 6. HEAD + BLINKING
      ctx.save()
      ctx.translate(RIG_ORIGINS.neck.x, RIG_ORIGINS.neck.y)
      ctx.rotate(currentPose.headRot)
      if (currentPose.happyFace) {
        drawPart(
          'headHappy',
          RIG_ORIGINS.headHappy.ax,
          RIG_ORIGINS.headHappy.ay,
          RIG_ORIGINS.headHappy.w,
          RIG_ORIGINS.headHappy.h,
        )
      } else {
        drawPart(
          'headSmile',
          RIG_ORIGINS.headSmile.ax,
          RIG_ORIGINS.headSmile.ay,
          RIG_ORIGINS.headSmile.w,
          RIG_ORIGINS.headSmile.h,
        )
      }
      drawBlinkLids(blinkAmount, currentPose.happyFace)
      ctx.restore()

      // 7. VIEWER-LEFT ARM (authentic Ghibli bent waving arm when inside box, matched arm when jumping)
      if (currentPose.useWaveArm) {
        ctx.save()
        ctx.translate(RIG_ORIGINS.waveShoulder.x, RIG_ORIGINS.waveShoulder.y)
        ctx.rotate(currentPose.lShoulder)
        drawPart(
          'waveUpperL',
          RIG_ORIGINS.waveUpperL.ax,
          RIG_ORIGINS.waveUpperL.ay,
          RIG_ORIGINS.waveUpperL.w,
          RIG_ORIGINS.waveUpperL.h,
        )
        ctx.translate(RIG_ORIGINS.waveUpperL.dx, RIG_ORIGINS.waveUpperL.dy)
        ctx.rotate(currentPose.lElbow)
        drawPart(
          'waveForearmL',
          RIG_ORIGINS.waveForearmL.ax,
          RIG_ORIGINS.waveForearmL.ay,
          RIG_ORIGINS.waveForearmL.w,
          RIG_ORIGINS.waveForearmL.h,
        )
        ctx.restore()
      } else {
        ctx.save()
        ctx.translate(RIG_ORIGINS.lShoulder.x, RIG_ORIGINS.lShoulder.y)
        ctx.rotate(currentPose.lShoulder)
        drawPart(
          'armUpperL',
          RIG_ORIGINS.armUpperL.ax,
          RIG_ORIGINS.armUpperL.ay,
          RIG_ORIGINS.armUpperL.w,
          RIG_ORIGINS.armUpperL.h,
        )
        ctx.translate(0, RIG_ORIGINS.armUpperL.len)
        ctx.rotate(currentPose.lElbow)
        drawPart(
          'armLowerL',
          RIG_ORIGINS.armLowerL.ax,
          RIG_ORIGINS.armLowerL.ay,
          RIG_ORIGINS.armLowerL.w,
          RIG_ORIGINS.armLowerL.h,
        )
        ctx.restore()
      }

      ctx.restore()

      if (!reducedMotion) {
        rafId = requestAnimationFrame(renderFrame)
      }
    }

    rafId = requestAnimationFrame(renderFrame)
    return () => cancelAnimationFrame(rafId)
  }, [airborneRef, dustBurstRef, phaseProgressRef, poseRef, reducedMotion])

  return (
    <canvas
      ref={canvasRef}
      className="character-canvas"
      aria-label="Interactive 2D Studio Ghibli animation of Soham"
    />
  )
}
