import { useEffect, useRef, useState } from 'react'
import {
  ArrowsClockwise,
  ArrowsLeftRight,
  Check,
  Gear,
  Minus,
  PaintBucket,
  Plus,
  Scales,
  SlidersHorizontal,
  SquaresFour,
} from '@phosphor-icons/react'
import { AccordionSection } from '../common/AccordionSection'
import { LayoutOrganizer } from './LayoutOrganizer'
import { CanvasScaleControl } from './canvas-scale'
import { configKind } from './copy/CanvasItemFrame'
import { CopyStylePopover } from './copy/CopyStylePopover'
import { BadgeSettings, LogoSettings, ProductTypeSettings } from './copy/item-extra-settings'
import { LAYOUT_ITEM_BY_ID, type CopyItemId, type ProductItemData, type TemplateElementLayout } from './templates-engine'

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean
  const num = parseInt(full, 16)
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255]
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0')
      .toUpperCase()
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const d = max - min
  let h = 0
  const l = (max + min) / 2
  let s = 0

  if (d !== 0) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0)
        break
      case gn:
        h = (bn - rn) / d + 2
        break
      case bn:
        h = (rn - gn) / d + 4
        break
    }
    h /= 6
  }

  return [h * 360, s, l]
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hn = (h % 360) / 360
  if (s === 0) {
    const val = Math.round(l * 255)
    return [val, val, val]
  }

  const hue2rgb = (p: number, q: number, t: number) => {
    let tn = t
    if (tn < 0) tn += 1
    if (tn > 1) tn -= 1
    if (tn < 1 / 6) return p + (q - p) * 6 * tn
    if (tn < 1 / 2) return q
    if (tn < 2 / 3) return p + (q - p) * (2 / 3 - tn) * 6
    return p
  }

  const q = l < 0.5 ? l * (1 + s) : l + s - l * s
  const p = 2 * l - q
  const r = hue2rgb(p, q, hn + 1 / 3)
  const g = hue2rgb(p, q, hn)
  const b = hue2rgb(p, q, hn - 1 / 3)

  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)]
}

function lerpRgb(
  c1: [number, number, number],
  c2: [number, number, number],
  t: number
): [number, number, number] {
  return [
    Math.round(c1[0] + (c2[0] - c1[0]) * t),
    Math.round(c1[1] + (c2[1] - c1[1]) * t),
    Math.round(c1[2] + (c2[2] - c1[2]) * t),
  ]
}

function darkShadeOf(baseHex: string): [number, number, number] {
  const [r, g, b] = hexToRgb(baseHex)
  const [h, s] = rgbToHsl(r, g, b)
  const targetS = Math.min(1, s * 1.05 + 0.05)
  return hslToRgb(h, targetS, 0.1)
}

function toneAtPos(baseHex: string, t: number): string {
  const [br, bg, bb] = hexToRgb(baseHex)
  const [, s] = rgbToHsl(br, bg, bb)

  if (s < 0.05) {
    const minGray = 18
    const maxGray = 242
    const gVal = Math.round(minGray + (maxGray - minGray) * t)
    return rgbToHex(gVal, gVal, gVal)
  }

  const dark = darkShadeOf(baseHex)
  const baseRgb: [number, number, number] = [br, bg, bb]
  const white: [number, number, number] = [255, 255, 255]

  if (t <= 0.5) {
    const k = t / 0.5
    const rgb = lerpRgb(dark, baseRgb, k)
    return rgbToHex(rgb[0], rgb[1], rgb[2])
  }

  const k = ((t - 0.5) / 0.5) * 0.82
  const rgb = lerpRgb(baseRgb, white, k)
  return rgbToHex(rgb[0], rgb[1], rgb[2])
}

