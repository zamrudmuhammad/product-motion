/*
 * Studio surface contract (impeccable)
 * THESIS: A focused, neutral workspace for assembling product videos from motion templates.
 * OWN-WORLD: Light neutral ground (bqoK preset), DM Sans, 0.875rem radius, soft borders,
 *            one primary action per zone, no nested cards, no glassmorphism.
 * STORY: User picks a template, sees an instant preview, tweaks a few properties, and exports.
 * FIRST VIEWPORT: Header (already in Shell), then a 3-column workspace
 *                  (templates / canvas / properties) plus a bottom timeline.
 * FORM: Three-column editor with a fixed bottom timeline.
 * FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review,
 *         the verdict, and DESIGN.md.
 */

import { useEffect, useRef, useState } from 'react'

import {
  ArrowCounterClockwise,
  ArrowsClockwise,
  ArrowsLeftRight,
  CaretDown,
  CaretRight,
  Clock,
  DotsSixVertical,
  Gear,
  Image,
  Minus,
  Star,
  X,
  Layout,
  MagnifyingGlass,
  Package,
  PaintBucket,
  Play,
  Plus,
  TextT,
} from '@phosphor-icons/react'

import { Button } from '@product-show/ui/components/button'

import previewTemporary from '../../preview-temporary.jpg'

export function StudioPage() {
  return (
    <div className="flex h-[calc(100vh-3.5rem)] flex-col overflow-hidden bg-[#f5f5f5]">
      <div className="flex flex-1 overflow-hidden">
        <TemplatesPanel />
        <CanvasPanel />
        <PropertiesPanel />
      </div>
      <TimelinePanel />
    </div>
  )
}

function TemplatesPanel() {
  return (
    <aside className="flex w-64 flex-col bg-[#f5f5f5]">
      <div className="flex h-12 items-center justify-between px-4">
        <span className="text-sm font-semibold">Templates</span>
        <div className="flex items-center rounded-md border bg-[#f5f5f5] px-2 py-1">
          <MagnifyingGlass className="size-3.5 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search"
            className="ml-1.5 w-24 bg-transparent text-xs outline-none placeholder:text-muted-foreground"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        <div className="space-y-2.5">
          <TemplateCard
            icon={<Layout className="size-4" />}
            title="Bento reveal"
            duration="6s"
            active
          />
          <TemplateCard
            icon={<Image className="size-4" />}
            title="Floating product"
            duration="8s"
          />
          <TemplateCard
            icon={<TextT className="size-4" />}
            title="Typography focus"
            duration="5s"
          />
          <TemplateCard
            icon={<Play className="size-4" />}
            title="Cinematic zoom"
            duration="10s"
          />
          <TemplateCard
            icon={<Clock className="size-4" />}
            title="Quick loop"
            duration="4s"
          />
        </div>
      </div>
    </aside>
  )
}

function TemplateCard({
  icon,
  title,
  duration,
  active = false,
}: {
  icon: React.ReactNode
  title: string
  duration: string
  active?: boolean
}) {
  return (
    <div
      className={`flex items-center gap-3 rounded-lg border p-2.5 transition-colors ${
        active
          ? 'border-primary bg-primary/5'
          : 'border-border bg-card hover:bg-muted'
      }`}
    >
      <div className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-background">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">{duration}</p>
      </div>
    </div>
  )
}

function RatioButton({ w, h, label, active = false }: { w: number; h: number; label: string; active?: boolean }) {
  const MAX_W = 28
  const MAX_H = 20
  const scale = Math.min(MAX_W / w, MAX_H / h)
  const iconW = Math.round(w * scale)
  const iconH = Math.round(h * scale)

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`relative flex h-10 w-10 flex-col items-center justify-center gap-1 rounded-md transition-colors ${
        active
          ? 'text-foreground'
          : 'text-muted-foreground/50 hover:bg-muted hover:text-foreground'
      }`}
    >
      {active && (
        <span className="absolute top-0 left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-full bg-primary" />
      )}
      <div
        className={`rounded-[3px] border-2 ${active ? 'border-foreground' : 'border-current'}`}
        style={{ width: `${iconW}px`, height: `${iconH}px` }}
      />
      <span className="text-[10px] font-medium leading-none">{label}</span>
    </button>
  )
}

