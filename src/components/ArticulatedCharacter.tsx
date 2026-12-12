import { useId } from 'react'

export type CharacterPose = 'idle' | 'climb' | 'crouch' | 'jump' | 'land' | 'perched'

export interface JointAngles {
  torsoX: number
  torsoY: number
  torsoRot: number
  headRot: number
  lShoulder: number
  lElbow: number
  rShoulder: number
  rElbow: number
  lHip: number
  lKnee: number
  lAnkle: number
  rHip: number
  rKnee: number
  rAnkle: number
  scaleY: number
}

interface ArticulatedCharacterProps {
  pose: CharacterPose
  angles: JointAngles
  showDust?: boolean
}

const SKIN = '#cd8c5b'
const SKIN_SHADOW = '#b47445'
const HOODIE = '#ebe5dc'
const HOODIE_SHADE = '#d5cec4'
const PANTS = '#1c1d22'
const PANTS_SHADE = '#111216'
const SHOE = '#f4f4f5'
const OUTLINE = '#171514'

function JointPin({ cx, cy, r = 3.2 }: { cx: number; cy: number; r?: number }) {
  return (
    <g aria-hidden="true">
      <circle cx={cx} cy={cy} r={r} fill={OUTLINE} />
      <circle cx={cx} cy={cy} r={r * 0.48} fill="#ffffff" />
    </g>
  )
}

/**
 * 2D skeletal cutout puppet rig combining Soham's Ghibli head sprite with
 * hierarchical SVG limbs, visible articulation joint dots, and B&W topo hoodie.
 */
