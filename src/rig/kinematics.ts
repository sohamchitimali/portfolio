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
  rShoulder: number
  rElbow: number
  lHip: number
  lKnee: number
  lAnkle: number
  rHip: number
  rKnee: number
  rAnkle: number
  scaleX: number
  scaleY: number
  useWaveArm: boolean
  happyFace: boolean
}

export const RIG_ORIGINS = {
  // Coordinates in original 864x1152 space relative to hipCenter (432, 650)
  torso: { x: -127, y: -372, w: 260, h: 380 },
  pelvis: { x: -110, y: -14, w: 220, h: 105 },
  neck: { x: 0, y: -358 },
  headSmile: { ax: 110, ay: 210, w: 220, h: 235 },
  headHappy: { ax: 110, ay: 202, w: 220, h: 235 },

  // Authentic bent waving left arm
  waveShoulder: { x: -106, y: -295 },
  waveUpperL: { ax: 80, ay: 33, w: 116, h: 168, dx: -31, dy: 101 },
  waveForearmL: { ax: 75, ay: 246, w: 126, h: 270 },

  // Matched-width hanging arms for stand / climb / crouch / jump
  lShoulder: { x: -100, y: -292 },
  rShoulder: { x: 106, y: -292 },
  armUpperL: { ax: 37, ay: 30, w: 74, h: 194, len: 138 },
  armUpperR: { ax: 37, ay: 30, w: 74, h: 194, len: 138 },
  armLowerL: { ax: 37, ay: 28, w: 74, h: 285, len: 132 },
  armLowerR: { ax: 37, ay: 28, w: 74, h: 285, len: 132 },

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

export function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * t) - 1) / 2
}

