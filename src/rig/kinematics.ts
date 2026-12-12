export type PoseState =
  | 'wave'
  | 'stand'
  | 'climb'
  | 'crouch'
  | 'jump'
  | 'land'

export interface RigPose {
  hipX: number
  hipY: number
  torsoRot: number
  headRot: number
  lShoulder: number
  lElbow: number
  lWrist: number
  rShoulder: number
  rElbow: number
  rWrist: number
  lHip: number
  lKnee: number
  lAnkle: number
  rHip: number
  rKnee: number
  rAnkle: number
  scaleX: number
  scaleY: number
  wavingHand: boolean
  happyFace: boolean
}

export const RIG_ORIGINS = {
  // Reference coordinates relative to hipCenter (432, 650) in 864x1152 space
  torso: { x: -127, y: -372, w: 260, h: 380 },
  neck: { x: 0, y: -358 },
  headSmile: { ax: 110, ay: 210, w: 220, h: 235 },
  headHappy: { ax: 110, ay: 202, w: 220, h: 235 },
  lShoulder: { x: -100, y: -292 },
  rShoulder: { x: 106, y: -292 },
  armUpperL: { ax: 52, ay: 30, w: 72, h: 195, len: 138 },
  armUpperR: { ax: 20, ay: 30, w: 72, h: 195, len: 138 },
  armLowerL: { ax: 42, ay: 28, w: 70, h: 285, len: 132 },
  armSleeveL: { ax: 42, ay: 28, w: 70, h: 168, len: 132 },
  armLowerR: { ax: 28, ay: 28, w: 70, h: 285, len: 132 },
  handWave: { ax: 58, ay: 124, w: 116, h: 146 },
  lHip: { x: -58, y: 8 },
  rHip: { x: 58, y: 8 },
  thighL: { ax: 54, ay: 16, w: 112, h: 226, len: 187 },
  thighR: { ax: 58, ay: 16, w: 112, h: 226, len: 187 },
  shinL: { ax: 54, ay: 25, w: 105, h: 190, len: 158 },
  shinR: { ax: 50, ay: 25, w: 105, h: 190, len: 158 },
  shoeL: { ax: 106, ay: 10, w: 155, h: 116 },
  shoeR: { ax: 53, ay: 10, w: 155, h: 116 },
} as const

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

export function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3)
}

/**
 * Analytical 2-bone Inverse Kinematics solver in rig coordinates (y-down, angles in radians
 * where 0 = pointing straight down +Y, positive = clockwise).
 */
export function solveTwoBoneIK(
  rootX: number,
  rootY: number,
  targetX: number,
  targetY: number,
  len1: number,
  len2: number,
  bendSign: 1 | -1,
): { upperAngle: number; lowerAngle: number } {
  const dx = targetX - rootX
  const dy = targetY - rootY
  const maxReach = (len1 + len2) * 0.992
  const minReach = Math.abs(len1 - len2) + 8
  const dist = clamp(Math.hypot(dx, dy), minReach, maxReach)

  // Angle of vector from +Y axis (0 = straight down, + = clockwise/left)
  const baseAngle = Math.atan2(-dx, dy)

  const cosA = clamp(
    (len1 * len1 + dist * dist - len2 * len2) / (2 * len1 * dist),
    -1,
    1,
  )
  const angleA = Math.acos(cosA)

  const cosB = clamp(
    (len1 * len1 + len2 * len2 - dist * dist) / (2 * len1 * len2),
    -1,
    1,
  )
  const interiorKnee = Math.acos(cosB)

  const upperAngle = baseAngle + bendSign * angleA
  const lowerAngle = -bendSign * (Math.PI - interiorKnee)

  return { upperAngle, lowerAngle }
}

const DEG = Math.PI / 180

