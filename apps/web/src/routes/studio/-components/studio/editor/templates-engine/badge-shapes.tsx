import type { ReactNode } from 'react'
import type { BadgeShape } from './types'

function scallopPath(lobes = 16, r = 41, amp = 7) {
  const steps = lobes * 12
  const pts: string[] = []
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2 - Math.PI / 2
    const rr = r + amp * Math.cos(lobes * (t + Math.PI / 2))
    pts.push(`${(50 + rr * Math.cos(t)).toFixed(2)} ${(50 + rr * Math.sin(t)).toFixed(2)}`)
  }
  return `M ${pts.join(' L ')} Z`
}

function splashPath() {
  const cx = 70
  const cy = 55
  const radii = [54, 28, 48, 26, 52, 32, 44, 25, 53, 27, 50, 34, 46, 24, 51, 30]
  const n = radii.length
  const parts: string[] = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2
    const aMid = ((i + 0.5) / n) * Math.PI * 2 - Math.PI / 2
    const x = cx + radii[i] * Math.cos(a)
    const y = cy + radii[i] * Math.sin(a)
    const inner = 22
    const mx = cx + inner * Math.cos(aMid)
    const my = cy + inner * Math.sin(aMid)
    const j = (i + 1) % n
    const a2 = (j / n) * Math.PI * 2 - Math.PI / 2
    const x2 = cx + radii[j] * Math.cos(a2)
    const y2 = cy + radii[j] * Math.sin(a2)
    if (i === 0) parts.push(`M ${x.toFixed(2)} ${y.toFixed(2)}`)
    parts.push(`Q ${mx.toFixed(2)} ${my.toFixed(2)} ${x2.toFixed(2)} ${y2.toFixed(2)}`)
  }
  return `${parts.join(' ')} Z`
}

function couponPath() {
  const w = 220
  const h = 72
  const t = 5
  const teeth = 13
  const nx = 166
  const nr = 8
  let d = `M ${t} 0`
  for (let i = 0; i < teeth; i++) {
    const y1 = ((i + 0.5) / teeth) * h
    const y2 = ((i + 1) / teeth) * h
    d += ` L 0 ${y1.toFixed(2)} L ${t} ${y2.toFixed(2)}`
  }
  d += ` L ${nx - nr} ${h}`
  d += ` A ${nr} ${nr} 0 0 0 ${nx + nr} ${h}`
  d += ` L ${w - t} ${h}`
  for (let i = 0; i < teeth; i++) {
    const y1 = h - ((i + 0.5) / teeth) * h
    const y2 = h - ((i + 1) / teeth) * h
    d += ` L ${w} ${y1.toFixed(2)} L ${w - t} ${y2.toFixed(2)}`
  }
  d += ` L ${nx + nr} 0`
  d += ` A ${nr} ${nr} 0 0 1 ${nx - nr} 0`
  d += ' Z'
  return d
}

const PATH: Record<Exclude<BadgeShape, 'button'>, { viewBox: string; d: string; meet: boolean }> = {
  promo: { viewBox: '0 0 100 100', d: scallopPath(), meet: true },
  splash: { viewBox: '0 0 140 110', d: splashPath(), meet: true },
  coupon: { viewBox: '0 0 220 72', d: couponPath(), meet: false },
  chat: {
    viewBox: '0 0 128 58',
    d: 'M 22 6 H 96 A 20 20 0 0 1 96 46 H 84 C 94 50 110 58 122 52 C 108 54 96 48 82 46 H 22 A 20 20 0 0 1 22 6 Z',
    meet: false,
  },
}

const PAD: Record<BadgeShape, string> = {
  button: 'px-2 py-0.5',
  promo: 'aspect-square min-h-[3.5rem] min-w-[3.5rem] px-3 py-3 text-center',
  splash: 'min-h-[3.5rem] min-w-[4.5rem] px-4 py-3 text-center',
  coupon: 'px-3.5 py-1.5',
  chat: 'px-3.5 py-1 pb-3',
}

export function BadgeShapeFrame({
  shape,
  fill,
  color,
  children,
}: {
  shape: BadgeShape
  fill: string
  color: string
  children: ReactNode
}) {
  if (shape === 'button') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-md shadow-md ${PAD.button}`}
        style={{ backgroundColor: fill, color }}
      >
        {children}
      </span>
    )
  }
  const spec = PATH[shape]
  const round = shape === 'promo' || shape === 'splash'
  return (
    <span className={`relative inline-flex items-center justify-center ${PAD[shape]}`} style={{ color }}>
      <svg
        className="pointer-events-none absolute inset-0 size-full drop-shadow-md"
        viewBox={spec.viewBox}
        preserveAspectRatio={spec.meet ? 'xMidYMid meet' : 'none'}
        aria-hidden
      >
        <path d={spec.d} fill={fill} />
      </svg>
      <span
        className={
          round
            ? 'relative z-10 inline-flex max-w-[5.5rem] flex-col items-center justify-center gap-0.5 text-center leading-tight'
            : 'relative z-10 inline-flex max-w-full items-center gap-1'
        }
      >
        {children}
      </span>
    </span>
  )
}

export function BadgeShapeThumb({
  shape,
  fill = 'currentColor',
}: {
  shape: BadgeShape
  fill?: string
}) {
  if (shape === 'button') {
    return <span className="block h-3 w-5 rounded-sm" style={{ background: fill }} />
  }
  const spec = PATH[shape]
  return (
    <svg viewBox={spec.viewBox} className="h-3.5 w-5" aria-hidden>
      <path d={spec.d} fill={fill} />
    </svg>
  )
}
