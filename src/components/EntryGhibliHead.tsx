import { useId } from 'react'

export const ENTRY_LEFT_EYE = { cx: 248, cy: 389, rx: 41, ryTop: 31, ryBot: 29 }
export const ENTRY_RIGHT_EYE = { cx: 452, cy: 389, rx: 41, ryTop: 31, ryBot: 29 }

export type EyeSpec = typeof ENTRY_LEFT_EYE

export function eyeAperturePath(e: EyeSpec): string {
  const { cx, cy, rx, ryTop, ryBot } = e
  return [
    `M ${(cx - rx).toFixed(1)} ${(cy + 2).toFixed(1)}`,
    `C ${(cx - rx * 0.92).toFixed(1)} ${(cy - ryTop * 0.98).toFixed(1)} ${(cx - rx * 0.36).toFixed(1)} ${(cy - ryTop * 1.06).toFixed(1)} ${(cx + 2).toFixed(1)} ${(cy - ryTop * 1.04).toFixed(1)}`,
    `C ${(cx + rx * 0.56).toFixed(1)} ${(cy - ryTop * 1.02).toFixed(1)} ${(cx + rx * 0.96).toFixed(1)} ${(cy - ryTop * 0.66).toFixed(1)} ${(cx + rx).toFixed(1)} ${(cy + 3).toFixed(1)}`,
    `C ${(cx + rx * 0.9).toFixed(1)} ${(cy + ryBot * 0.98).toFixed(1)} ${(cx + rx * 0.42).toFixed(1)} ${(cy + ryBot * 1.04).toFixed(1)} ${cx.toFixed(1)} ${(cy + ryBot * 1.03).toFixed(1)}`,
    `C ${(cx - rx * 0.5).toFixed(1)} ${(cy + ryBot * 1.02).toFixed(1)} ${(cx - rx * 0.94).toFixed(1)} ${(cy + ryBot * 0.88).toFixed(1)} ${(cx - rx).toFixed(1)} ${(cy + 2).toFixed(1)}`,
    'Z',
  ].join(' ')
}

/**
 * Generates anatomically natural Studio Ghibli upper-eyelid fill, lash line,
 * lower-eyelid rise, and soft lid crease for blink progress b in [0..1].
 */
export function computeBlinkPaths(e: EyeSpec, b: number) {
  const { cx, cy, rx, ryTop, ryBot } = e
  const t = Math.max(0, Math.min(1, b))

  // Upper lid sweeps down ~78% toward the meeting line; lower lid rises ~22%
  const meetY = cy + 12
  const openTopY = cy - ryTop * 1.06
  const openBotY = cy + ryBot * 1.04

  const upperEdgeMidY = openTopY + (meetY - openTopY) * t
  const upperEdgeSideY = cy + 2 + (meetY - 5 - (cy + 2)) * t

  // Control curve transitions from high arch (open) -> flat -> gentle downward smile/relaxed lid (closed)
  const archOffset = (1 - t) * (-ryTop * 0.96) + t * 11
  const ctrlY = upperEdgeMidY + archOffset * 0.25

  const topLidFill = [
    `M ${(cx - rx - 10).toFixed(1)} ${(cy - ryTop - 24).toFixed(1)}`,
    `H ${(cx + rx + 10).toFixed(1)}`,
    `V ${(upperEdgeSideY).toFixed(1)}`,
    `Q ${cx.toFixed(1)} ${(ctrlY + (t > 0.7 ? 10 * (t - 0.7) / 0.3 : 0)).toFixed(1)} ${(cx - rx - 10).toFixed(1)} ${(upperEdgeSideY).toFixed(1)}`,
    'Z',
  ].join(' ')

  const lashLine = [
    `M ${(cx - rx - 2).toFixed(1)} ${(upperEdgeSideY + (t > 0.5 ? 2 : 0)).toFixed(1)}`,
    `Q ${cx.toFixed(1)} ${(ctrlY + (t > 0.7 ? 10 * (t - 0.7) / 0.3 : 0)).toFixed(1)} ${(cx + rx + 2).toFixed(1)} ${(upperEdgeSideY + (t > 0.5 ? 2 : 0)).toFixed(1)}`,
  ].join(' ')

  const lowerMidY = openBotY - (openBotY - (meetY + 3)) * t
  const lowerLidFill = [
    `M ${(cx - rx - 10).toFixed(1)} ${(cy + ryBot + 22).toFixed(1)}`,
    `H ${(cx + rx + 10).toFixed(1)}`,
    `V ${(cy + 14).toFixed(1)}`,
    `Q ${cx.toFixed(1)} ${lowerMidY.toFixed(1)} ${(cx - rx - 10).toFixed(1)} ${(cy + 14).toFixed(1)}`,
    'Z',
  ].join(' ')

  return { topLidFill, lashLine, lowerLidFill }
}