const GRADIENT_PRESETS = [
  'linear-gradient(135deg, #1e3c72 0%, #2a5298 100%)',
  'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)',
  'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)',
  'linear-gradient(135deg, #fad0c4 0%, #ffd1ff 100%)',
  'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
  'linear-gradient(135deg, #ff8177 0%, #b12a5b 100%)',
  'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
  'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
  'linear-gradient(135deg, #30cfd0 0%, #330867 100%)',
  'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
  'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
  'linear-gradient(135deg, #0ba360 0%, #3cba92 100%)',
  'linear-gradient(135deg, #0c3483 0%, #a2b6df 100%)',
]

interface GradientStop {
  id: string
  pos: number
  color: string
  opacity: number
}

function interpolateColor(pos: number, list: GradientStop[]) {
  const sortedList = [...list].sort((a, b) => a.pos - b.pos)
  if (sortedList.length === 0) return '#3A3A3C'
  if (pos <= sortedList[0].pos) return sortedList[0].color
  if (pos >= sortedList[sortedList.length - 1].pos) return sortedList[sortedList.length - 1].color
  let lower = sortedList[0]
  let upper = sortedList[sortedList.length - 1]
  for (let i = 0; i < sortedList.length - 1; i++) {
    if (pos >= sortedList[i].pos && pos <= sortedList[i + 1].pos) {
      lower = sortedList[i]
      upper = sortedList[i + 1]
      break
    }
  }
  const span = upper.pos - lower.pos || 1
  const t = (pos - lower.pos) / span
  const a = hexToRgb(lower.color)
  const b = hexToRgb(upper.color)
  const blended = lerpRgb(a, b, t)
  return rgbToHex(blended[0], blended[1], blended[2])
}

function resolveSlot(desired: number, existing: number[], min = 5, max = 95, minGap = 5): number {
  const clamped = Math.max(min, Math.min(max, desired))
  const isOccupied = (p: number) => existing.some((e) => Math.abs(e - p) < minGap)

  if (!isOccupied(clamped)) return clamped

  for (let offset = minGap; offset <= max - min; offset += minGap) {
    const left = clamped - offset
    if (left >= min && !isOccupied(left)) return left
    const right = clamped + offset
    if (right <= max && !isOccupied(right)) return right
  }

  return clamped
}

