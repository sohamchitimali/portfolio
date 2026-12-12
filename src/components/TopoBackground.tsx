import { useMemo } from 'react'

interface Segment {
  x1: number
  y1: number
  x2: number
  y2: number
}

function interp(v1: number, v2: number, threshold: number): number {
  const diff = v2 - v1
  if (Math.abs(diff) < 1e-6) return 0.5
  return Math.max(0, Math.min(1, (threshold - v1) / diff))
}

function stitchSegments(segments: Segment[]): { x: number; y: number }[][] {
  const key = (x: number, y: number) => `${x.toFixed(1)},${y.toFixed(1)}`
  const used = new Array<boolean>(segments.length).fill(false)
  const adjacency = new Map<string, number[]>()

  for (let i = 0; i < segments.length; i += 1) {
    const s = segments[i]
    const k1 = key(s.x1, s.y1)
    const k2 = key(s.x2, s.y2)
    adjacency.set(k1, [...(adjacency.get(k1) ?? []), i])
    adjacency.set(k2, [...(adjacency.get(k2) ?? []), i])
  }

  const findUnused = (list: number[] | undefined) => {
    if (!list) return -1
    for (const idx of list) {
      if (!used[idx]) return idx
    }
    return -1
  }

  const polylines: { x: number; y: number }[][] = []
  for (let i = 0; i < segments.length; i += 1) {
    if (used[i]) continue
    used[i] = true
    const first = segments[i]
    const chain = [
      { x: first.x1, y: first.y1 },
      { x: first.x2, y: first.y2 },
    ]

    while (true) {
      const tail = chain[chain.length - 1]
      const nextIdx = findUnused(adjacency.get(key(tail.x, tail.y)))
      if (nextIdx === -1) break
      used[nextIdx] = true
      const seg = segments[nextIdx]
      const match = key(seg.x1, seg.y1) === key(tail.x, tail.y)
      chain.push(match ? { x: seg.x2, y: seg.y2 } : { x: seg.x1, y: seg.y1 })
    }

    while (true) {
      const head = chain[0]
      const prevIdx = findUnused(adjacency.get(key(head.x, head.y)))
      if (prevIdx === -1) break
      used[prevIdx] = true
      const seg = segments[prevIdx]
      const match = key(seg.x1, seg.y1) === key(head.x, head.y)
      chain.unshift(match ? { x: seg.x2, y: seg.y2 } : { x: seg.x1, y: seg.y1 })
    }

    if (chain.length >= 3) polylines.push(chain)
  }

  return polylines
}

function toSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length < 2) return ''
  const parts = [`M${points[0].x} ${points[0].y}`]
  for (let i = 1; i < points.length - 1; i += 1) {
    const mx = ((points[i].x + points[i + 1].x) / 2).toFixed(1)
    const my = ((points[i].y + points[i + 1].y) / 2).toFixed(1)
    parts.push(`Q${points[i].x} ${points[i].y} ${mx} ${my}`)
  }
  const last = points[points.length - 1]
  parts.push(`L${last.x} ${last.y}`)
  return parts.join(' ')
}

function generateContours(width: number, height: number): { d: string; major: boolean; idx: number }[] {
  const cols = 60
  const rows = 36
  const cellW = width / cols
  const cellH = height / rows
  const field: number[][] = []

  let minV = Infinity
  let maxV = -Infinity

  for (let r = 0; r <= rows; r += 1) {
    const row: number[] = []
    const ny = r / rows
    for (let c = 0; c <= cols; c += 1) {
      const nx = c / cols
      const dx1 = nx - 0.72
      const dy1 = ny - 0.34
      const peak1 = Math.exp(-(dx1 * dx1 * 6.5 + dy1 * dy1 * 7.5))

      const dx2 = nx - 0.24
      const dy2 = ny - 0.72
      const peak2 = 0.85 * Math.exp(-(dx2 * dx2 * 7.5 + dy2 * dy2 * 8.5))

      const wave =
        0.22 * Math.sin(nx * 5.8 + 1.2) * Math.cos(ny * 4.9 - 0.6) +
        0.1 * Math.sin((nx * 1.9 + ny * 2.2) * 5.1)

      const val = peak1 + peak2 + wave
      if (val < minV) minV = val
      if (val > maxV) maxV = val
      row.push(val)
    }
    field.push(row)
  }

  const levels = 12
  const span = Math.max(1e-6, maxV - minV)
  const result: { d: string; major: boolean; idx: number }[] = []

  for (let l = 1; l <= levels; l += 1) {
    const threshold = minV + (span * l) / (levels + 1)
    const segments: Segment[] = []

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const tl = field[r][c]
        const tr = field[r][c + 1]
        const br = field[r + 1][c + 1]
        const bl = field[r + 1][c]

        const code =
          (tl >= threshold ? 8 : 0) |
          (tr >= threshold ? 4 : 0) |
          (br >= threshold ? 2 : 0) |
          (bl >= threshold ? 1 : 0)
        if (code === 0 || code === 15) continue

        const x = c * cellW
        const y = r * cellH
        const top = { x: x + interp(tl, tr, threshold) * cellW, y }
        const right = { x: x + cellW, y: y + interp(tr, br, threshold) * cellH }
        const bottom = { x: x + interp(bl, br, threshold) * cellW, y: y + cellH }
        const left = { x, y: y + interp(tl, bl, threshold) * cellH }

        const push = (a: { x: number; y: number }, b: { x: number; y: number }) => {
          segments.push({
            x1: Math.round(a.x * 10) / 10,
            y1: Math.round(a.y * 10) / 10,
            x2: Math.round(b.x * 10) / 10,
            y2: Math.round(b.y * 10) / 10,
          })
        }

        switch (code) {
          case 1:
          case 14:
            push(left, bottom)
            break
          case 2:
          case 13:
            push(bottom, right)
            break
          case 3:
          case 12:
            push(left, right)
            break
          case 4:
          case 11:
            push(top, right)
            break
          case 5:
            push(top, left)
            push(bottom, right)
            break
          case 6:
          case 9:
            push(top, bottom)
            break
          case 7:
          case 8:
            push(top, left)
            break
          case 10:
            push(top, right)
            push(left, bottom)
            break
        }
      }
    }

    const d = stitchSegments(segments)
      .map(toSmoothPath)
      .filter(Boolean)
      .join(' ')

    if (d) {
      result.push({ d, major: l % 3 === 0, idx: l })
    }
  }

  return result
}

export function TopoBackground() {
  const paths = useMemo(() => generateContours(1440, 900), [])

  return (
    <div className="topo-bg" aria-hidden="true">
      <svg
        className="topo-svg"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
      >
        {paths.map((item) => (
          <path
            key={item.idx}
            d={item.d}
            className={item.major ? 'topo-line topo-line--major' : 'topo-line'}
          />
        ))}
      </svg>
    </div>
  )
}