function CanvasPanel() {
  return (
    <section className="flex flex-1 flex-col rounded-lg bg-white">
      <div className="relative flex h-12 items-center px-4 pt-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Undo"
            title="Undo"
            className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ArrowCounterClockwise className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Redo"
            title="Redo"
            className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ArrowCounterClockwise className="size-4 -scale-x-100" />
          </button>
        </div>
        <div className="absolute left-1/2 flex -translate-x-1/2 items-center gap-1">
          <RatioButton w={16} h={9} label="16:9" active />
          <RatioButton w={9} h={16} label="9:16" />
          <RatioButton w={1} h={1} label="1:1" />
          <RatioButton w={4} h={5} label="4:5" />
          <RatioButton w={21} h={9} label="21:9" />
        </div>
      </div>

      <div className="flex flex-1 items-center justify-center p-6">
        <div className="relative flex aspect-[9/16] h-full max-h-full items-center justify-center overflow-hidden rounded-2xl border bg-black shadow-sm">
          <img src={previewTemporary} alt="Preview" className="absolute inset-0 m-auto h-[85%] w-[85%] object-contain opacity-80" />
        </div>
      </div>
    </section>
  )
}

function PropertiesPanel() {
  return (
    <aside className="flex w-72 flex-col bg-[#f5f5f5]">
      <div className="space-y-3 overflow-y-auto p-3 pt-0">
        <div className="overflow-hidden rounded-lg bg-[#d4d4d4]">
          <AccordionSection
            title="Produk"
            icon={<Package className="size-4" />}
            defaultOpen
            footer={
              <div className="flex items-stretch gap-1">
                <button
                  type="button"
                  className="flex flex-1 items-center gap-2 rounded-lg px-3 py-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-[#dcdcdc]"
                >
                  <Plus className="size-4" />
                  Add product
                </button>
                <button
                  type="button"
                  className="flex items-center rounded-lg px-3 transition-colors hover:bg-[#dcdcdc]"
                  aria-label="Product settings"
                >
                  <Gear className="size-3.5 text-muted-foreground" />
                </button>
              </div>
            }
          >
            <div className="divide-y divide-border rounded-lg border border-border">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="flex items-center p-1.5 transition-colors hover:bg-muted/20"
                >
                  <DotsSixVertical className="size-4 shrink-0 cursor-grab text-muted-foreground/70 hover:text-muted-foreground" />
                  <div className="relative size-10 shrink-0 overflow-hidden rounded-md bg-muted-foreground/15">
                    <Plus className="absolute left-1/2 top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 text-muted-foreground/70" />
                  </div>
                  <div className="ml-2 flex flex-1 flex-col">
                    <input
                      type="text"
                      placeholder="Headline"
                      className="w-full bg-transparent px-1 py-1 text-[11px] placeholder:text-muted-foreground outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Description"
                      className="w-full bg-transparent px-1 py-1 text-[11px] placeholder:text-muted-foreground outline-none"
                    />
                  </div>
                  <div className="flex shrink-0 items-center">
                    <button
                      type="button"
                      className="rounded p-1 text-muted-foreground/60 transition-colors hover:bg-muted hover:text-foreground"
                      aria-label="Highlight product"
                    >
                      <Star className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      className="rounded p-1 text-muted-foreground/60 transition-colors hover:bg-muted hover:text-foreground"
                      aria-label="Delete product"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </AccordionSection>
        </div>

        <AccordionSection title="Background" icon={<PaintBucket className="size-4" />} defaultOpen>
          <BackgroundTabs />
        </AccordionSection>
      </div>
    </aside>
  )
}