export function computeTargetPose(
  state: PoseState,
  timeSec: number,
  phaseProgress: number,
  lookBias: number,
): RigPose {
  const breath = Math.sin(timeSec * 2.2)
  const footFloorY = 355 // resting ankle Y relative to standing hip

  if (state === 'wave') {
    const waveCycle = Math.sin(timeSec * 5.2)
    const waveFollow = Math.sin(timeSec * 5.2 - 0.65)
    return {
      hipX: 0,
      hipY: breath * 3.5,
      torsoRot: breath * 0.015,
      headRot: clamp(lookBias * 0.1 + breath * 0.025, -0.14, 0.14),
      // Viewer-left arm raised up waving hello
      lShoulder: 138 * DEG + waveCycle * 11 * DEG,
      lElbow: 36 * DEG + waveFollow * 18 * DEG,
      lWrist: waveFollow * 12 * DEG,
      // Viewer-right arm resting naturally
      rShoulder: -7 * DEG - breath * 2 * DEG,
      rElbow: -6 * DEG,
      rWrist: 0,
      lHip: 2 * DEG,
      lKnee: -2 * DEG,
      lAnkle: 0,
      rHip: -2 * DEG,
      rKnee: 2 * DEG,
      rAnkle: 0,
      scaleX: 1,
      scaleY: 1,
      wavingHand: true,
      happyFace: false,
    }
  }

  if (state === 'climb') {
    // Smooth vaulting motion over the hero box rim (0..1)
    const p = clamp(phaseProgress, 0, 1)
    const scramble = Math.sin(p * Math.PI * 2.5)
    const hipDrop = Math.sin(p * Math.PI) * -45
    const ikL = solveTwoBoneIK(-58, hipDrop + 8, -95, footFloorY - 120 * Math.sin(p * Math.PI), 187, 158, 1)
    const ikR = solveTwoBoneIK(58, hipDrop + 8, 55, footFloorY - 70 * Math.cos(p * Math.PI * 0.5), 187, 158, 1)

    return {
      hipX: 10 * Math.sin(p * Math.PI),
      hipY: hipDrop,
      torsoRot: -16 * DEG,
      headRot: 12 * DEG,
      lShoulder: (64 + scramble * 20) * DEG,
      lElbow: (62 - scramble * 14) * DEG,
      lWrist: 0,
      rShoulder: (52 - scramble * 18) * DEG,
      rElbow: (55 + scramble * 14) * DEG,
      rWrist: 0,
      lHip: ikL.upperAngle,
      lKnee: ikL.lowerAngle,
      lAnkle: -ikL.upperAngle - ikL.lowerAngle + 14 * DEG,
      rHip: ikR.upperAngle,
      rKnee: ikR.lowerAngle,
      rAnkle: -ikR.upperAngle - ikR.lowerAngle + 8 * DEG,
      scaleX: 0.98,
      scaleY: 1.02,
      wavingHand: false,
      happyFace: true,
    }
  }

  if (state === 'crouch' || state === 'land') {
    // True 2-bone IK squash with sneakers planted firmly on the ledge!
    const depth = state === 'land' ? 86 : 108
    const hipY = depth
    const torsoRot = state === 'land' ? -12 * DEG : -16 * DEG

    const ikL = solveTwoBoneIK(-58, hipY + 8, -72, footFloorY, 187, 158, 1)
    const ikR = solveTwoBoneIK(58, hipY + 8, 72, footFloorY, 187, 158, 1)

    return {
      hipX: 0,
      hipY,
      torsoRot,
      headRot: -torsoRot * 0.75,
      lShoulder: (state === 'land' ? 42 : -36) * DEG,
      lElbow: 38 * DEG,
      lWrist: 0,
      rShoulder: (state === 'land' ? -44 : -42) * DEG,
      rElbow: 32 * DEG,
      rWrist: 0,
      lHip: ikL.upperAngle - torsoRot,
      lKnee: ikL.lowerAngle,
      lAnkle: -(ikL.upperAngle + ikL.lowerAngle),
      rHip: ikR.upperAngle - torsoRot,
      rKnee: ikR.lowerAngle,
      rAnkle: -(ikR.upperAngle + ikR.lowerAngle),
      scaleX: state === 'land' ? 1.06 : 1.04,
      scaleY: state === 'land' ? 0.94 : 0.96,
      wavingHand: false,
      happyFace: false,
    }
  }

  if (state === 'jump') {
    // Dynamic airborne 2D jump pose transitioning from launch stretch -> mid-air tuck -> landing prep
    const p = clamp(phaseProgress, 0, 1)
    const launchStretch = p < 0.25 ? 1.06 : p > 0.8 ? 1.03 : 1.0
    const tuck = Math.sin(p * Math.PI)
    const torsoRot = lerp(-8 * DEG, 10 * DEG, p)

    return {
      hipX: 0,
      hipY: -22 * tuck,
      torsoRot,
      headRot: -torsoRot * 0.5 + lookBias * 0.08,
      lShoulder: (124 - p * 30) * DEG,
      lElbow: 26 * DEG,
      lWrist: 0,
      rShoulder: (-112 + p * 25) * DEG,
      rElbow: -28 * DEG,
      rWrist: 0,
      // Front knee tucks high, trailing leg extends cleanly
      lHip: (-56 * tuck + 12 * (1 - tuck)) * DEG,
      lKnee: (84 * tuck + 16) * DEG,
      lAnkle: 18 * DEG,
      rHip: (32 * tuck - 6) * DEG,
      rKnee: (26 * tuck + 10) * DEG,
      rAnkle: 24 * DEG,
      scaleX: 2 - launchStretch,
      scaleY: launchStretch,
      wavingHand: false,
      happyFace: true,
    }
  }

  // 'stand' — relaxed checkpoint stance looking gently toward the content
  const sway = Math.sin(timeSec * 1.9)
  return {
    hipX: 0,
    hipY: sway * 3,
    torsoRot: sway * 0.018,
    headRot: clamp(lookBias * 0.12 - 0.03 + sway * 0.02, -0.15, 0.14),
    lShoulder: (14 + sway * 3) * DEG,
    lElbow: (22 - sway * 3) * DEG,
    lWrist: 0,
    rShoulder: (-12 - sway * 3) * DEG,
    rElbow: (-20 + sway * 3) * DEG,
    rWrist: 0,
    lHip: 3 * DEG,
    lKnee: -2 * DEG,
    lAnkle: 0,
    rHip: -3 * DEG,
    rKnee: 2 * DEG,
    rAnkle: 0,
    scaleX: 1,
    scaleY: 1,
    wavingHand: false,
    happyFace: false,
  }
}