function CustomGradientEditor({
  onCssChange,
}: {
  onCssChange?: (css: string) => void
}) {
  const [type, setType] = useState<'linear' | 'radial'>('linear')
  const [angle, setAngle] = useState(90)
  const [stops, setStops] = useState<GradientStop[]>([
    { id: '1', pos: 0, color: '#3A3A3C', opacity: 100 },
    { id: '2', pos: 100, color: '#8E8E93', opacity: 100 },
  ])
  const [selectedId, setSelectedId] = useState<string>('1')

  const barRef = useRef<HTMLDivElement>(null)
  const draggingId = useRef<string | null>(null)
  const justDragged = useRef(false)
  const onCssChangeRef = useRef(onCssChange)
  onCssChangeRef.current = onCssChange

  const sorted = [...stops].sort((a, b) => a.pos - b.pos)

  const gradientCss =
    type === 'linear'
      ? `linear-gradient(${angle}deg, ${sorted
          .map((s) => {
            const alpha = s.opacity < 100 ? `, ${s.opacity / 100}` : ''
            const [r, g, b] = hexToRgb(s.color)
            const colorStr = alpha ? `rgba(${r}, ${g}, ${b}${alpha})` : s.color
            return `${colorStr} ${s.pos}%`
          })
          .join(', ')})`
      : `radial-gradient(circle at center, ${sorted
          .map((s) => {
            const alpha = s.opacity < 100 ? `, ${s.opacity / 100}` : ''
            const [r, g, b] = hexToRgb(s.color)
            const colorStr = alpha ? `rgba(${r}, ${g}, ${b}${alpha})` : s.color
            return `${colorStr} ${s.pos}%`
          })
          .join(', ')})`

  useEffect(() => {
    onCssChangeRef.current?.(gradientCss)
  }, [gradientCss])

  const updateStop = (id: string, patch: Partial<GradientStop>) => {
    setStops((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)))
  }

  const addStop = (posPercent?: number) => {
    const existing = stops.map((s) => s.pos)
    let newPos: number

    if (posPercent !== undefined) {
      newPos = resolveSlot(Math.round(posPercent / 10) * 10, existing)
    } else {
      const candidates = [10, 20, 30, 40, 50, 60, 70, 80, 90]
      const free = candidates.find((c) => !existing.includes(c))
      newPos = free !== undefined ? free : resolveSlot(50, existing)
    }

    const calculatedColor = interpolateColor(newPos, stops)
    const newId = String(Date.now())
    const newStop: GradientStop = {
      id: newId,
      pos: newPos,
      color: calculatedColor,
      opacity: 100,
    }
    setStops((prev) => [...prev, newStop])
    setSelectedId(newId)
  }

  const removeStop = (id: string) => {
    if (stops.length <= 2) return
    setStops((prev) => prev.filter((s) => s.id !== id))
    if (selectedId === id) {
      const remaining = stops.filter((s) => s.id !== id)
      setSelectedId(remaining[0]?.id || '')
    }
  }

  const reverseStops = () => {
    setStops((prev) => prev.map((s) => ({ ...s, pos: 100 - s.pos })))
  }

  const rotateAngle = () => {
    setAngle((prev) => (prev + 45) % 360)
  }

  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
      if (!draggingId.current || !barRef.current) return
      justDragged.current = true
      const rect = barRef.current.getBoundingClientRect()
      const raw = ((e.clientX - rect.left) / rect.width) * 100
      const snapped = Math.round(raw / 10) * 10
      const clamped = Math.max(5, Math.min(95, snapped))
      const others = stops
        .filter((s) => s.id !== draggingId.current)
        .map((s) => s.pos)
      const targetPos = resolveSlot(clamped, others)

      updateStop(draggingId.current, { pos: targetPos })
    }

    const handleUp = () => {
      if (draggingId.current) {
        draggingId.current = null
        document.body.style.userSelect = ''
        setTimeout(() => {
          justDragged.current = false
        }, 80)
      }
    }

    window.addEventListener('mousemove', handleMove)
    window.addEventListener('mouseup', handleUp)
    return () => {
      window.removeEventListener('mousemove', handleMove)
      window.removeEventListener('mouseup', handleUp)
    }
  }, [stops])

  const onBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (justDragged.current) return
    if ((e.target as HTMLElement).closest('[data-thumb]')) return
    if (!barRef.current) return
    const rect = barRef.current.getBoundingClientRect()
    const raw = ((e.clientX - rect.left) / rect.width) * 100
    addStop(raw)
  }

  return (
    <div className="space-y-3 pt-1">
      <div className="flex items-center justify-between">
        <select
          value={type}
          onChange={(e) => setType(e.target.value as 'linear' | 'radial')}
          className="h-7 rounded-md border border-border bg-white px-2 text-[11px] font-medium text-foreground outline-none focus:border-foreground"
        >
          <option value="linear">Linear</option>
          <option value="radial">Radial</option>
        </select>

        <div className="flex items-center gap-1">
          {type === 'linear' && (
            <button
              type="button"
              onClick={rotateAngle}
              aria-label={`Rotate angle (${angle}°)`}
              title={`Rotate angle (${angle}°)`}
              className="flex size-7 items-center justify-center rounded-md border border-border bg-white text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <ArrowsClockwise className="size-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={reverseStops}
            aria-label="Reverse gradient"
            title="Reverse gradient"
            className="flex size-7 items-center justify-center rounded-md border border-border bg-white text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ArrowsLeftRight className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => addStop()}
            aria-label="Add color stop"
            title="Add color stop"
            className="ml-1 flex size-7 items-center justify-center rounded-md border border-border bg-white text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Plus className="size-3.5" />
          </button>
        </div>
      </div>

      <div
        ref={barRef}
        onClick={onBarClick}
        className="relative mb-3 h-6 cursor-copy rounded-lg border border-border"
        style={{ background: gradientCss }}
      >
        <div
          className="pointer-events-none absolute inset-0 rounded-lg opacity-0"
          style={{
            backgroundImage:
              'linear-gradient(45deg, #e0e0e0 25%, transparent 25%), linear-gradient(-45deg, #e0e0e0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e0e0e0 75%), linear-gradient(-45deg, transparent 75%, #e0e0e0 75%)',
            backgroundSize: '10px 10px',
            backgroundPosition: '0 0, 0 5px, 5px -5px, -5px 0px',
          }}
        />
        {sorted.map((s) => {
          const selected = s.id === selectedId
          const clampedLeft = Math.max(5, Math.min(95, s.pos))
          return (
            <button
              key={s.id}
              data-thumb
              type="button"
              onMouseDown={(e) => {
                e.preventDefault()
                draggingId.current = s.id
                setSelectedId(s.id)
                document.body.style.userSelect = 'none'
              }}
              onClick={(e) => {
                e.stopPropagation()
                setSelectedId(s.id)
              }}
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 cursor-grab active:cursor-grabbing"
              style={{ left: `${clampedLeft}%` }}
              aria-label={`Stop ${s.pos}%`}
            >
              <div
                className={`size-[18px] rounded-full border-2 transition-all ${
                  selected
                    ? 'border-white shadow-[0_0_0_2px_rgba(0,0,0,0.35),0_1px_6px_rgba(0,0,0,0.45)] scale-110'
                    : 'border-white/80 shadow-[0_1px_6px_rgba(0,0,0,0.35)]'
                }`}
                style={{ background: s.color }}
              />
            </button>
          )
        })}
      </div>

      <div className="space-y-0 rounded-lg border border-border p-0">
        {sorted.map((s, i) => {
          const selected = s.id === selectedId
          const isLast = i === sorted.length - 1
          return (
            <div
              key={s.id}
              onClick={() => setSelectedId(s.id)}
              className={`flex items-center p-1 transition-colors ${
                isLast ? '' : 'pb-0'
              } ${selected ? 'bg-muted/30' : 'hover:bg-muted/20'}`}
            >
              <span
                className={`w-10 shrink-0 pl-1 text-center text-[11px] font-medium ${
                  selected ? 'text-foreground' : 'text-muted-foreground'
                }`}
              >
                {s.pos}%
              </span>

              <div className="flex h-6 items-stretch overflow-hidden rounded-md border border-border bg-white focus-within:border-foreground">
                <label className="relative w-7 shrink-0 cursor-pointer border-r border-border bg-muted-foreground/15">
                  <span className="absolute inset-0" style={{ background: s.color }} />
                  <input
                    type="color"
                    value={s.color}
                    onChange={(e) => updateStop(s.id, { color: e.target.value.toUpperCase() })}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  />
                </label>
                <input
                  type="text"
                  value={s.color.replace('#', '').toUpperCase()}
                  onChange={(e) => {
                    const v = e.target.value.replace(/[^0-9A-Fa-f]/g, '').slice(0, 6)
                    if (v.length === 6 || v.length === 3) updateStop(s.id, { color: `#${v}` })
                    else if (v.length === 0) updateStop(s.id, { color: '#000000' })
                  }}
                  className="w-[66px] border-0 bg-transparent px-1.5 text-[11px] font-medium uppercase tracking-wide outline-none placeholder:text-muted-foreground"
                  spellCheck={false}
                />
              </div>

              <div className="ml-1 flex h-6 items-stretch overflow-hidden rounded-md border border-border bg-white focus-within:border-foreground">
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={s.opacity}
                  onChange={(e) =>
                    updateStop(s.id, {
                      opacity: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                    })
                  }
                  className="w-10 border-0 bg-transparent px-1 text-center text-[11px] font-medium outline-none placeholder:text-muted-foreground [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                />
                <span className="flex items-center border-l border-border pr-1.5 pl-1 text-[9px] text-muted-foreground">
                  %
                </span>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  removeStop(s.id)
                }}
                disabled={stops.length <= 2}
                className="ml-auto rounded p-1 text-muted-foreground/60 transition-colors hover:bg-muted hover:text-foreground disabled:opacity-30"
              >
                <Minus className="size-3.5" weight="bold" />
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

const BG_TABS = [
  { id: 'solid', label: 'Solid' },
  { id: 'gradient', label: 'Gradient' },
  { id: 'image', label: 'Image' },
  { id: 'deco', label: 'Deco' },
] as const

type BgTab = (typeof BG_TABS)[number]['id']

function BackgroundTabs({
  onBackgroundChange,
}: {
  onBackgroundChange?: (style: React.CSSProperties) => void
}) {
  const [tab, setTab] = useState<BgTab>('solid')
  const [baseColor, setBaseColor] = useState('#000000')
  const [selectedTonePos, setSelectedTonePos] = useState<number | null>(null)
  const [activeSolid, setActiveSolid] = useState('#000000')
  const [inputHex, setInputHex] = useState('000000')
  const [imageUrl, setImageUrl] = useState<string | null>(null)

  const colorInputRef = useRef<HTMLInputElement>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)

  const apply = (style: React.CSSProperties) => onBackgroundChange?.(style)
  const applySolid = (hex: string) => apply({ background: hex })
  const applyGradient = (css: string) => apply({ background: css })
  const applyImage = (url: string) =>
    apply({
      backgroundImage: `url(${url})`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
    })

  const steps = [0.0, 0.25, 0.5, 0.75, 1.0]
  const currentStepTones = steps.map((t) => toneAtPos(baseColor, t))

  const handleBaseChange = (newBase: string) => {
    const upper = newBase.toUpperCase()
    setBaseColor(upper)
    setInputHex(upper.replace('#', ''))
    setSelectedTonePos(null)
    setActiveSolid(upper)
    applySolid(upper)
  }

  const handleToneStepSelect = (toneHex: string, stepIndex: number) => {
    setSelectedTonePos(stepIndex)
    setActiveSolid(toneHex)
    setInputHex(toneHex.replace('#', ''))
    applySolid(toneHex)
  }

  const handleHexInputChange = (raw: string) => {
    const clean = raw.replace(/[^0-9A-Fa-f]/g, '').slice(0, 6)
    setInputHex(clean)
    if (clean.length === 6 || clean.length === 3) {
      handleBaseChange(`#${clean}`)
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-0.5 rounded-full bg-[#f5f5f5] p-0.5">
        {BG_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTab(t.id)
              if (t.id === 'solid') applySolid(activeSolid)
              if (t.id === 'image' && imageUrl) applyImage(imageUrl)
            }}
            className={`flex-1 rounded-full px-1.5 py-1 text-[10px] font-medium transition-colors ${
              tab === t.id
                ? 'bg-white text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'solid' && (
        <div className="space-y-3">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleBaseChange('#000000')}
              aria-label="#000000"
              className="flex size-7 shrink-0 items-center justify-center rounded-[8px] transition-all hover:scale-[1.04]"
              style={{ background: '#000000' }}
            >
              {activeSolid.toUpperCase() === '#000000' && (
                <Check className="size-3 text-white" />
              )}
            </button>
            <button
              type="button"
              onClick={() => handleBaseChange('#FFFFFF')}
              aria-label="#FFFFFF"
              className="flex size-7 shrink-0 items-center justify-center rounded-[8px] transition-all hover:scale-[1.04] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.12)]"
              style={{ background: '#FFFFFF' }}
            >
              {activeSolid.toUpperCase() === '#FFFFFF' && (
                <Check className="size-3 text-black" />
              )}
            </button>

            <div
              role="slider"
              aria-label="Tone harmony"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={50}
              tabIndex={0}
              className="relative h-7 flex-1 cursor-pointer touch-none select-none rounded-[8px]"
            >
              <div className="flex h-full w-full gap-0 overflow-hidden rounded-[8px]">
                {currentStepTones.map((toneHex, idx) => {
                  const isSelected =
                    selectedTonePos === idx ||
                    (selectedTonePos === null &&
                      activeSolid.toUpperCase() === toneHex.toUpperCase() &&
                      baseColor !== '#000000' &&
                      baseColor !== '#FFFFFF')

                  const [tr, tg, tb] = hexToRgb(toneHex)
                  const isLight = tr * 0.299 + tg * 0.587 + tb * 0.114 > 150

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleToneStepSelect(toneHex, idx)}
                      aria-label={`Tone ${idx + 1}`}
                      className="flex flex-1 items-center justify-center transition-all hover:brightness-110"
                      style={{ background: toneHex }}
                    >
                      {isSelected && (
                        <Check
                          className={`size-3 ${isLight ? 'text-black' : 'text-white'}`}
                        />
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-muted-foreground">
                #
              </span>
              <input
                type="text"
                value={inputHex}
                onChange={(e) => handleHexInputChange(e.target.value)}
                placeholder="000000"
                maxLength={6}
                spellCheck={false}
                className="h-8 w-full rounded-lg border border-border bg-white pl-7 pr-3 text-[11px] font-medium uppercase tracking-widest outline-none placeholder:text-muted-foreground/50 focus:border-foreground focus:ring-1 focus:ring-foreground"
              />
            </div>

            <button
              type="button"
              onClick={() => colorInputRef.current?.click()}
              aria-label="Pick color"
              title="Pick color"
              className="relative isolate size-8 shrink-0 overflow-hidden rounded-[8px] bg-white p-1 transition-all hover:scale-[1.04]"
            >
              <span
                className="block size-full scale-[1.35] rounded-full blur-[6px] saturate-[1.8] brightness-[1.08]"
                style={{
                  background:
                    'conic-gradient(from 0deg, #FF1A1A, #FF8C1A, #FFD60A, #30D158, #0A84FF, #BF5AF2, #FF1A1A)',
                }}
              />
              <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <span className="relative size-[11px]">
                  <span className="absolute left-1/2 top-0 size-[5px] -translate-x-1/2 rounded-full bg-white" />
                  <span className="absolute bottom-0 left-0 size-[5px] rounded-full bg-white" />
                  <span className="absolute bottom-0 right-0 size-[5px] rounded-full bg-white" />
                </span>
              </span>
            </button>
            <input
              ref={colorInputRef}
              type="color"
              value={baseColor}
              onChange={(e) => handleBaseChange(e.target.value)}
              className="sr-only pointer-events-none absolute h-0 w-0 opacity-0"
              tabIndex={-1}
              aria-hidden="true"
            />
          </div>
        </div>
      )}

      {tab === 'gradient' && (
        <div className="space-y-3">
          <div className="grid grid-cols-7 gap-1.5">
            {GRADIENT_PRESETS.map((grad, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Gradient ${i + 1}`}
                className="aspect-square rounded-[8px] transition-transform hover:scale-105"
                style={{ background: grad }}
                onClick={() => applyGradient(grad)}
              />
            ))}
          </div>

          <CustomGradientEditor onCssChange={applyGradient} />
        </div>
      )}

      {tab === 'image' && (
        <div className="space-y-2">
          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (!file) return
              const reader = new FileReader()
              reader.onload = (event) => {
                const url = event.target?.result as string
                setImageUrl(url)
                applyImage(url)
              }
              reader.readAsDataURL(file)
              e.target.value = ''
            }}
          />
          {imageUrl ? (
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              className="h-16 w-full overflow-hidden rounded-lg border border-border bg-cover bg-center"
              style={{ backgroundImage: `url(${imageUrl})` }}
              aria-label="Ganti background image"
            />
          ) : (
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              className="flex h-16 w-full items-center justify-center rounded-lg border border-dashed border-border text-[11px] text-muted-foreground hover:bg-muted/40"
            >
              Upload gambar
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export interface RightPanelProps {
  layoutConfig: TemplateElementLayout
  onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void
  products: ProductItemData[]
  onUpdateProduct: (id: string, patch: Partial<ProductItemData>) => void
  onHighlightCopy?: (id: CopyItemId | null) => void
  backgroundStyle?: React.CSSProperties
  onBackgroundChange?: (style: React.CSSProperties) => void
  selectedItemId?: CopyItemId | null
}

export function RightPanel({
  layoutConfig,
  onUpdateLayout,
  products,
  onUpdateProduct,
  onHighlightCopy,
  onBackgroundChange,
  selectedItemId = null,
}: RightPanelProps) {
  const panelScrollRef = useRef<HTMLDivElement>(null)
  const panelScrollInnerRef = useRef<HTMLDivElement>(null)
  const panelGutterRef = useRef<HTMLDivElement>(null)
  const panelGutterSpacerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const content = panelScrollRef.current
    const inner = panelScrollInnerRef.current
    const gutter = panelGutterRef.current
    const spacer = panelGutterSpacerRef.current
    if (!content || !inner || !gutter || !spacer) return

    let syncing = false
    const updateSpacer = () => {
      spacer.style.height = `${content.scrollHeight}px`
    }
    const onContentScroll = () => {
      if (syncing) return
      syncing = true
      gutter.scrollTop = content.scrollTop
      syncing = false
    }
    const onGutterScroll = () => {
      if (syncing) return
      syncing = true
      content.scrollTop = gutter.scrollTop
      syncing = false
    }

    updateSpacer()
    const ro = new ResizeObserver(updateSpacer)
    ro.observe(content)
    ro.observe(inner)
    content.addEventListener('scroll', onContentScroll, { passive: true })
    gutter.addEventListener('scroll', onGutterScroll, { passive: true })
    return () => {
      ro.disconnect()
      content.removeEventListener('scroll', onContentScroll)
      gutter.removeEventListener('scroll', onGutterScroll)
    }
  }, [])

  const [activeTab, setActiveTab] = useState<'properties' | 'style'>(
    selectedItemId ? 'properties' : 'style',
  )
  useEffect(() => {
    if (selectedItemId) {
      setActiveTab('properties')
    }
  }, [selectedItemId])
  const itemName = selectedItemId
    ? LAYOUT_ITEM_BY_ID[selectedItemId as keyof typeof LAYOUT_ITEM_BY_ID]?.label ?? selectedItemId
    : 'Properties'

  return (
    <aside className="flex min-h-0 w-64 shrink-0 overflow-hidden rounded-lg bg-[#eeeeee]">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-lg">
        <div className="shrink-0 flex items-center justify-between bg-[#E0F1FF] px-3 pt-2.5 pb-1.5">
          <div className="flex items-center gap-4" role="tablist" aria-label="Right panel tabs">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'style'}
              onClick={() => setActiveTab('style')}
              className={`text-[13px] font-medium transition-colors ${
                activeTab === 'style'
                  ? 'font-semibold text-[#0A6CFF]'
                  : 'text-[#0A6CFF]/70 hover:text-[#0A6CFF]'
              }`}
            >
              Style
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'properties'}
              onClick={() => setActiveTab('properties')}
              className={`text-[13px] font-medium transition-colors ${
                activeTab === 'properties'
                  ? 'font-semibold text-[#0A6CFF]'
                  : 'text-[#0A6CFF]/70 hover:text-[#0A6CFF]'
              }`}
            >
              Properties
            </button>
          </div>
          <div className="text-[#0A6CFF]">
            {activeTab === 'properties' ? (
              <Gear className="size-4" />
            ) : (
              <SquaresFour className="size-4" />
            )}
          </div>
        </div>
        <div
          ref={panelScrollRef}
          className="min-h-0 flex-1 overflow-y-auto p-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        >
          <div ref={panelScrollInnerRef} className="space-y-3 bg-[#E0F1FF]">
            {activeTab === 'properties' ? (
              <AccordionSection
                key={selectedItemId ?? 'none'}
                title={itemName}
                icon={<Gear className="size-4" />}
                defaultOpen={Boolean(selectedItemId)}
              >
                {selectedItemId ? (
                  <div className="space-y-3">
                    {(() => {
                      const kind = configKind(selectedItemId, layoutConfig)
                      if (kind === 'logo') {
                        return <LogoSettings layoutConfig={layoutConfig} onUpdateLayout={onUpdateLayout} />
                      }
                      if (kind === 'product_info') {
                        return (
                          <ProductTypeSettings
                            layoutConfig={layoutConfig}
                            onUpdateLayout={onUpdateLayout}
                          />
                        )
                      }
                      if (kind === 'badge') {
                        return (
                          <BadgeSettings
                            products={products}
                            onUpdateProduct={onUpdateProduct}
                            layoutConfig={layoutConfig}
                            onUpdateLayout={onUpdateLayout}
                          />
                        )
                      }
                      if (kind === 'copy') {
                        return (
                          <CopyStylePopover
                            itemId={selectedItemId}
                            layoutConfig={layoutConfig}
                            onUpdateLayout={onUpdateLayout}
                            panel
                          />
                        )
                      }
                      return (
                        <p className="text-[10px] text-muted-foreground">
                          Upload settings for this image will appear here.
                        </p>
                      )
                    })()}
                  </div>
                ) : (
                  <p className="text-[11px] text-muted-foreground">
                    Click a canvas or timeline element to edit its properties.
                  </p>
                )}
              </AccordionSection>
            ) : (
              <AccordionSection title="Layout" icon={<SlidersHorizontal className="size-4" />} defaultOpen>
                <div className="space-y-3">
                  <LayoutOrganizer
                    layoutConfig={layoutConfig}
                    onUpdateLayout={onUpdateLayout}
                    products={products}
                    onUpdateProduct={onUpdateProduct}
                    onHighlightCopy={onHighlightCopy}
                    scrollRef={panelScrollRef}
                    gutterRef={panelGutterRef}
                    standalone
                  />

                  <div className="border-t border-border/40 pt-3">
                    <div className="mb-2 flex items-center gap-2">
                      <Scales className="size-4 text-foreground" />
                      <span className="text-[12px] font-semibold text-foreground">Scale</span>
                    </div>
                    <CanvasScaleControl
                      value={layoutConfig.contentScale ?? 1}
                      onChange={(next) => onUpdateLayout({ contentScale: next })}
                    />
                  </div>

                  <div className="border-t border-border/40 pt-3">
                    <div className="mb-2 flex items-center gap-2">
                      <PaintBucket className="size-4 text-foreground" />
                      <span className="text-[12px] font-semibold text-foreground">Background</span>
                    </div>
                    <BackgroundTabs onBackgroundChange={onBackgroundChange} />
                  </div>
                </div>
              </AccordionSection>
            )}
          </div>
        </div>
      </div>
      <div
        ref={panelGutterRef}
        className="w-2.5 shrink-0 overflow-y-auto overflow-x-hidden [overflow-anchor:none] [scrollbar-color:rgba(0,0,0,0.28)_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-black/25 [&::-webkit-scrollbar-track]:bg-transparent"
      >
        <div ref={panelGutterSpacerRef} aria-hidden className="w-px" />
      </div>
    </aside>
  )
}