function BackgroundTabs() {
  const [tab, setTab] = useState<'solid' | 'gradient' | 'image'>('solid')
  const [solidHex, setSolidHex] = useState('000000')
  const colorInputRef = useRef<HTMLInputElement>(null)

  const tabs = [
    { id: 'solid' as const, label: 'Solid' },
    { id: 'gradient' as const, label: 'Gradient' },
    { id: 'image' as const, label: 'Image' },
  ]

  // hitam → putih → berwarna — estetik tapi lebih vivid (naik saturasi, tetap harmonis)
  const solidSwatches = [
    '#0A0A0A', // ink
    '#FFFFFF', // pure white
    '#E07A5F', // terracotta vivid
    '#E8A87C', // caramel vivid
    '#DDB86A', // honey / sand vivid
    '#6BCB8A', // sage vivid
    '#5EB1D6', // sky vivid
    '#6B8AFF', // blue vivid
    '#A78BDB', // lavender vivid
    '#E07AA8', // rose vivid
    '#9A9590', // warm taupe
    '#F2F0ED', // linen
  ]

  const normalizedHex = solidHex.startsWith('#') ? solidHex : `#${solidHex}`
  const isValidHex = /^#([0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})$/.test(normalizedHex)
  const previewColor = isValidHex ? normalizedHex : '#000000'

  return (
    <div className="space-y-3">
      {/* Tabs */}
      <div className="flex gap-1 rounded-full bg-[#f0f0f0] p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`flex-1 rounded-full px-3 py-1.5 text-[11px] font-medium transition-colors ${
              tab === t.id
                ? 'bg-white text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Solid */}
      {tab === 'solid' && (
        <div className="space-y-3">
          <div className="grid grid-cols-6 gap-2">
            {solidSwatches.map((c) => {
              const active = isValidHex && normalizedHex.toLowerCase() === c.toLowerCase()
              const isWhite = c.toLowerCase() === '#ffffff'
              return (
                <button
                  key={c}
                  type="button"
                  aria-label={c}
                  onClick={() => setSolidHex(c.replace('#', ''))}
                  className={`aspect-square w-full rounded-[10px] transition-all hover:scale-[1.04] ${
                    active ? 'ring-2 ring-foreground ring-offset-2 ring-offset-white' : ''
                  } ${isWhite ? 'shadow-[inset_0_0_0_1px_rgba(0,0,0,0.12)]' : ''}`}
                  style={{ background: c }}
                />
              )
            })}
          </div>

          {/* Hex input + preview picker */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                #
              </span>
              <input
                type="text"
                value={solidHex.replace(/^#/, '').toUpperCase()}
                onChange={(e) => {
                  const v = e.target.value.replace(/[^0-9A-Fa-f]/g, '').slice(0, 6)
                  setSolidHex(v)
                }}
                placeholder="000000"
                maxLength={6}
                spellCheck={false}
                className="h-9 w-full rounded-lg border border-border bg-white pl-7 pr-3 text-xs font-medium uppercase tracking-widest outline-none placeholder:text-muted-foreground/50 focus:border-foreground focus:ring-1 focus:ring-foreground"
              />
            </div>

            <button
              type="button"
              aria-label="Pick custom color"
              onClick={() => colorInputRef.current?.click()}
              className="relative size-9 shrink-0 overflow-hidden rounded-lg border border-border shadow-sm transition-all hover:scale-[1.04] hover:border-muted-foreground"
              style={{ background: previewColor }}
              title="Pick color"
            >
              <span className="sr-only">Pick color</span>
            </button>
            <input
              ref={colorInputRef}
              type="color"
              value={previewColor}
              onChange={(e) => setSolidHex(e.target.value.replace('#', ''))}
              className="sr-only pointer-events-none absolute h-0 w-0 opacity-0"
              tabIndex={-1}
              aria-hidden
            />
          </div>
          <p className="text-[10px] leading-none text-muted-foreground">Solid · HEX · klik preview untuk color picker</p>
        </div>
      )}

      {/* Gradient — 6 kolom, 3 baris: hitam-putih / 1 tone + putih / warna kuat */}
      {tab === 'gradient' && (
        <div className="space-y-3">
          <div className="grid grid-cols-6 gap-2">
            {[
              // Baris 1 — hitam & putih: pekat (kiri) → tipis (kanan)
              { name: 'Ink', bg: 'linear-gradient(135deg, #000000 0%, #1a1a1a 100%)' },
              { name: 'Charcoal', bg: 'linear-gradient(135deg, #1e1e1e 0%, #4a4a4a 100%)' },
              { name: 'Graphite', bg: 'linear-gradient(135deg, #4a4a4a 0%, #7a7a7a 100%)' },
              { name: 'Stone', bg: 'linear-gradient(135deg, #7a7a7a 0%, #b0b0b0 100%)' },
              { name: 'Fog', bg: 'linear-gradient(135deg, #b0b0b0 0%, #d9d9d9 100%)' },
              { name: 'Mist', bg: 'linear-gradient(135deg, #d9d9d9 0%, #ffffff 100%)' },
              // Baris 2 — 1 tone + putih (soft pastel)
              { name: 'Peach Soft', bg: 'linear-gradient(135deg, #ffcfb3 0%, #ffffff 100%)' },
              { name: 'Rose Soft', bg: 'linear-gradient(135deg, #ffc8d2 0%, #ffffff 100%)' },
              { name: 'Sky Soft', bg: 'linear-gradient(135deg, #bde0fe 0%, #ffffff 100%)' },
              { name: 'Mint Soft', bg: 'linear-gradient(135deg, #caffbf 0%, #ffffff 100%)' },
              { name: 'Lavender Soft', bg: 'linear-gradient(135deg, #e0c3fc 0%, #ffffff 100%)' },
              { name: 'Butter Soft', bg: 'linear-gradient(135deg, #fdffb6 0%, #ffffff 100%)' },
              // Baris 3 — warna lebih kuat
              { name: 'Sunset', bg: 'linear-gradient(135deg, #ff7e5f 0%, #feb47b 100%)' },
              { name: 'Ocean', bg: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)' },
              { name: 'Aurora', bg: 'linear-gradient(135deg, #0ba360 0%, #3cba92 100%)' },
              { name: 'Berry', bg: 'linear-gradient(135deg, #ff758c 0%, #ff7eb3 100%)' },
              { name: 'Dusk', bg: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' },
              { name: 'Citrus', bg: 'linear-gradient(135deg, #f6d365 0%, #fda085 100%)' },
            ].map((g) => (
              <button
                key={g.name}
                type="button"
                aria-label={g.name}
                title={g.name}
                className="aspect-square w-full rounded-[10px] transition-all hover:scale-[1.04]"
                style={{ background: g.bg }}
              />
            ))}
          </div>
          <CustomGradientEditor />
        </div>
      )}

      {/* Image */}
      {tab === 'image' && (
        <div className="space-y-2">
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              className="aspect-square overflow-hidden rounded-xl border border-border bg-muted transition-all hover:border-muted-foreground"
            >
              <img
                src="https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=200&q=80"
                alt="bg 1"
                className="h-full w-full object-cover"
              />
            </button>
            <button
              type="button"
              className="aspect-square overflow-hidden rounded-xl border border-border bg-muted transition-all hover:border-muted-foreground"
            >
              <img
                src="https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=200&q=80"
                alt="bg 2"
                className="h-full w-full object-cover"
              />
            </button>
            <button
              type="button"
              className="flex aspect-square items-center justify-center rounded-xl border border-dashed border-border bg-muted/30 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Plus className="size-5" />
            </button>
          </div>
          <button
            type="button"
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Image className="size-3.5" />
            Upload image
          </button>
        </div>
      )}
    </div>
  )
}

function CustomGradientEditor() {
  type Stop = { id: string; pos: number; color: string; opacity: number }
  const [type, setType] = useState<'linear' | 'radial'>('linear')
  const [angle, setAngle] = useState(90)
  const [stops, setStops] = useState<Stop[]>([
    { id: '1', pos: 0, color: '#0A0A0A', opacity: 100 },
    { id: '2', pos: 100, color: '#999999', opacity: 100 },
  ])
  const [selectedId, setSelectedId] = useState('1')
  const barRef = useRef<HTMLDivElement>(null)
  const draggingId = useRef<string | null>(null)

  const hexToRgba = (hex: string, opacity: number) => {
    const h = hex.replace('#', '')
    const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
    const n = parseInt(full, 16)
    const r = (n >> 16) & 255
    const g = (n >> 8) & 255
    const b = n & 255
    const a = Math.max(0, Math.min(100, opacity)) / 100
    return a === 1 ? `rgb(${r} ${g} ${b})` : `rgba(${r},${g},${b},${a})`
  }

  const sorted = [...stops].sort((a, b) => a.pos - b.pos)
  const gradientCss =
    type === 'linear'
      ? `linear-gradient(${angle}deg, ${sorted.map((s) => `${hexToRgba(s.color, s.opacity)} ${s.pos}%`).join(', ')})`
      : `radial-gradient(circle at 50% 50%, ${sorted.map((s) => `${hexToRgba(s.color, s.opacity)} ${s.pos}%`).join(', ')})`

  const updateStop = (id: string, patch: Partial<Stop>) =>
    setStops((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)))

  const addStop = () => {
    const mid = sorted[Math.floor(sorted.length / 2)]
    const newStop: Stop = {
      id: Math.random().toString(36).slice(2, 7),
      pos: 50,
      color: mid?.color ?? '#FF0000',
      opacity: 100,
    }
    // avoid overlap: nudge if 50 taken
    if (sorted.some((s) => Math.abs(s.pos - 50) < 4)) newStop.pos = 52
    setStops((p) => [...p, newStop].sort((a, b) => a.pos - b.pos))
    setSelectedId(newStop.id)
  }

  const removeStop = (id: string) => {
    if (stops.length <= 2) return
    setStops((p) => p.filter((s) => s.id !== id))
    if (selectedId === id) setSelectedId(sorted[0]?.id ?? stops[0].id)
  }

  const handleReverse = () => {
    setStops((prev) => prev.map((s) => ({ ...s, pos: 100 - s.pos })).sort((a, b) => a.pos - b.pos))
  }

  const handleRotate = () => setAngle((a) => (a + 90) % 360)

  // drag
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!draggingId.current || !barRef.current) return
      const rect = barRef.current.getBoundingClientRect()
      const thumbHalfPct = (11 / rect.width) * 100
      const pct = Math.max(thumbHalfPct, Math.min(100 - thumbHalfPct, ((e.clientX - rect.left) / rect.width) * 100))
      updateStop(draggingId.current, { pos: Math.round(pct) })
    }
    const onUp = () => {
      draggingId.current = null
      document.body.style.userSelect = ''
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [])

  const onBarClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('[data-thumb]')) return
    if (!barRef.current) return
    const rect = barRef.current.getBoundingClientRect()
    const thumbHalfPct = (9 / rect.width) * 100
    const pct = Math.max(thumbHalfPct, Math.min(100 - thumbHalfPct, ((e.clientX - rect.left) / rect.width) * 100))
    const newStop: Stop = {
      id: Math.random().toString(36).slice(2, 7),
      pos: Math.round(pct),
      color: '#FF0000',
      opacity: 100,
    }
    setStops((p) => [...p, newStop].sort((a, b) => a.pos - b.pos))
    setSelectedId(newStop.id)
  }

  return (
    <div className="text-card-foreground">
      {/* header */}
      <div className="mb-3 flex items-center justify-between">
        <div className="relative">
          <select
            value={type}
            onChange={(e) => setType(e.target.value as 'linear' | 'radial')}
            className="appearance-none rounded-md border border-border bg-white py-1 pl-2.5 pr-6 text-xs font-medium text-foreground outline-none"
          >
            <option value="linear">Linear</option>
            <option value="radial">Radial</option>
          </select>
          <CaretDown className="pointer-events-none absolute right-1.5 top-1/2 size-3 -translate-y-1/2 text-muted-foreground" weight="fill" />
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleReverse}
            title="Reverse"
            className="flex size-7 items-center justify-center rounded-md border border-border bg-white text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ArrowsLeftRight className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRotate}
            title="Rotate 90°"
            className="flex size-7 items-center justify-center rounded-md border border-border bg-white text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ArrowsClockwise className="size-3.5" />
          </button>
        </div>
      </div>

      {/* gradient bar */}
      <div
        ref={barRef}
        onClick={onBarClick}
        className="relative mb-6 h-7 cursor-copy rounded-lg border border-border"
        style={{ background: gradientCss }}
      >
        {/* checker behind for opacity demo */}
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
                className={`size-[18px] rounded-[4px] border-2 shadow-[0_1px_6px_rgba(0,0,0,0.35)] transition-all ${
                  selected ? 'border-primary ring-2 ring-primary/30 scale-110' : 'border-white'
                }`}
                style={{ background: s.color }}
              />
              <div
                className={`mx-auto h-0 w-0 border-l-[5px] border-r-[5px] border-t-[5px] border-l-transparent border-r-transparent ${
                  selected ? 'border-t-primary' : 'border-t-white'
                } -mt-px drop-shadow`}
              />
            </button>
          )
        })}
      </div>

      {/* stops header */}
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-medium text-foreground">Stops</span>
        <button
          type="button"
          onClick={addStop}
          className="flex size-6 items-center justify-center rounded-md border border-border bg-white text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <Plus className="size-3.5" />
        </button>
      </div>

      {/* stops list */}
      <div className="divide-y divide-border rounded-lg border border-border">
        {sorted.map((s) => {
          const selected = s.id === selectedId
          return (
            <div
              key={s.id}
              onClick={() => setSelectedId(s.id)}
              className={`flex items-center p-1.5 transition-colors ${
                selected ? 'bg-muted/30' : 'hover:bg-muted/20'
              }`}
            >
              <span className={`w-10 shrink-0 pl-1 text-center text-[11px] font-medium ${selected ? 'text-foreground' : 'text-muted-foreground'}`}>
                {s.pos}%
              </span>

              {/* color swatch + hex (digabung satu field) */}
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

              {/* opacity + % (digabung satu field) */}
              <div className="flex h-6 items-stretch overflow-hidden rounded-md border border-border bg-white focus-within:border-foreground">
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={s.opacity}
                  onChange={(e) => updateStop(s.id, { opacity: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })}
                  className="w-10 border-0 bg-transparent px-1 text-center text-[11px] font-medium outline-none placeholder:text-muted-foreground [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                />
                <span className="flex items-center border-l border-border pr-1.5 pl-1 text-[9px] text-muted-foreground">%</span>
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

function AccordionSection({
  title,
  icon,
  children,
  footer,
  defaultOpen = false,
  wrapperClassName = 'rounded-lg',
}: {
  title: string
  icon?: React.ReactNode
  children: React.ReactNode
  footer?: React.ReactNode
  defaultOpen?: boolean
  wrapperClassName?: string
}) {
  const [open, setOpen] = useState(defaultOpen)

  return (
    <div className={`overflow-hidden ${wrapperClassName}`}>
      <div className="properties-accordion-frame rounded-lg bg-[#e8e8e8]">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="flex w-full items-center justify-between rounded-t-lg bg-white p-3 text-sm font-medium transition-colors hover:text-foreground"
        >
          <span className="flex items-center gap-2">
            {icon}
            {title}
          </span>
          <CaretRight
            className={`size-3.5 text-muted-foreground transition-transform ${open ? 'rotate-90' : ''}`}
            weight="bold"
          />
        </button>
        {open && <div className="rounded-b-lg bg-white p-3">{children}</div>}
        {footer}
      </div>
    </div>
  )
}

function TimelinePanel() {
  return (
    <div className="flex h-44 flex-col border-t bg-[#f5f5f5]">
      <div className="flex h-10 items-center justify-between border-b px-4">
        <div className="flex items-center gap-2">
          <Button size="icon-xs" variant="ghost">
            <CaretRight className="size-3.5" weight="fill" />
          </Button>
          <span className="text-xs font-medium">00:00 / 00:06</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>Scale</span>
          <input
            type="range"
            min="1"
            max="3"
            defaultValue="2"
            step="0.1"
            className="h-1.5 w-20 cursor-pointer appearance-none rounded-full bg-muted accent-foreground"
          />
        </div>
      </div>

      <div className="flex flex-1 items-center gap-1 overflow-x-auto px-4 py-3">
        {['Intro', 'Reveal', 'Product', 'Outro'].map((label, i) => (
          <div
            key={label}
            className="flex h-16 min-w-[8rem] flex-col justify-between rounded-md border bg-card p-2"
          >
            <span className="text-xs font-medium">{label}</span>
            <div className="flex items-center gap-1">
              {i === 0 && (
                <div className="h-2 w-2 rounded-full bg-foreground" />
              )}
              <div className="h-1.5 flex-1 rounded-full bg-muted" />
            </div>
          </div>
        ))}

        <button
          type="button"
          className="flex h-16 w-16 shrink-0 flex-col items-center justify-center gap-1 rounded-md border border-dashed text-muted-foreground transition-colors hover:bg-card"
        >
          <Plus className="size-4" />
          <span className="text-[10px]">Add</span>
        </button>
      </div>
    </div>
  )
}