interface EntryGhibliHeadProps {
  svgRef: React.RefObject<SVGSVGElement | null>
  headLayerRef: React.RefObject<SVGGElement | null>
  leftIrisRef: React.RefObject<SVGGElement | null>
  rightIrisRef: React.RefObject<SVGGElement | null>
  leftUpperLidRef: React.RefObject<SVGPathElement | null>
  leftLashRef: React.RefObject<SVGPathElement | null>
  leftLowerLidRef: React.RefObject<SVGPathElement | null>
  rightUpperLidRef: React.RefObject<SVGPathElement | null>
  rightLashRef: React.RefObject<SVGPathElement | null>
  rightLowerLidRef: React.RefObject<SVGPathElement | null>
  leftCreaseRef: React.RefObject<SVGPathElement | null>
  rightCreaseRef: React.RefObject<SVGPathElement | null>
  restGazeX: number
  restGazeY: number
}

/**
 * Pure infinite-resolution vector Studio Ghibli head portrait.
 * Modeled directly from Soham's Ghibli character palette and proportions:
 * messy espresso hair, matte-black thick-rimmed glasses, warm cel-shaded skin,
 * multi-layer glossy amber eyes, and organic Bezier eyelids that never blur at any zoom.
 */
export function EntryGhibliHead({
  svgRef,
  headLayerRef,
  leftIrisRef,
  rightIrisRef,
  leftUpperLidRef,
  leftLashRef,
  leftLowerLidRef,
  rightUpperLidRef,
  rightLashRef,
  rightLowerLidRef,
  leftCreaseRef,
  rightCreaseRef,
  restGazeX,
  restGazeY,
}: EntryGhibliHeadProps) {
  const uid = useId().replace(/:/g, '')
  const leftClip = `gh-eye-l-${uid}`
  const rightClip = `gh-eye-r-${uid}`
  const lensClipL = `gh-lens-l-${uid}`
  const lensClipR = `gh-lens-r-${uid}`
  const skinGrad = `gh-skin-${uid}`
  const hairGrad = `gh-hair-${uid}`
  const irisGrad = `gh-iris-${uid}`
  const scleraGrad = `gh-sclera-${uid}`
  const haloGrad = `gh-halo-${uid}`
  const glassGrad = `gh-glass-${uid}`

  const initLeft = computeBlinkPaths(ENTRY_LEFT_EYE, 0)
  const initRight = computeBlinkPaths(ENTRY_RIGHT_EYE, 0)

  const renderEye = (
    eye: EyeSpec,
    clipId: string,
    irisRef: React.RefObject<SVGGElement | null>,
    upperLidRef: React.RefObject<SVGPathElement | null>,
    lashRef: React.RefObject<SVGPathElement | null>,
    lowerLidRef: React.RefObject<SVGPathElement | null>,
    creaseRef: React.RefObject<SVGPathElement | null>,
    init: ReturnType<typeof computeBlinkPaths>,
    isRight: boolean,
  ) => {
    const dir = isRight ? 1 : -1
    return (
      <g>
        <g clipPath={`url(#${clipId})`}>
          {/* Warm ivory sclera with subtle upper lid shadow */}
          <path d={eyeAperturePath(eye)} fill={`url(#${scleraGrad})`} />

          {/* Soft inner corner tear-duct warmth */}
          <circle
            cx={eye.cx - dir * (eye.rx - 4)}
            cy={eye.cy + 4}
            r="9"
            fill="rgba(220, 148, 120, 0.22)"
          />

          {/* Mouse-tracking multi-layer amber-brown iris */}
          <g ref={irisRef} transform={`translate(${restGazeX}, ${restGazeY})`}>
            {/* Outer dark limbal ring */}
            <ellipse cx={eye.cx} cy={eye.cy + 1} rx="25" ry="26.5" fill="#1f0e08" />
            {/* Main radial amber-chestnut iris */}
            <ellipse cx={eye.cx} cy={eye.cy + 1} rx="22.8" ry="24.2" fill={`url(#${irisGrad})`} />
            {/* Soft lower golden honey crescent glow */}
            <path
              d={`M ${(eye.cx - 17).toFixed(1)} ${(eye.cy + 11).toFixed(1)} Q ${eye.cx.toFixed(1)} ${(eye.cy + 26).toFixed(1)} ${(eye.cx + 17).toFixed(1)} ${(eye.cy + 11).toFixed(1)} Q ${eye.cx.toFixed(1)} ${(eye.cy + 17).toFixed(1)} ${(eye.cx - 17).toFixed(1)} ${(eye.cy + 11).toFixed(1)} Z`}
              fill="#f0a957"
              opacity="0.48"
            />
            {/* Subtle upper iris shadow under lash */}
            <ellipse
              cx={eye.cx}
              cy={eye.cy - 13}
              rx="21"
              ry="12"
              fill="#231008"
              opacity="0.42"
            />
            {/* Deep expressive pupil */}
            <ellipse cx={eye.cx} cy={eye.cy + 0.5} rx="11.5" ry="12.5" fill="#140905" />
            {/* Main starlight catchlight (top-left tilted oval) */}
            <ellipse
              cx={eye.cx - 8.5}
              cy={eye.cy - 9.5}
              rx="6.6"
              ry="5.2"
              transform={`rotate(-18 ${eye.cx - 8.5} ${eye.cy - 9.5})`}
              fill="#ffffff"
              opacity="0.97"
            />
            {/* Secondary warm bounce glint */}
            <circle
              cx={eye.cx + 9}
              cy={eye.cy + 9.5}
              r="3.1"
              fill="#fff3d2"
              opacity="0.9"
            />
            {/* Tiny pinpoint sparkle */}
            <circle cx={eye.cx - 1} cy={eye.cy - 14.5} r="1.6" fill="#e6eeff" opacity="0.72" />
          </g>

          {/* Soft ambient upper-socket cast shadow */}
          <path
            d={`M ${(eye.cx - eye.rx - 2).toFixed(1)} ${(eye.cy - eye.ryTop - 2).toFixed(1)} H ${(eye.cx + eye.rx + 2).toFixed(1)} V ${(eye.cy - eye.ryTop + 13).toFixed(1)} Q ${eye.cx.toFixed(1)} ${(eye.cy - eye.ryTop + 4).toFixed(1)} ${(eye.cx - eye.rx - 2).toFixed(1)} ${(eye.cy - eye.ryTop + 13).toFixed(1)} Z`}
            fill="rgba(54, 26, 14, 0.24)"
          />

          {/* Natural animated lower eyelid (rises slightly during blink) */}
          <path ref={lowerLidRef} d={init.lowerLidFill} fill="#c88d5b" opacity="0" />
          {/* Natural animated upper eyelid (curves down smoothly during blink) */}
          <path ref={upperLidRef} d={init.topLidFill} fill="#cf9360" opacity="0" />
        </g>

        {/* Crisp permanent hand-drawn lower lid tick */}
        <path
          d={`M ${(eye.cx - eye.rx * 0.72).toFixed(1)} ${(eye.cy + eye.ryBot - 1.5).toFixed(1)} Q ${eye.cx.toFixed(1)} ${(eye.cy + eye.ryBot + 5.5).toFixed(1)} ${(eye.cx + eye.rx * 0.72).toFixed(1)} ${(eye.cy + eye.ryBot - 2.5).toFixed(1)}`}
          fill="none"
          stroke="#2a1a11"
          strokeWidth="2.8"
          strokeLinecap="round"
        />

        {/* Dynamic upper lash line (follows upper lid cleanly on blink) */}
        <path
          ref={lashRef}
          d={init.lashLine}
          fill="none"
          stroke="#19110c"
          strokeWidth="7.4"
          strokeLinecap="round"
        />

        {/* Outer eye crease fold (softly visible above lid) */}
        <path
          ref={creaseRef}
          d={`M ${(eye.cx - eye.rx * 0.76).toFixed(1)} ${(eye.cy - eye.ryTop - 9).toFixed(1)} Q ${eye.cx.toFixed(1)} ${(eye.cy - eye.ryTop - 16).toFixed(1)} ${(eye.cx + eye.rx * 0.74).toFixed(1)} ${(eye.cy - eye.ryTop - 8).toFixed(1)}`}
          fill="none"
          stroke="#6b3e22"
          strokeWidth="2.1"
          strokeLinecap="round"
          opacity="0.48"
        />
      </g>
    )
  }

  return (
    <svg
      ref={svgRef}
      className="entry-splash__face-svg"
      viewBox="64 26 572 446"
      preserveAspectRatio="xMidYMax meet"
      shapeRendering="geometricPrecision"
    >
      <defs>
        <clipPath id={leftClip}>
          <path d={eyeAperturePath(ENTRY_LEFT_EYE)} />
        </clipPath>
        <clipPath id={rightClip}>
          <path d={eyeAperturePath(ENTRY_RIGHT_EYE)} />
        </clipPath>

        {/* Glass inner clips for subtle diagonal lens reflections */}
        <clipPath id={lensClipL}>
          <rect x="172" y="334" width="150" height="114" rx="28" ry="28" />
        </clipPath>
        <clipPath id={lensClipR}>
          <rect x="378" y="334" width="150" height="114" rx="28" ry="28" />
        </clipPath>

        <linearGradient id={skinGrad} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#d1925c" />
          <stop offset="42%" stopColor="#d89a64" />
          <stop offset="100%" stopColor="#c98852" />
        </linearGradient>

        <linearGradient id={hairGrad} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#3e2f24" />
          <stop offset="52%" stopColor="#31241b" />
          <stop offset="100%" stopColor="#231a13" />
        </linearGradient>

        <radialGradient id={irisGrad} cx="50%" cy="62%" r="55%">
          <stop offset="0%" stopColor="#d9893d" />
          <stop offset="46%" stopColor="#8c4b22" />
          <stop offset="84%" stopColor="#3b1d0f" />
          <stop offset="100%" stopColor="#1b0c06" />
        </radialGradient>

        <linearGradient id={scleraGrad} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#d6beb0" />
          <stop offset="28%" stopColor="#faf2eb" />
          <stop offset="100%" stopColor="#fffaf6" />
        </linearGradient>

        <linearGradient id={glassGrad} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#363230" />
          <stop offset="35%" stopColor="#201d1c" />
          <stop offset="100%" stopColor="#141212" />
        </linearGradient>

        <radialGradient id={haloGrad} cx="50%" cy="62%" r="52%">
          <stop offset="0%" stopColor="rgba(186, 204, 255, 0.25)" />
          <stop offset="48%" stopColor="rgba(120, 144, 224, 0.09)" />
          <stop offset="100%" stopColor="rgba(12, 14, 26, 0)" />
        </radialGradient>
      </defs>

      {/* Soft celestial rim glow behind hair silhouette */}
      <ellipse cx="350" cy="296" rx="285" ry="222" fill={`url(#${haloGrad})`} />

      <g ref={headLayerRef}>
        {/* 1. Back Hair Silhouette (messy Studio Ghibli layers) */}
        <path
          d="M 140 342
             C 118 320, 110 282, 118 242
             C 100 240, 84 228, 78 214
             C 98 208, 112 198, 122 186
             C 116 154, 134 118, 168 96
             C 178 72, 204 56, 238 56
             C 262 38, 304 34, 344 40
             C 376 32, 416 40, 446 60
             C 482 62, 514 82, 534 112
             C 558 134, 574 172, 576 212
             C 596 226, 614 238, 622 252
             C 602 254, 586 254, 574 252
             C 580 286, 576 322, 560 352
             C 552 380, 540 412, 532 456
             H 168
             C 160 412, 148 380, 140 342 Z"
          fill={`url(#${hairGrad})`}
          stroke="#17100b"
          strokeWidth="5.4"
          strokeLinejoin="round"
        />

        {/* Subtle starlight rim gleam along crown edge */}
        <path
          d="M 188 106 C 232 60, 302 42, 376 48 C 440 54, 498 84, 534 128"
          fill="none"
          stroke="rgba(210, 222, 255, 0.24)"
          strokeWidth="4.5"
          strokeLinecap="round"
        />

        {/* 2. Ears (left & right) */}
        <g>
          {/* Left ear */}
          <path
            d="M 164 366 C 128 352, 114 390, 126 436 C 134 468, 156 486, 178 480"
            fill="#d0915b"
            stroke="#1b120d"
            strokeWidth="4.8"
            strokeLinecap="round"
          />
          <path
            d="M 156 392 C 136 394, 134 428, 150 452 C 156 460, 166 462, 170 458"
            fill="#ad7042"
            opacity="0.72"
            stroke="#2c1b10"
            strokeWidth="3.2"
            strokeLinecap="round"
          />

          {/* Right ear */}
          <path
            d="M 536 366 C 572 352, 586 390, 574 436 C 566 468, 544 486, 522 480"
            fill="#d0915b"
            stroke="#1b120d"
            strokeWidth="4.8"
            strokeLinecap="round"
          />
          <path
            d="M 544 392 C 564 394, 566 428, 550 452 C 544 460, 534 462, 530 458"
            fill="#ad7042"
            opacity="0.72"
            stroke="#2c1b10"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </g>

        {/* 3. Face Base (smooth warm Studio Ghibli contour extending past bottom frame) */}
        <path
          d="M 164 252
             C 164 176, 240 132, 350 132
             C 460 132, 536 176, 536 252
             L 536 424
             C 536 458, 526 488, 514 510
             H 186
             C 174 488, 164 458, 164 424 Z"
          fill={`url(#${skinGrad})`}
          stroke="#1b120d"
          strokeWidth="5"
          strokeLinejoin="round"
        />

        {/* Subtle cheek shadow planes under glasses */}
        <ellipse cx="238" cy="462" rx="68" ry="18" fill="rgba(104, 54, 24, 0.14)" />
        <ellipse cx="462" cy="462" rx="68" ry="18" fill="rgba(104, 54, 24, 0.14)" />

        {/* Soft bang shadow across forehead */}
        <path
          d="M 166 244 Q 214 278 242 252 Q 282 288 332 248 Q 378 286 418 246 Q 460 282 496 254 Q 518 272 534 258 V 202 H 166 Z"
          fill="rgba(88, 44, 18, 0.24)"
        />

        {/* 4. Eyebrows */}
        <path
          d="M 186 306 C 216 286, 268 286, 308 302 C 314 305, 314 316, 305 316 C 266 304, 224 304, 192 318 C 183 320, 179 311, 186 306 Z"
          fill="#2d2118"
          stroke="#18110c"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path
          d="M 514 306 C 484 286, 432 286, 392 302 C 386 305, 386 316, 395 316 C 434 304, 476 304, 508 318 C 517 320, 521 311, 514 306 Z"
          fill="#2d2118"
          stroke="#18110c"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />

        {/* 5. Nose Bridge & subtle shading */}
        <path
          d="M 352 384 C 350 406, 354 426, 360 444 C 362 451, 354 456, 344 454"
          fill="none"
          stroke="#462815"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M 332 452 C 330 456, 333 460, 338 459"
          fill="none"
          stroke="#5c351d"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M 352 386 C 352 410, 357 432, 362 448 L 350 452 C 344 434, 342 410, 342 386 Z"
          fill="rgba(116, 62, 28, 0.14)"
        />

        {/* 6. Organic Expressive Eyes (mouse-tracking + real Bezier blinking!) */}
        {renderEye(
          ENTRY_LEFT_EYE,
          leftClip,
          leftIrisRef,
          leftUpperLidRef,
          leftLashRef,
          leftLowerLidRef,
          leftCreaseRef,
          initLeft,
          false,
        )}
        {renderEye(
          ENTRY_RIGHT_EYE,
          rightClip,
          rightIrisRef,
          rightUpperLidRef,
          rightLashRef,
          rightLowerLidRef,
          rightCreaseRef,
          initRight,
          true,
        )}

        {/* 7. Front Messy Bangs & Crown Cel Highlights (open-top organic Ghibli strands — zero helmet line!) */}
        <g>
          {/* Soft crown cel-highlight band following natural hair volume */}
          <path
            d="M 196 154 C 242 96, 336 74, 434 94 C 482 104, 520 132, 540 172 C 498 144, 444 130, 384 132 C 304 134, 240 154, 196 154 Z"
            fill="#4e3b2e"
            opacity="0.56"
          />
          <path
            d="M 228 172 C 276 138, 344 126, 422 138 C 460 144, 492 158, 514 178 C 470 162, 418 156, 360 158 C 306 160, 260 168, 228 172 Z"
            fill="#5e4736"
            opacity="0.32"
          />

          {/* Main bangs silhouette — fills cleanly down over forehead with NO horizontal top seam line */}
          <path
            d="M 150 282
               L 150 198
               C 188 154, 262 128, 350 128
               C 438 128, 510 156, 550 202
               L 550 278
               C 542 290, 534 300, 528 308
               C 524 274, 516 244, 502 218
               C 502 250, 492 280, 474 302
               C 462 268, 442 238, 418 214
               C 406 248, 388 278, 364 298
               C 356 266, 342 234, 326 208
               C 308 242, 286 270, 260 288
               C 254 260, 246 234, 236 212
               C 220 246, 202 276, 182 298
               C 178 270, 174 244, 172 222
               C 164 246, 156 266, 150 282 Z"
            fill={`url(#${hairGrad})`}
            stroke="none"
          />

          {/* Crisp ink ONLY along the jagged lower bang tips (leaving top seamlessly merged into crown!) */}
          <path
            d="M 550 278
               C 542 290, 534 300, 528 308
               C 524 274, 516 244, 502 218
               C 502 250, 492 280, 474 302
               C 462 268, 442 238, 418 214
               C 406 248, 388 278, 364 298
               C 356 266, 342 234, 326 208
               C 308 242, 286 270, 260 288
               C 254 260, 246 234, 236 212
               C 220 246, 202 276, 182 298
               C 178 270, 174 244, 172 222
               C 164 246, 156 266, 150 282"
            fill="none"
            stroke="#17100b"
            strokeWidth="4.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Organic overlapping hair strand lines sweeping from crown down to tips */}
          <path
            d="M 332 66 C 316 112, 316 164, 326 208"
            fill="none"
            stroke="#18110c"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M 386 78 C 392 126, 404 174, 418 214"
            fill="none"
            stroke="#18110c"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M 272 82 C 254 126, 242 172, 236 212"
            fill="none"
            stroke="#18110c"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M 454 102 C 472 140, 490 178, 502 218"
            fill="none"
            stroke="#18110c"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M 206 122 C 188 158, 176 190, 172 222"
            fill="none"
            stroke="#18110c"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          {/* Tiny playful anime sheen strokes */}
          <path
            d="M 426 114 C 450 120, 474 134, 494 156"
            fill="none"
            stroke="#735a48"
            strokeWidth="3.2"
            strokeLinecap="round"
            opacity="0.52"
          />
          <path
            d="M 238 124 C 264 108, 294 100, 322 100"
            fill="none"
            stroke="#735a48"
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.48"
          />
        </g>

        {/* 8. Thick Matte-Black Rounded-Square Eyeglasses (ON TOP of face & eyes) */}
        <g>
          {/* Side temple arms going back toward ears */}
          <path
            d="M 164 358 L 130 348 L 130 364 L 164 374 Z"
            fill="#1f1c1b"
            stroke="#0e0c0b"
            strokeWidth="3.6"
            strokeLinejoin="round"
          />
          <path
            d="M 536 358 L 570 348 L 570 364 L 536 374 Z"
            fill="#1f1c1b"
            stroke="#0e0c0b"
            strokeWidth="3.6"
            strokeLinejoin="round"
          />

          {/* Subtle angled starlight glass reflection inside lenses */}
          <g clipPath={`url(#${lensClipL})`} pointerEvents="none">
            <path d="M 188 320 L 222 320 L 180 462 L 154 462 Z" fill="rgba(220,232,255,0.12)" />
            <path d="M 236 320 L 248 320 L 206 462 L 194 462 Z" fill="rgba(220,232,255,0.08)" />
          </g>
          <g clipPath={`url(#${lensClipR})`} pointerEvents="none">
            <path d="M 394 320 L 428 320 L 386 462 L 360 462 Z" fill="rgba(220,232,255,0.12)" />
            <path d="M 442 320 L 454 320 L 412 462 L 400 462 Z" fill="rgba(220,232,255,0.08)" />
          </g>

          {/* Left thick rim (hollowed via evenodd) */}
          <path
            fillRule="evenodd"
            d="M 162 356 C 162 330, 178 322, 246 322 C 314 322, 334 330, 334 358 C 334 398, 328 456, 250 458 C 172 460, 162 414, 162 356 Z
               M 179 360 C 179 342, 192 337, 246 337 C 300 337, 317 344, 317 362 C 317 396, 311 440, 248 442 C 186 444, 179 406, 179 360 Z"
            fill={`url(#${glassGrad})`}
            stroke="#0e0c0b"
            strokeWidth="3.8"
            strokeLinejoin="round"
          />

          {/* Right thick rim (hollowed via evenodd) */}
          <path
            fillRule="evenodd"
            d="M 538 356 C 538 330, 522 322, 454 322 C 386 322, 366 330, 366 358 C 366 398, 372 456, 450 458 C 528 460, 538 414, 538 356 Z
               M 521 360 C 521 342, 508 337, 454 337 C 400 337, 383 344, 383 362 C 383 396, 389 440, 452 442 C 514 444, 521 406, 521 360 Z"
            fill={`url(#${glassGrad})`}
            stroke="#0e0c0b"
            strokeWidth="3.8"
            strokeLinejoin="round"
          />

          {/* Sculpted matte-black nose bridge */}
          <path
            d="M 326 352 Q 350 342 374 352 L 372 374 Q 350 364 328 374 Z"
            fill={`url(#${glassGrad})`}
            stroke="#0e0c0b"
            strokeWidth="3.6"
            strokeLinejoin="round"
          />

          {/* Crisp specular bevel highlights on top edge of matte-black frames */}
          <path
            d="M 188 330 C 216 326, 266 326, 298 330"
            fill="none"
            stroke="rgba(220, 232, 255, 0.34)"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M 402 330 C 434 326, 484 326, 512 330"
            fill="none"
            stroke="rgba(220, 232, 255, 0.34)"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M 336 352 Q 350 347 364 352"
            fill="none"
            stroke="rgba(220, 232, 255, 0.28)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </g>
      </g>
    </svg>
  )
}