export function ArticulatedCharacter({
  pose,
  angles,
  showDust = false,
}: ArticulatedCharacterProps) {
  const uid = useId().replace(/:/g, '')
  const topoPatternId = `topo-hoodie-${uid}`

  const hipX = 90 + angles.torsoX
  const hipY = 148 + angles.torsoY

  return (
    <svg
      viewBox="0 0 180 250"
      className="rig-svg"
      role="img"
      aria-label={`2D articulated Ghibli avatar of Soham (${pose})`}
    >
      <defs>
        {/* Matching black-and-white topographic swirl pattern for the hoodie */}
        <pattern
          id={topoPatternId}
          width="36"
          height="36"
          patternUnits="userSpaceOnUse"
        >
          <rect width="36" height="36" fill={HOODIE} />
          <path
            d="M-4 8 Q6 1 16 8 T36 8 M-2 18 Q9 10 18 19 T38 18 M2 28 Q12 20 22 29 T40 28 M8 -2 Q14 14 6 24 M26 -2 Q32 14 24 26"
            fill="none"
            stroke="#222021"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        </pattern>
      </defs>

      {/* Landing dust puffs (2D manga lines) */}
      {showDust && (
        <g className="rig-dust" aria-hidden="true">
          <path
            d="M52 232 Q40 226 32 234 Q26 226 18 232"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M128 232 Q140 226 148 234 Q154 226 162 232"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>
      )}

      {/* Ground shadow ellipse */}
      <ellipse
        cx="90"
        cy="238"
        rx={pose === 'jump' ? 18 : 28}
        ry="5"
        fill="currentColor"
        opacity={pose === 'jump' ? 0.14 : 0.24}
      />

      {/* Hierarchical skeleton rooted at hip pivot */}
      <g
        transform={`translate(${hipX}, ${hipY}) scale(1, ${angles.scaleY}) rotate(${angles.torsoRot})`}
      >
        {/* BACK LEG (Left) */}
        <g transform={`translate(-11, 2) rotate(${angles.lHip})`}>
          {/* Thigh */}
          <rect
            x="-8"
            y="-4"
            width="16"
            height="42"
            rx="7"
            fill={PANTS_SHADE}
            stroke={OUTLINE}
            strokeWidth="2"
          />
          <JointPin cx={0} cy={0} />
          {/* Shin + Shoe */}
          <g transform={`translate(0, 36) rotate(${angles.lKnee})`}>
            <rect
              x="-7"
              y="-3"
              width="14"
              height="40"
              rx="6"
              fill={PANTS_SHADE}
              stroke={OUTLINE}
              strokeWidth="2"
            />
            <JointPin cx={0} cy={0} />
            <g transform={`translate(0, 35) rotate(${angles.lAnkle})`}>
              <path
                d="M-8 -2 L14 -2 Q18 2 17 8 L-9 8 Q-11 2 -8 -2 Z"
                fill={SHOE}
                stroke={OUTLINE}
                strokeWidth="2"
              />
              <line x1="-8" y1="6" x2="16" y2="6" stroke={OUTLINE} strokeWidth="2.4" />
              <JointPin cx={0} cy={0} r={2.6} />
            </g>
          </g>
        </g>

        {/* BACK ARM (Left) */}
        <g transform={`translate(-21, -56) rotate(${angles.lShoulder})`}>
          <rect
            x="-7"
            y="-4"
            width="14"
            height="34"
            rx="6"
            fill={`url(#${topoPatternId})`}
            stroke={OUTLINE}
            strokeWidth="2"
          />
          <JointPin cx={0} cy={0} />
          <g transform={`translate(0, 29) rotate(${angles.lElbow})`}>
            <rect
              x="-6.5"
              y="-3"
              width="13"
              height="31"
              rx="5.5"
              fill={`url(#${topoPatternId})`}
              stroke={OUTLINE}
              strokeWidth="2"
            />
            {/* Cuff */}
            <rect
              x="-6"
              y="22"
              width="12"
              height="6"
              rx="2"
              fill={HOODIE_SHADE}
              stroke={OUTLINE}
              strokeWidth="1.6"
            />
            {/* Hand */}
            <circle
              cx="0"
              cy="32"
              r="6.2"
              fill={SKIN_SHADOW}
              stroke={OUTLINE}
              strokeWidth="1.8"
            />
            <JointPin cx={0} cy={0} />
          </g>
        </g>

        {/* FRONT LEG (Right) */}
        <g transform={`translate(11, 2) rotate(${angles.rHip})`}>
          <rect
            x="-8.5"
            y="-4"
            width="17"
            height="42"
            rx="7"
            fill={PANTS}
            stroke={OUTLINE}
            strokeWidth="2"
          />
          <JointPin cx={0} cy={0} />
          <g transform={`translate(0, 36) rotate(${angles.rKnee})`}>
            <rect
              x="-7.5"
              y="-3"
              width="15"
              height="40"
              rx="6"
              fill={PANTS}
              stroke={OUTLINE}
              strokeWidth="2"
            />
            <JointPin cx={0} cy={0} />
            <g transform={`translate(0, 35) rotate(${angles.rAnkle})`}>
              <path
                d="M-8 -2 L15 -2 Q19 2 18 8 L-9 8 Q-11 2 -8 -2 Z"
                fill={SHOE}
                stroke={OUTLINE}
                strokeWidth="2"
              />
              <line x1="-8" y1="6" x2="17" y2="6" stroke={OUTLINE} strokeWidth="2.4" />
              <JointPin cx={0} cy={0} r={2.6} />
            </g>
          </g>
        </g>

        {/* TORSO / TOPOGRAPHIC HOODIE */}
        <g>
          {/* Hoodie torso */}
          <path
            d="M-24 -64 Q0 -70 24 -64 L27 -2 Q0 5 -27 -2 Z"
            fill={`url(#${topoPatternId})`}
            stroke={OUTLINE}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Kangaroo pocket */}
          <path
            d="M-16 -24 L16 -24 L20 -5 Q0 -1 -20 -5 Z"
            fill={`url(#${topoPatternId})`}
            stroke={OUTLINE}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Hood collar */}
          <path
            d="M-18 -64 Q0 -52 18 -64 Q12 -74 -12 -74 Z"
            fill={HOODIE_SHADE}
            stroke={OUTLINE}
            strokeWidth="2"
          />
          {/* Hoodie drawstrings */}
          <path
            d="M-8 -58 L-9 -34 M8 -58 L9 -34"
            stroke="#27272a"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </g>

        {/* NECK & 2D GHIBLI HEAD */}
        <g transform={`translate(0, -68) rotate(${angles.headRot})`}>
          <rect
            x="-7"
            y="-10"
            width="14"
            height="14"
            rx="4"
            fill={SKIN_SHADOW}
            stroke={OUTLINE}
            strokeWidth="1.8"
          />
          <JointPin cx={0} cy={0} r={2.6} />
          <image
            href="/soham-head.webp"
            x="-36"
            y="-77"
            width="72"
            height="77"
            preserveAspectRatio="xMidYMid meet"
          />
        </g>

        {/* FRONT ARM (Right — waves & gestures) */}
        <g transform={`translate(21, -56) rotate(${angles.rShoulder})`}>
          <rect
            x="-7"
            y="-4"
            width="14"
            height="34"
            rx="6"
            fill={`url(#${topoPatternId})`}
            stroke={OUTLINE}
            strokeWidth="2"
          />
          <JointPin cx={0} cy={0} />
          <g transform={`translate(0, 29) rotate(${angles.rElbow})`}>
            <rect
              x="-6.5"
              y="-3"
              width="13"
              height="31"
              rx="5.5"
              fill={`url(#${topoPatternId})`}
              stroke={OUTLINE}
              strokeWidth="2"
            />
            <rect
              x="-6"
              y="22"
              width="12"
              height="6"
              rx="2"
              fill={HOODIE_SHADE}
              stroke={OUTLINE}
              strokeWidth="1.6"
            />
            {/* Expressive waving / open hand */}
            <g transform="translate(0, 32)">
              <circle
                cx="0"
                cy="0"
                r="6.2"
                fill={SKIN}
                stroke={OUTLINE}
                strokeWidth="1.8"
              />
              {pose === 'idle' && (
                <path
                  d="M-4 -4 L-6 -10 M-1 -5 L-1 -12 M2 -5 L4 -11 M5 -3 L8 -8"
                  stroke={OUTLINE}
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              )}
            </g>
            <JointPin cx={0} cy={0} />
          </g>
        </g>
      </g>
    </svg>
  )
}