/**
 * Analytical 2-bone Inverse Kinematics solver in rig coordinates (y-down, angles in radians
 * where 0 = straight down +Y, positive = clockwise).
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

  return {
    upperAngle: baseAngle + bendSign * angleA,
    lowerAngle: -bendSign * (Math.PI - interiorKnee),
  }
}

const DEG = Math.PI / 180

export function computeTargetPose(
  state: PoseState,
  timeSec: number,
  phaseProgress: number,
  lookBias: number,
): RigPose {
  // Subtle anime breathing with slight follow-through on head & shoulders
  const breath = Math.sin(timeSec * 2.1)
  const breathLag = Math.sin(timeSec * 2.1 - 0.45)
  const footFloorY = 355

  if (state === 'wave') {
    // Smooth eased wave on the authentic Ghibli waving arm (overlapping elbow follow-through)
    const waveRaw = (Math.sin(timeSec * 3.8) + 1) * 0.5
    const waveEased = easeInOutSine(waveRaw) * 2 - 1
    const elbowLagRaw = (Math.sin(timeSec * 3.8 - 0.55) + 1) * 0.5
    const elbowEased = easeInOutSine(elbowLagRaw) * 2 - 1

    return {
      hipX: 0,
      hipY: breath * 3.0,
      torsoRot: breath * 0.012,
      headRot: clamp(lookBias * 0.09 + breathLag * 0.022, -0.12, 0.12),
      lShoulder: waveEased * 4.5 * DEG,
      lElbow: elbowEased * 10.5 * DEG,
      rShoulder: -3 * DEG - breathLag * 1.8 * DEG,
      rElbow: -4 * DEG,
      lHip: 1.5 * DEG,
      lKnee: -1.5 * DEG,
      lAnkle: 0,
      rHip: -1.5 * DEG,
      rKnee: 1.5 * DEG,
      rAnkle: 0,
      scaleX: 1,
      scaleY: 1,
      useWaveArm: true,
      happyFace: false,
    }
  }

  if (state === 'climb') {
    const p = clamp(phaseProgress, 0, 1)
    const scramble = Math.sin(p * Math.PI * 2.0)
    const hipDrop = Math.sin(p * Math.PI) * -38
    const ikL = solveTwoBoneIK(
      -58,
      hipDrop + 8,
      -88,
      footFloorY - 105 * Math.sin(p * Math.PI),
      187,
      158,
      1,
    )
    const ikR = solveTwoBoneIK(
      58,
      hipDrop + 8,
      58,
      footFloorY - 58 * Math.cos(p * Math.PI * 0.5),
      187,
      158,
      1,
    )

    return {
      hipX: 8 * Math.sin(p * Math.PI),
      hipY: hipDrop,
      torsoRot: -14 * DEG,
      headRot: 10 * DEG,
      lShoulder: (58 + scramble * 18) * DEG,
      lElbow: (52 - scramble * 12) * DEG,
      rShoulder: (46 - scramble * 16) * DEG,
      rElbow: (48 + scramble * 12) * DEG,
      lHip: ikL.upperAngle,
      lKnee: ikL.lowerAngle,
      lAnkle: -ikL.upperAngle - ikL.lowerAngle + 12 * DEG,
      rHip: ikR.upperAngle,
      rKnee: ikR.lowerAngle,
      rAnkle: -ikR.upperAngle - ikR.lowerAngle + 8 * DEG,
      scaleX: 0.98,
      scaleY: 1.02,
      useWaveArm: false,
      happyFace: true,
    }
  }

  if (state === 'crouch' || state === 'land') {
    const depth = state === 'land' ? 76 : 98
    const hipY = depth
    const torsoRot = state === 'land' ? -10 * DEG : -14 * DEG

    const ikL = solveTwoBoneIK(-58, hipY + 8, -70, footFloorY, 187, 158, 1)
    const ikR = solveTwoBoneIK(58, hipY + 8, 70, footFloorY, 187, 158, 1)

    return {
      hipX: 0,
      hipY,
      torsoRot,
      headRot: -torsoRot * 0.72,
      lShoulder: (state === 'land' ? 36 : -32) * DEG,
      lElbow: 34 * DEG,
      rShoulder: (state === 'land' ? -38 : -36) * DEG,
      rElbow: 28 * DEG,
      lHip: ikL.upperAngle - torsoRot,
      lKnee: ikL.lowerAngle,
      lAnkle: -(ikL.upperAngle + ikL.lowerAngle),
      rHip: ikR.upperAngle - torsoRot,
      rKnee: ikR.lowerAngle,
      rAnkle: -(ikR.upperAngle + ikR.lowerAngle),
      scaleX: state === 'land' ? 1.07 : 1.04,
      scaleY: state === 'land' ? 0.92 : 0.95,
      useWaveArm: false,
      happyFace: false,
    }
  }

  if (state === 'jump') {
    const p = clamp(phaseProgress, 0, 1)
    const stretch = p < 0.22 ? 1.07 : p > 0.82 ? 1.03 : 1.0
    const tuck = Math.sin(p * Math.PI)
    const torsoRot = lerp(-7 * DEG, 9 * DEG, easeInOutSine(p))

    return {
      hipX: 0,
      hipY: -20 * tuck,
      torsoRot,
      headRot: -torsoRot * 0.5 + lookBias * 0.06,
      lShoulder: (108 - p * 28) * DEG,
      lElbow: 24 * DEG,
      rShoulder: (-98 + p * 22) * DEG,
      rElbow: -26 * DEG,
      lHip: (-52 * tuck + 10 * (1 - tuck)) * DEG,
      lKnee: (78 * tuck + 14) * DEG,
      lAnkle: 16 * DEG,
      rHip: (28 * tuck - 6) * DEG,
      rKnee: (24 * tuck + 10) * DEG,
      rAnkle: 20 * DEG,
      scaleX: 2 - stretch,
      scaleY: stretch,
      useWaveArm: false,
      happyFace: true,
    }
  }

  // 'stand' — calm perched stance with subtle anime breathing & follow-through
  return {
    hipX: 0,
    hipY: breath * 2.8,
    torsoRot: breath * 0.014,
    headRot: clamp(lookBias * 0.1 - 0.02 + breathLag * 0.02, -0.13, 0.12),
    lShoulder: (8 + breathLag * 2.5) * DEG,
    lElbow: (14 - breath * 2.5) * DEG,
    rShoulder: (-8 - breathLag * 2.5) * DEG,
    rElbow: (-14 + breath * 2.5) * DEG,
    lHip: 2 * DEG,
    lKnee: -1.5 * DEG,
    lAnkle: 0,
    rHip: -2 * DEG,
    rKnee: 1.5 * DEG,
    rAnkle: 0,
    scaleX: 1,
    scaleY: 1,
    useWaveArm: false,
    happyFace: false,
  }
}

export function dampRigPose(
  curr: RigPose,
  target: RigPose,
  dtSec: number,
  speed = 16,
): RigPose {
  const k = 1 - Math.exp(-speed * Math.min(dtSec, 0.05))
  return {
    hipX: lerp(curr.hipX, target.hipX, k),
    hipY: lerp(curr.hipY, target.hipY, k),
    torsoRot: lerp(curr.torsoRot, target.torsoRot, k),
    headRot: lerp(curr.headRot, target.headRot, k),
    lShoulder: lerp(curr.lShoulder, target.lShoulder, k),
    lElbow: lerp(curr.lElbow, target.lElbow, k),
    rShoulder: lerp(curr.rShoulder, target.rShoulder, k),
    rElbow: lerp(curr.rElbow, target.rElbow, k),
    lHip: lerp(curr.lHip, target.lHip, k),
    lKnee: lerp(curr.lKnee, target.lKnee, k),
    lAnkle: lerp(curr.lAnkle, target.lAnkle, k),
    rHip: lerp(curr.rHip, target.rHip, k),
    rKnee: lerp(curr.rKnee, target.rKnee, k),
    rAnkle: lerp(curr.rAnkle, target.rAnkle, k),
    scaleX: lerp(curr.scaleX, target.scaleX, k),
    scaleY: lerp(curr.scaleY, target.scaleY, k),
    useWaveArm: target.useWaveArm,
    happyFace: target.happyFace,
  }
}