export function dampRigPose(
  curr: RigPose,
  target: RigPose,
  dtSec: number,
  speed = 14,
): RigPose {
  const k = 1 - Math.exp(-speed * Math.min(dtSec, 0.05))
  return {
    hipX: lerp(curr.hipX, target.hipX, k),
    hipY: lerp(curr.hipY, target.hipY, k),
    torsoRot: lerp(curr.torsoRot, target.torsoRot, k),
    headRot: lerp(curr.headRot, target.headRot, k),
    lShoulder: lerp(curr.lShoulder, target.lShoulder, k),
    lElbow: lerp(curr.lElbow, target.lElbow, k),
    lWrist: lerp(curr.lWrist, target.lWrist, k),
    rShoulder: lerp(curr.rShoulder, target.rShoulder, k),
    rElbow: lerp(curr.rElbow, target.rElbow, k),
    rWrist: lerp(curr.rWrist, target.rWrist, k),
    lHip: lerp(curr.lHip, target.lHip, k),
    lKnee: lerp(curr.lKnee, target.lKnee, k),
    lAnkle: lerp(curr.lAnkle, target.lAnkle, k),
    rHip: lerp(curr.rHip, target.rHip, k),
    rKnee: lerp(curr.rKnee, target.rKnee, k),
    rAnkle: lerp(curr.rAnkle, target.rAnkle, k),
    scaleX: lerp(curr.scaleX, target.scaleX, k),
    scaleY: lerp(curr.scaleY, target.scaleY, k),
    wavingHand: target.wavingHand,
    happyFace: target.happyFace,
  }
}
