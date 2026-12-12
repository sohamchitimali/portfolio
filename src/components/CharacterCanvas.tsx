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

const DEG_PER_RAD = 180 / Math.PI
const deg = (rad: number) => ((rad * DEG_PER_RAD).toFixed(2))

/**
 * 60fps SVG skeletal puppet renderer using 3x-resolution Ghibli slices.
 * Because transforms run inside a native SVG viewBox, browser zoom and pinch-zoom
 * re-rasterize natively at full resolution without canvas pixelation.
 */
export function CharacterCanvas({
  poseRef,
  phaseProgressRef,
  dustBurstRef,
  airborneRef,
  reducedMotion,
}: CharacterCanvasProps) {
  const pointerLookRef = useRef<number>(0)

  const shadowRef = useRef<SVGEllipseElement | null>(null)
  const windRef = useRef<SVGGElement | null>(null)
  const dustRef = useRef<SVGGElement | null>(null)
  const dustLeftRef = useRef<SVGPathElement | null>(null)
  const dustRightRef = useRef<SVGPathElement | null>(null)

  const rootRef = useRef<SVGGElement | null>(null)
  const lHipRef = useRef<SVGGElement | null>(null)
  const lKneeRef = useRef<SVGGElement | null>(null)
  const lAnkleRef = useRef<SVGGElement | null>(null)
  const rHipRef = useRef<SVGGElement | null>(null)
  const rKneeRef = useRef<SVGGElement | null>(null)
  const rAnkleRef = useRef<SVGGElement | null>(null)

  const rShoulderRef = useRef<SVGGElement | null>(null)
  const rElbowRef = useRef<SVGGElement | null>(null)
  const neckRef = useRef<SVGGElement | null>(null)
  const headSmileRef = useRef<SVGImageElement | null>(null)
  const headHappyRef = useRef<SVGImageElement | null>(null)
  const blinkLeftRef = useRef<SVGGElement | null>(null)
  const blinkRightRef = useRef<SVGGElement | null>(null)

  const waveArmGroupRef = useRef<SVGGElement | null>(null)
  const waveShoulderRef = useRef<SVGGElement | null>(null)
  const waveElbowRef = useRef<SVGGElement | null>(null)

  const actionArmGroupRef = useRef<SVGGElement | null>(null)
  const lShoulderRef = useRef<SVGGElement | null>(null)
  const lElbowRef = useRef<SVGGElement | null>(null)

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      pointerLookRef.current = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    return () => window.removeEventListener('pointermove', onPointerMove)
  }, [])

  useEffect(() => {
    let currentPose: RigPose = computeTargetPose('wave', 0, 0, 0)
    let lastTime = performance.now()
    let nextBlinkAt = lastTime + 2400
    let rafId = 0

    const applyToDom = (p: RigPose, blink: number, dt: number) => {
      rootRef.current?.setAttribute(
        'transform',
        `translate(${p.hipX.toFixed(1)}, ${p.hipY.toFixed(1)}) scale(${p.scaleX.toFixed(3)}, ${p.scaleY.toFixed(3)}) rotate(${deg(p.torsoRot)})`,
      )

      if (shadowRef.current) {
        shadowRef.current.setAttribute('cx', (p.hipX * 0.4).toFixed(1))
        shadowRef.current.setAttribute('rx', airborneRef.current ? '105' : '162')
        shadowRef.current.setAttribute(
          'opacity',
          airborneRef.current ? '0.13' : '0.24',
        )
      }

      if (windRef.current) {
        windRef.current.setAttribute(
          'opacity',
          airborneRef.current && !reducedMotion ? '0.26' : '0',
        )
      }

      if (dustRef.current && dustLeftRef.current && dustRightRef.current) {
        const d = dustBurstRef.current
        if (d > 0.02) {
          const spread = (1 - d) * 95
          dustRef.current.setAttribute('opacity', (d * 0.65).toFixed(2))
          dustLeftRef.current.setAttribute(
            'd',
            `M${(-115 - spread).toFixed(0)} 452 Q${(-155 - spread).toFixed(0)} 412 ${(-195 - spread).toFixed(0)} 448`,
          )
          dustRightRef.current.setAttribute(
            'd',
            `M${(115 + spread).toFixed(0)} 452 Q${(155 + spread).toFixed(0)} 412 ${(195 + spread).toFixed(0)} 448`,
          )
          dustBurstRef.current = Math.max(0, d - dt * 3.4)
        } else {
          dustRef.current.setAttribute('opacity', '0')
        }
      }

      lHipRef.current?.setAttribute(
        'transform',
        `translate(${RIG_ORIGINS.lHip.x}, ${RIG_ORIGINS.lHip.y}) rotate(${deg(p.lHip)})`,
      )
      lKneeRef.current?.setAttribute(
        'transform',
        `translate(0, ${RIG_ORIGINS.thighL.len}) rotate(${deg(p.lKnee)})`,
      )
      lAnkleRef.current?.setAttribute(
        'transform',
        `translate(0, ${RIG_ORIGINS.shinL.len}) rotate(${deg(p.lAnkle)})`,
      )

      rHipRef.current?.setAttribute(
        'transform',
        `translate(${RIG_ORIGINS.rHip.x}, ${RIG_ORIGINS.rHip.y}) rotate(${deg(p.rHip)})`,
      )
      rKneeRef.current?.setAttribute(
        'transform',
        `translate(0, ${RIG_ORIGINS.thighR.len}) rotate(${deg(p.rKnee)})`,
      )
      rAnkleRef.current?.setAttribute(
        'transform',
        `translate(0, ${RIG_ORIGINS.shinR.len}) rotate(${deg(p.rAnkle)})`,
      )

      rShoulderRef.current?.setAttribute(
        'transform',
        `translate(${RIG_ORIGINS.rShoulder.x}, ${RIG_ORIGINS.rShoulder.y}) rotate(${deg(p.rShoulder)})`,
      )
      rElbowRef.current?.setAttribute(
        'transform',
        `translate(0, ${RIG_ORIGINS.armUpperR.len}) rotate(${deg(p.rElbow)})`,
      )

      neckRef.current?.setAttribute(
        'transform',
        `translate(${RIG_ORIGINS.neck.x}, ${RIG_ORIGINS.neck.y}) rotate(${deg(p.headRot)})`,
      )

      if (headSmileRef.current && headHappyRef.current) {
        const hb = clampVal(p.happyBlend, 0, 1)
        headSmileRef.current.setAttribute('opacity', (1 - hb).toFixed(3))
        headHappyRef.current.setAttribute('opacity', hb.toFixed(3))
      }

      if (blinkLeftRef.current && blinkRightRef.current) {
        if (blink > 0.04 && p.happyBlend < 0.4) {
          const dropY = blink * 21
          const op = Math.min(1, blink * 1.4).toFixed(2)
          blinkLeftRef.current.setAttribute('opacity', op)
          blinkRightRef.current.setAttribute('opacity', op)
          blinkLeftRef.current.setAttribute('transform', `translate(0, ${dropY.toFixed(1)})`)
          blinkRightRef.current.setAttribute('transform', `translate(0, ${dropY.toFixed(1)})`)
        } else {
          blinkLeftRef.current.setAttribute('opacity', '0')
          blinkRightRef.current.setAttribute('opacity', '0')
        }
      }

      // Smooth cross-faded left arm (waving arm <-> neutral/action arm)
      const wb = clampVal(p.waveArmBlend, 0, 1)
      if (waveArmGroupRef.current && actionArmGroupRef.current) {
        waveArmGroupRef.current.setAttribute('opacity', wb.toFixed(3))
        actionArmGroupRef.current.setAttribute('opacity', (1 - wb).toFixed(3))
      }

      waveShoulderRef.current?.setAttribute(
        'transform',
        `translate(${RIG_ORIGINS.waveShoulder.x}, ${RIG_ORIGINS.waveShoulder.y}) rotate(${deg(p.waveShoulder)})`,
      )
      waveElbowRef.current?.setAttribute(
        'transform',
        `translate(${RIG_ORIGINS.waveUpperL.dx}, ${RIG_ORIGINS.waveUpperL.dy}) rotate(${deg(p.waveElbow)})`,
      )

      lShoulderRef.current?.setAttribute(
        'transform',
        `translate(${RIG_ORIGINS.lShoulder.x}, ${RIG_ORIGINS.lShoulder.y}) rotate(${deg(p.lShoulder)})`,
      )
      lElbowRef.current?.setAttribute(
        'transform',
        `translate(0, ${RIG_ORIGINS.armUpperL.len}) rotate(${deg(p.lElbow)})`,
      )
    }

    const tick = (now: number) => {
      const dt = Math.max(0.001, (now - lastTime) / 1000)
      lastTime = now

      const activeState = reducedMotion ? 'wave' : poseRef.current
      const target = computeTargetPose(
        activeState,
        reducedMotion ? 0 : now * 0.001,
        phaseProgressRef.current,
        reducedMotion ? 0 : pointerLookRef.current,
      )

      const springSpeed =
        activeState === 'jump' || activeState === 'climb' ? 18 : 13
      currentPose = reducedMotion
        ? target
        : dampRigPose(currentPose, target, dt, springSpeed)

      let blinkAmount = 0
      if (!reducedMotion) {
        if (now > nextBlinkAt) {
          const elapsed = now - nextBlinkAt
          if (elapsed < 150) {
            blinkAmount = Math.sin((elapsed / 150) * Math.PI)
          } else {
            nextBlinkAt = now + 2600 + Math.random() * 2400
          }
        }
      }

      applyToDom(currentPose, blinkAmount, dt)

      if (!reducedMotion) {
        rafId = requestAnimationFrame(tick)
      }
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [airborneRef, dustBurstRef, phaseProgressRef, poseRef, reducedMotion])

  return (
    <svg
      viewBox="-320 -610 640 1120"
      preserveAspectRatio="xMidYMax meet"
      className="character-svg"
      role="img"
      aria-label="Interactive 2D Studio Ghibli animation of Soham"
    >
      <defs>
        <clipPath id="eye-clip-l">
          <ellipse cx="-27" cy="-82" rx="16.5" ry="11.5" />
        </clipPath>
        <clipPath id="eye-clip-r">
          <ellipse cx="33" cy="-82" rx="16.5" ry="11.5" />
        </clipPath>
      </defs>
      {/* Ground shadow */}
      <ellipse
        ref={shadowRef}
        cx="0"
        cy="462"
        rx="162"
        ry="18"
        fill="currentColor"
        opacity="0.24"
      />

      {/* 2D Manga wind streaks while airborne */}
      <g
        ref={windRef}
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        opacity="0"
      >
        <line x1="-210" y1="-240" x2="-210" y2="-155" />
        <line x1="-240" y1="-70" x2="-240" y2="40" />
        <line x1="220" y1="-180" x2="220" y2="-85" />
        <line x1="205" y1="40" x2="205" y2="115" />
      </g>

      {/* Landing dust clouds */}
      <g
        ref={dustRef}
        fill="none"
        stroke="currentColor"
        strokeWidth="4.5"
        strokeLinecap="round"
        opacity="0"
      >
        <path ref={dustLeftRef} d="M-115 452 Q-155 412 -195 448" />
        <path ref={dustRightRef} d="M115 452 Q155 412 195 448" />
      </g>

      {/* Root skeletal group */}
      <g ref={rootRef}>
        {/* 1. Pelvis bridge */}
        <image
          href="/rig/pelvis.webp"
          x={RIG_ORIGINS.pelvis.x}
          y={RIG_ORIGINS.pelvis.y}
          width={RIG_ORIGINS.pelvis.w}
          height={RIG_ORIGINS.pelvis.h}
        />

        {/* 2. Left leg */}
        <g ref={lHipRef}>
          <image
            href="/rig/thigh-l.webp"
            x={-RIG_ORIGINS.thighL.ax}
            y={-RIG_ORIGINS.thighL.ay}
            width={RIG_ORIGINS.thighL.w}
            height={RIG_ORIGINS.thighL.h}
          />
          <g ref={lKneeRef}>
            <g ref={lAnkleRef}>
              <image
                href="/rig/shoe-l.webp"
                x={-RIG_ORIGINS.shoeL.ax}
                y={-RIG_ORIGINS.shoeL.ay}
                width={RIG_ORIGINS.shoeL.w}
                height={RIG_ORIGINS.shoeL.h}
              />
            </g>
            <image
              href="/rig/shin-l.webp"
              x={-RIG_ORIGINS.shinL.ax}
              y={-RIG_ORIGINS.shinL.ay}
              width={RIG_ORIGINS.shinL.w}
              height={RIG_ORIGINS.shinL.h}
            />
          </g>
        </g>

        {/* 3. Right leg */}
        <g ref={rHipRef}>
          <image
            href="/rig/thigh-r.webp"
            x={-RIG_ORIGINS.thighR.ax}
            y={-RIG_ORIGINS.thighR.ay}
            width={RIG_ORIGINS.thighR.w}
            height={RIG_ORIGINS.thighR.h}
          />
          <g ref={rKneeRef}>
            <g ref={rAnkleRef}>
              <image
                href="/rig/shoe-r.webp"
                x={-RIG_ORIGINS.shoeR.ax}
                y={-RIG_ORIGINS.shoeR.ay}
                width={RIG_ORIGINS.shoeR.w}
                height={RIG_ORIGINS.shoeR.h}
              />
            </g>
            <image
              href="/rig/shin-r.webp"
              x={-RIG_ORIGINS.shinR.ax}
              y={-RIG_ORIGINS.shinR.ay}
              width={RIG_ORIGINS.shinR.w}
              height={RIG_ORIGINS.shinR.h}
            />
          </g>
        </g>

        {/* 4. Right hanging arm */}
        <g ref={rShoulderRef}>
          <image
            href="/rig/arm-upper-r.webp"
            x={-RIG_ORIGINS.armUpperR.ax}
            y={-RIG_ORIGINS.armUpperR.ay}
            width={RIG_ORIGINS.armUpperR.w}
            height={RIG_ORIGINS.armUpperR.h}
          />
          <g ref={rElbowRef}>
            <image
              href="/rig/arm-lower-r.webp"
              x={-RIG_ORIGINS.armLowerR.ax}
              y={-RIG_ORIGINS.armLowerR.ay}
              width={RIG_ORIGINS.armLowerR.w}
              height={RIG_ORIGINS.armLowerR.h}
            />
          </g>
        </g>

        {/* 5. Torso */}
        <image
          href="/rig/torso.webp"
          x={RIG_ORIGINS.torso.x}
          y={RIG_ORIGINS.torso.y}
          width={RIG_ORIGINS.torso.w}
          height={RIG_ORIGINS.torso.h}
        />

        {/* 6. Head & blinking eyelids */}
        <g ref={neckRef}>
          <image
            ref={headSmileRef}
            href="/rig/head-smile.webp"
            x={-RIG_ORIGINS.headSmile.ax}
            y={-RIG_ORIGINS.headSmile.ay}
            width={RIG_ORIGINS.headSmile.w}
            height={RIG_ORIGINS.headSmile.h}
          />
          <image
            ref={headHappyRef}
            href="/rig/head-happy.webp"
            x={-RIG_ORIGINS.headHappy.ax}
            y={-RIG_ORIGINS.headHappy.ay}
            width={RIG_ORIGINS.headHappy.w}
            height={RIG_ORIGINS.headHappy.h}
            opacity="0"
          />
          <g clipPath="url(#eye-clip-l)">
            <g ref={blinkLeftRef} opacity="0">
              <rect x="-46" y="-120" width="38" height="27" fill="#c79c72" />
              <path
                d="M-43 -94 Q-27 -89 -11 -94"
                fill="none"
                stroke="#1d1714"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            </g>
          </g>
          <g clipPath="url(#eye-clip-r)">
            <g ref={blinkRightRef} opacity="0">
              <rect x="14" y="-120" width="38" height="27" fill="#c79c72" />
              <path
                d="M17 -94 Q33 -89 49 -94"
                fill="none"
                stroke="#1d1714"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            </g>
          </g>
        </g>

        {/* 7a. Authentic waving left arm */}
        <g ref={waveArmGroupRef}>
          <g ref={waveShoulderRef}>
            <image
              href="/rig/wave-upper-l.webp"
              x={-RIG_ORIGINS.waveUpperL.ax}
              y={-RIG_ORIGINS.waveUpperL.ay}
              width={RIG_ORIGINS.waveUpperL.w}
              height={RIG_ORIGINS.waveUpperL.h}
            />
            <g ref={waveElbowRef}>
              <image
                href="/rig/wave-forearm-l.webp"
                x={-RIG_ORIGINS.waveForearmL.ax}
                y={-RIG_ORIGINS.waveForearmL.ay}
                width={RIG_ORIGINS.waveForearmL.w}
                height={RIG_ORIGINS.waveForearmL.h}
              />
            </g>
          </g>
        </g>

        {/* 7b. Action left arm (cross-faded smoothly during lower/raise transitions) */}
        <g ref={actionArmGroupRef} opacity="0">
          <g ref={lShoulderRef}>
            <image
              href="/rig/arm-upper-l.webp"
              x={-RIG_ORIGINS.armUpperL.ax}
              y={-RIG_ORIGINS.armUpperL.ay}
              width={RIG_ORIGINS.armUpperL.w}
              height={RIG_ORIGINS.armUpperL.h}
            />
            <g ref={lElbowRef}>
              <image
                href="/rig/arm-lower-l.webp"
                x={-RIG_ORIGINS.armLowerL.ax}
                y={-RIG_ORIGINS.armLowerL.ay}
                width={RIG_ORIGINS.armLowerL.w}
                height={RIG_ORIGINS.armLowerL.h}
              />
            </g>
          </g>
        </g>
      </g>
    </svg>
  )
}

function clampVal(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}
