import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowClockwise,
  CaretDown,
  CaretUp,
  DotsSixVertical,
  Eye,
  EyeSlash,
  Image as ImageIcon,
  Plus,
  Square,
  TextT,
  Trash,
} from '@phosphor-icons/react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@product-show/ui/components/dropdown-menu'
import {
  LAYOUT_ZONES,
  LayoutRowEditor,
  animateLayoutFlip,
  snapshotLayoutRows,
  zoneElementAtPoint,
} from './LayoutOrganizer'
import {
  addLayoutNode,
  cardTopCountAfterMove,
  defaultLayoutPlacement,
  getItemZone,
  itemsInZone,
  moveLayoutItem,
  removeLayoutNode,
  toggleLayoutItemHidden,
  type CanvasZone,
  type CopyItemId,
  type LayoutItemId,
  type LayoutNodeKind,
  moveHoldBoundary,
  setXfadeSec,
  timelineTrack,
  DEFAULT_XFADE_SEC,
  XFADE_PRESETS_SEC,
  type ProductItemData,
  type TemplateElementLayout,
} from './templates-engine'

export const PREVIEW_FPS_OPTIONS = [60, 30] as const
export type PreviewFps = (typeof PREVIEW_FPS_OPTIONS)[number]

export const MIN_DURATION_SEC = 6
export const MAX_DURATION_SEC = 60
export const DURATION_PRESETS_SEC = [6, 10, 15, 20, 30, 60] as const

export function clampDurationSec(value: number): number {
  if (!Number.isFinite(value)) return MIN_DURATION_SEC
  return Math.min(MAX_DURATION_SEC, Math.max(MIN_DURATION_SEC, Math.round(value)))
}
const TIMELINE_H_MIN = 140
const TIMELINE_H_MAX = 520
const TIMELINE_H_DEFAULT = 220
const TIMELINE_H_KEY = 'studio.timelineHeight.v2'
const TIMELINE_COLLAPSED_KEY = 'studio.timelineCollapsed.v1'

function clampTimelineHeight(value: number, fallback = TIMELINE_H_DEFAULT) {
  if (!Number.isFinite(value)) return fallback
  return Math.min(TIMELINE_H_MAX, Math.max(TIMELINE_H_MIN, Math.round(value)))
}

function getTimelineDefaultHeight(layoutConfig: TemplateElementLayout, productClipOnly: boolean) {
  const topH = 36
  const productTrackH = productClipOnly ? 0 : 38
  const rowH = 22
  const zoneGap = 6
  const lastZoneExtra = 0
  const layoutRowCount = LAYOUT_ZONES.reduce(
    (sum, zone) => sum + itemsInZone(layoutConfig, zone.id).length,
    0,
  )
  const zonesH =
    layoutRowCount * rowH +
    Math.max(0, (LAYOUT_ZONES.length - 1) * zoneGap + lastZoneExtra)
  return clampTimelineHeight(topH + productTrackH + zonesH)
}

function readTimelineHeight(fallback = TIMELINE_H_DEFAULT) {
  try {
    const raw = localStorage.getItem(TIMELINE_H_KEY)
    if (raw == null || raw === '') return fallback
    return clampTimelineHeight(Math.max(Number(raw), fallback), fallback)
  } catch {
    return fallback
  }
}

function kindIcon(kind: LayoutNodeKind) {
  if (kind === 'title' || kind === 'text') return TextT
  if (kind === 'image' || kind === 'logo') return ImageIcon
  return Square
}

function TimelineRuler({ durationSec }: { durationSec: number }) {
  const totalSeconds = Math.max(0, Math.floor(durationSec))
  if (totalSeconds <= 0) return null

  const majorStep = totalSeconds <= 15 ? 1 : totalSeconds <= 30 ? 2 : 5
  const minorSubdivisions = totalSeconds <= 15 ? 4 : totalSeconds <= 30 ? 2 : 1
  const minorStep = 1 / minorSubdivisions

  const markers: { time: number; type: 'major' | 'minor' }[] = []

  // Minor ticks between major positions; always exclude 0 and the duration endpoint.
  const minorCount = Math.floor(totalSeconds / minorStep)
  for (let i = 1; i < minorCount; i++) {
    const t = Math.round((i * minorStep) * 100) / 100
    if (t <= 0 || t >= totalSeconds) continue
    const majorIndex = Math.round(t)
    if (
      Math.abs(t - majorIndex) < 1e-6 &&
      majorIndex % majorStep === 0 &&
      majorIndex > 0 &&
      majorIndex < totalSeconds
    ) {
      continue
    }
    markers.push({ time: t, type: 'minor' })
  }

  // Major second labels.
  for (let sec = majorStep; sec < totalSeconds; sec += majorStep) {
    const rounded = Math.round(sec)
    if (rounded > 0 && rounded < totalSeconds) {
      markers.push({ time: rounded, type: 'major' })
    }
  }

  markers.sort((a, b) => a.time - b.time)

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {markers.map((m) => (
        <div
          key={`${m.type}-${m.time}`}
          className="absolute top-0 -translate-x-1/2 flex h-full items-center leading-none"
          style={{ left: `${(m.time / durationSec) * 100}%` }}
        >
          <span
            className={`text-[9px] font-medium tabular-nums ${
              m.type === 'major'
                ? 'translate-y-[0.5px] text-muted-foreground/80'
                : 'text-muted-foreground/40'
            }`}
          >
            {m.type === 'major' ? `${m.time}s` : '\u2022'}
          </span>
        </div>
      ))}
    </div>
  )
}

export interface TimelinePanelProps {
  currentTimeSec: number
  durationSec: number
  previewFps: PreviewFps
  onPreviewFpsChange: (fps: PreviewFps) => void
  onDurationChange: (durationSec: number) => void
  onSeek: (timeSec: number) => void
  layoutConfig: TemplateElementLayout
  onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void
  products: ProductItemData[]
  onUpdateProduct: (id: string, patch: Partial<ProductItemData>) => void
  onReplaceProducts: (products: ProductItemData[]) => void
  onHoldDragStart?: () => void
  onHighlightCopy?: (id: CopyItemId | null) => void
}

export function TimelinePanel({
  currentTimeSec,
  durationSec,
  previewFps,
  onPreviewFpsChange,
  onDurationChange,
  onSeek,
  layoutConfig,
  onUpdateLayout,
  products,
  onUpdateProduct,
  onReplaceProducts,
  onHoldDragStart,
  onHighlightCopy,
}: TimelinePanelProps) {
  const progressPercent = Math.min(100, Math.max(0, (currentTimeSec / durationSec) * 100))
  const [durationDraft, setDurationDraft] = useState(String(durationSec))
  const [durationMenuOpen, setDurationMenuOpen] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [selectedId, setSelectedId] = useState<LayoutItemId | null>(null)
  const [draggedLayoutItem, setDraggedLayoutItem] = useState<LayoutItemId | null>(null)
  const [openCopyId, setOpenCopyId] = useState<CopyItemId | null>(null)
  const [focusedCopyId, setFocusedCopyId] = useState<CopyItemId | null>(null)
  const [openExtraId, setOpenExtraId] = useState<'logo' | 'product_info' | 'clipart_badge' | null>(null)
  const [productClipOnly, setProductClipOnly] = useState(true)
  const [panelHeight, setPanelHeight] = useState(() =>
    readTimelineHeight(getTimelineDefaultHeight(layoutConfig, productClipOnly)),
  )
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [hasHydrated, setHasHydrated] = useState(false)
  const [isResizing, setIsResizing] = useState(false)
  const [xfadeMenuIndex, setXfadeMenuIndex] = useState<number | null>(null)
  const addMenuRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const clipRangeRef = useRef<HTMLDivElement>(null)
  const resizeDragRef = useRef<{ bottom: number } | null>(null)
  const holdDragRef = useRef<{ boundary: number; mode: 'start' | 'end' } | null>(null)
  const footerRef = useRef<HTMLElement>(null)
  const scrubbingRef = useRef(false)
  const durationSecRef = useRef(durationSec)
  const panelHeightRef = useRef(panelHeight)
  const draggedLayoutItemRef = useRef<LayoutItemId | null>(null)
  const productsRef = useRef(products)
  const onReplaceProductsRef = useRef(onReplaceProducts)
  panelHeightRef.current = panelHeight
  durationSecRef.current = durationSec
  productsRef.current = products
  onReplaceProductsRef.current = onReplaceProducts
  const layoutConfigRef = useRef(layoutConfig)
  const flipFirstRef = useRef<Map<string, { x: number; y: number }> | null>(null)
  const highlightId =
    openCopyId ??
    focusedCopyId ??
    (openExtraId === 'product_info'
      ? 'product_headline'
      : openExtraId === 'clipart_badge'
        ? 'clipart_badge'
        : openExtraId === 'logo'
          ? 'logo'
          : selectedId)

  if (!draggedLayoutItemRef.current) layoutConfigRef.current = layoutConfig

  useEffect(() => {
    onHighlightCopy?.(highlightId)
  }, [highlightId, onHighlightCopy])

  useEffect(() => () => onHighlightCopy?.(null), [onHighlightCopy])

  useEffect(() => {
    if (!durationMenuOpen) setDurationDraft(String(durationSec))
  }, [durationSec, durationMenuOpen])

  useEffect(() => {
    if (!addOpen) return
    const onPointer = (event: PointerEvent) => {
      if (addMenuRef.current?.contains(event.target as Node)) return
      setAddOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAddOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [addOpen])

  useEffect(() => {
    setHasHydrated(true)
    try {
      setIsCollapsed(localStorage.getItem(TIMELINE_COLLAPSED_KEY) === 'true')
    } catch {
      /* ignore */
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(TIMELINE_COLLAPSED_KEY, String(isCollapsed))
    } catch {
      /* ignore */
    }
  }, [isCollapsed])

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const drag = resizeDragRef.current
      if (!drag) return
      event.preventDefault()
      setPanelHeight(clampTimelineHeight(drag.bottom - event.clientY))
    }
    const onUp = () => {
      if (!resizeDragRef.current) return
      resizeDragRef.current = null
      setIsResizing(false)
      try {
        localStorage.setItem(TIMELINE_H_KEY, String(panelHeightRef.current))
      } catch {
        /* ignore */
      }
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [])

  useEffect(() => {
    const timeFromClientX = (clientX: number) => {
      const el = clipRangeRef.current
      if (!el) return null
      const rect = el.getBoundingClientRect()
      if (rect.width <= 0) return null
      const percent = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
      return percent * durationSecRef.current
    }
    const onMove = (event: PointerEvent) => {
      const drag = holdDragRef.current
      if (drag == null) return
      event.preventDefault()
      const time = timeFromClientX(event.clientX)
      if (time == null) return
      const n = productsRef.current.length
      const track = timelineTrack(productsRef.current, durationSecRef.current)
      const xSpan = drag.mode === 'start' && drag.boundary > 0 ? track.xfadeRanges[drag.boundary - 1].spanSec : 0
      const targetBoundary = drag.mode === 'start' ? drag.boundary - 1 : drag.boundary
      if (targetBoundary < 0 || targetBoundary >= n - 1) return
      onReplaceProductsRef.current(
        moveHoldBoundary(productsRef.current, durationSecRef.current, targetBoundary, time - xSpan),
      )
    }
    const onUp = () => {
      holdDragRef.current = null
    }
    window.addEventListener('pointermove', onMove, { passive: false })
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove, { passive: false } as EventListenerOptions)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [])

  useEffect(() => {
    const seekFromClientX = (clientX: number) => {
      const el = clipRangeRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      if (rect.width <= 0) return
      const percent = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
      onSeek(percent * durationSecRef.current)
    }
    const onMove = (event: PointerEvent) => {
      if (!scrubbingRef.current) return
      seekFromClientX(event.clientX)
    }
    const onUp = () => {
      scrubbingRef.current = false
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [onSeek])

  useLayoutEffect(() => {
    const first = flipFirstRef.current
    if (!first) return
    animateLayoutFlip(frameRef.current, first, draggedLayoutItemRef.current)
    flipFirstRef.current = null
  }, [layoutConfig.layoutOrder, layoutConfig.nodes, layoutConfig.slots])

  const commitDuration = (raw: string) => {
    const parsed = Number.parseInt(raw, 10)
    const next = clampDurationSec(parsed)
    onDurationChange(next)
    setDurationDraft(String(next))
  }

  const selectTimelineItem = (id: LayoutItemId) => {
    setOpenCopyId(null)
    setOpenExtraId(null)
    setFocusedCopyId(null)
    setSelectedId(id)
  }

  const toggleCopy = (id: CopyItemId) => {
    setOpenExtraId(null)
    setSelectedId(id)
    setOpenCopyId((prev) => (prev === id ? null : id))
  }
  const toggleExtra = (id: 'logo' | 'product_info' | 'clipart_badge') => {
    setOpenCopyId(null)
    setSelectedId(id)
    setOpenExtraId((prev) => (prev === id ? null : id))
  }

  const hideLayoutItem = (itemId: LayoutItemId) => {
    const layout = layoutConfigRef.current
    const next = toggleLayoutItemHidden(layout, itemId)
    layoutConfigRef.current = { ...layout, ...next }
    onUpdateLayout(next)
  }

  const addItem = (kind: 'text' | 'image') => {
    const layout = layoutConfigRef.current
    const next = addLayoutNode(layout, kind, 'product_card')
    layoutConfigRef.current = { ...layout, ...next }
    flipFirstRef.current = snapshotLayoutRows(frameRef.current)
    onUpdateLayout(next)
    setAddOpen(false)
  }

  const deleteItem = (itemId: LayoutItemId) => {
    const layout = layoutConfigRef.current
    const next = removeLayoutNode(layout, itemId)
    layoutConfigRef.current = { ...layout, ...next }
    flipFirstRef.current = snapshotLayoutRows(frameRef.current)
    onUpdateLayout(next)
  }

  const moveLayoutItemToPoint = (clientX: number, clientY: number) => {
    const itemId = draggedLayoutItemRef.current
    if (!itemId) return
    const zoneEl = zoneElementAtPoint(frameRef.current, clientX, clientY)
    if (!zoneEl) return
    const targetZone = zoneEl.dataset.layoutZone as CanvasZone
    const list = zoneEl.querySelector('[data-layout-list]')
    const listRect = list?.getBoundingClientRect()
    const rows = list
      ? Array.from(list.querySelectorAll<HTMLElement>('[data-layout-row]')).filter(
          (row) => row.dataset.layoutRow !== itemId,
        )
      : []
    let nextIndex = rows.length
    if (listRect && clientY < listRect.top) {
      nextIndex = 0
    } else {
      for (let i = 0; i < rows.length; i++) {
        const rect = rows[i].getBoundingClientRect()
        if (clientY < rect.top + rect.height / 2) {
          nextIndex = i
          break
        }
      }
    }
    const layout = layoutConfigRef.current
    const fromIndex = itemsInZone(layout, targetZone).findIndex((entry) => entry.id === itemId)
    if (getItemZone(layout, itemId) === targetZone && fromIndex === nextIndex) return
    const next = {
      ...moveLayoutItem(layout, itemId, targetZone, nextIndex),
      cardTopCount: cardTopCountAfterMove(layout, itemId, targetZone, nextIndex),
    }
    layoutConfigRef.current = { ...layout, ...next }
    flipFirstRef.current = snapshotLayoutRows(frameRef.current)
    onUpdateLayout(next)
  }

  const handleLayoutPointerDown = (event: React.PointerEvent, itemId: LayoutItemId) => {
    if (event.button !== 0) return
    event.preventDefault()
    frameRef.current?.setPointerCapture(event.pointerId)
    draggedLayoutItemRef.current = itemId
    setDraggedLayoutItem(itemId)
    selectTimelineItem(itemId)
  }

  const handleLayoutPointerMove = (event: React.PointerEvent) => {
    if (!draggedLayoutItemRef.current) return
    moveLayoutItemToPoint(event.clientX, event.clientY)
  }

  const handleLayoutPointerUp = (event: React.PointerEvent) => {
    if (frameRef.current?.hasPointerCapture(event.pointerId)) {
      frameRef.current.releasePointerCapture(event.pointerId)
    }
    draggedLayoutItemRef.current = null
    setDraggedLayoutItem(null)
  }

  const seekFromClientX = (clientX: number) => {
    const el = clipRangeRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (rect.width <= 0) return
    const percent = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
    onSeek(percent * durationSec)
  }

  const handleScrubPointerDown = (event: React.PointerEvent) => {
    if (event.button !== 0) return
    if (holdDragRef.current != null) return
    event.preventDefault()
    event.stopPropagation()
    scrubbingRef.current = true
    seekFromClientX(event.clientX)
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      /* ignore */
    }
  }

  const handleHoldPointerDown = (
    event: React.PointerEvent,
    boundaryIndex: number,
    mode: 'start' | 'end',
  ) => {
    if (event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    onHoldDragStart?.()
    holdDragRef.current = { boundary: boundaryIndex, mode }
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      /* ignore */
    }
  }

  const handleResizePointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    const footer = footerRef.current
    if (!footer) return
    resizeDragRef.current = { bottom: footer.getBoundingClientRect().bottom }
    setIsResizing(true)
    setIsCollapsed(false)
  }

  const track = timelineTrack(products, durationSec)
  const holdRanges = track.holdRanges
  const xfadeRanges = track.xfadeRanges

  const applyXfadeSec = (index: number, seconds: number) => {
    onHoldDragStart?.()
    onReplaceProducts(setXfadeSec(products, index, seconds))
    setXfadeMenuIndex(null)
  }

  const productTrack = () => (
    <>
      {holdRanges.map((range) => {
        const product = products[range.index]
        if (!product || range.spanSec <= 0) return null
        const left = (range.startSec / durationSec) * 100
        const width = (range.spanSec / durationSec) * 100
        const name = (product.description || product.headline || 'Produk').trim()
        return (
          <div
            key={product.id}
            className={`pointer-events-none absolute top-0.5 bottom-0.5 flex min-w-0 items-center gap-1.5 overflow-hidden rounded-md bg-muted pr-6 ${range.index === 0 ? 'pl-0' : 'pl-4'}`}
            style={{ left: `calc(${left}% + 1px)`, width: `calc(${width}% - 2px)` }}
          >
            {product.image ? (
              <img src={product.image} alt="" className="pointer-events-none size-6 shrink-0 rounded object-cover" />
            ) : (
              <span className="pointer-events-none size-6 shrink-0 rounded bg-border" />
            )}
            <span className="pointer-events-none min-w-0 truncate text-[11px] font-medium leading-none text-foreground/80">
              {name}
            </span>
            <span className="pointer-events-none ml-auto shrink-0 rounded bg-background/70 px-1 text-[10px] font-semibold tabular-nums leading-none text-muted-foreground">
              {range.spanSec.toFixed(1)}s
            </span>
            {range.index > 0 && (
              <button
                type="button"
                aria-label="Geser awal produk"
                className="pointer-events-auto group/handle absolute inset-y-1 left-0 z-[6] w-3 cursor-ew-resize touch-none border-0 bg-transparent p-0"
                onPointerDown={(event) => handleHoldPointerDown(event, range.index, 'start')}
              >
                <span className="absolute left-1/2 top-1/2 h-4/5 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-neutral-500 group-hover/handle:bg-neutral-600" />
              </button>
            )}
            {range.index < products.length - 1 && (
              <button
                type="button"
                aria-label="Geser akhir produk"
                className="pointer-events-auto group/handle absolute inset-y-1 right-0 z-[6] w-3 cursor-ew-resize touch-none border-0 bg-transparent p-0"
                onPointerDown={(event) => handleHoldPointerDown(event, range.index, 'end')}
              >
                <span className="absolute left-1/2 top-1/2 h-4/5 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-neutral-500 group-hover/handle:bg-neutral-600" />
              </button>
            )}
          </div>
        )
      })}
      {xfadeRanges.map((range) => {
        if (range.spanSec <= 0) return null
        const left = (range.startSec / durationSec) * 100
        const width = (range.spanSec / durationSec) * 100
        const label = `${range.spanSec.toFixed(1)}s`
        const wide = width >= 4
        return (
          <div key={`xfade-${products[range.index]?.id ?? range.index}`}>
            <div
              className="absolute top-0.5 bottom-0.5 z-[5] overflow-hidden rounded-md"
              style={{
                left: `clamp(0.25rem, ${left + width / 2}%, calc(100% - 0.25rem))`,
                width: `max(${width}%, 0.25rem)`,
                transform: 'translateX(-50%)',
              }}
              title={`Transisi ${label}`}
            >
              <DropdownMenu
                open={xfadeMenuIndex === range.index}
                onOpenChange={(open) => setXfadeMenuIndex(open ? range.index : null)}
              >
                <DropdownMenuTrigger
                  className="pointer-events-auto flex size-full items-center justify-center rounded-md border-0 px-0.5 text-[10px] font-semibold tabular-nums outline-none bg-sky-500/30 text-sky-800 hover:bg-sky-500/40"
                  aria-label={`Durasi transisi ${label}`}
                  onPointerDown={(event) => event.stopPropagation()}
                >
                    <span className={wide ? '' : 'sr-only'}>{label}</span>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="center" side="top" sideOffset={6} className="w-24 min-w-24 p-1 text-[11px]">
                    <p className="mb-1 px-1 text-[10px] font-medium text-muted-foreground">Transisi</p>
                    {XFADE_PRESETS_SEC.map((sec) => {
                      const current = products[range.index]?.transitionSec ?? DEFAULT_XFADE_SEC
                      const selected = Math.abs(current - sec) < 0.05
                      return (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => applyXfadeSec(range.index, sec)}
                          className={`w-full rounded-md px-2 py-1 text-[11px] font-medium tabular-nums ${
                            selected
                              ? 'bg-primary text-primary-foreground'
                              : 'text-foreground hover:bg-muted'
                          }`}
                        >
                          {sec}s
                        </button>
                      )
                    })}
                  </DropdownMenuContent>
                </DropdownMenu>
            </div>
          </div>
        )
      })}
    </>
  )

  return (
    <footer
      ref={footerRef}
      className="relative flex shrink-0 flex-col overflow-hidden rounded-lg bg-card select-none"
    >
      <button
        type="button"
        aria-label="Resize timeline"
        onPointerDown={handleResizePointerDown}
        className="absolute inset-x-0 top-0 z-30 flex h-2.5 touch-none cursor-ns-resize items-center justify-center border-0 bg-transparent p-0"
      >
        <span className="h-1 w-10 rounded-full bg-border/80" />
      </button>
      <div className="flex min-h-0 items-start">
      <div
        className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
        style={{
          height: isCollapsed ? 0 : panelHeight,
          transition: isResizing || !hasHydrated ? undefined : 'height 300ms ease-out',
        }}
      >
        <div
          ref={clipRangeRef}
          className="pointer-events-none absolute inset-y-0 z-20"
          style={{ left: '17rem', right: '0.5rem' }}
        >
          <div
            className="pointer-events-auto absolute inset-x-0 top-0 z-[5] h-7 cursor-ew-resize"
            onPointerDown={handleScrubPointerDown}
          >
            <TimelineRuler durationSec={durationSec} />
          </div>
          <div className="absolute top-0 bottom-0 z-10" style={{ left: `${progressPercent}%` }}>
            <button
              type="button"
              aria-label="Playhead"
              onPointerDown={handleScrubPointerDown}
              className="absolute top-1 left-0 z-10 flex h-5 w-1.5 -translate-x-1/2 cursor-ew-resize items-stretch border-0 bg-transparent p-0"
            >
              <span className="block h-full w-full rounded-[1px] bg-sky-500" />
            </button>
            <div className="absolute top-6 bottom-0 left-0 w-px -translate-x-1/2 bg-sky-500" />
          </div>
        </div>

      <div className="flex h-8 shrink-0 items-center justify-between gap-2 px-3 py-0.5 mb-1">
        <div className="flex items-center gap-2">
          <div ref={addMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setAddOpen((open) => !open)}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-border/60 bg-muted/50 px-2 text-[11px] font-medium text-foreground hover:bg-muted"
            >
              <Plus className="size-3.5" />
              Add item
            </button>
            {addOpen && (
              <div className="absolute left-0 top-8 z-30 w-36 overflow-hidden rounded-md border border-border/60 bg-white py-1 shadow-md">
                <button
                  type="button"
                  onClick={() => addItem('text')}
                  className="flex w-full items-center gap-2 px-2 py-1.5 text-left text-[11px] hover:bg-muted"
                >
                  <TextT className="size-3.5" /> Text
                </button>
                <button
                  type="button"
                  onClick={() => addItem('image')}
                  className="flex w-full items-center gap-2 px-2 py-1.5 text-left text-[11px] hover:bg-muted"
                >
                  <ImageIcon className="size-3.5" /> Image
                </button>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setProductClipOnly((prev) => !prev)}
            className={`inline-flex h-7 items-center rounded-md border border-border/60 px-2 text-[11px] font-medium transition-colors ${
              productClipOnly
                ? 'bg-white text-foreground shadow-xs'
                : 'bg-muted/50 text-foreground hover:bg-muted'
            }`}
            aria-pressed={productClipOnly}
          >
            {productClipOnly ? 'Produk' : 'Item'}
          </button>
          <button
            type="button"
            onClick={() => {
              flipFirstRef.current = snapshotLayoutRows(frameRef.current)
              onUpdateLayout(defaultLayoutPlacement())
            }}
            className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Reset layout ke default"
            title="Reset layout"
          >
            <ArrowClockwise className="size-3.5" />
          </button>
        </div>
      </div>

        <div
          ref={frameRef}
          onPointerMove={handleLayoutPointerMove}
          onPointerUp={handleLayoutPointerUp}
          onPointerCancel={handleLayoutPointerUp}
          onLostPointerCapture={handleLayoutPointerUp}
          className="min-h-0 flex-1 overflow-y-auto [overflow-anchor:none]"
        >
        {!productClipOnly && (
          <div className="relative mx-2 mb-1.5 flex overflow-hidden rounded-lg border border-border/50">
            <div className="flex w-14 shrink-0 items-center justify-center border-r border-border/40 bg-muted/50 px-0.5 py-1">
              <span className="text-center text-[8px] font-semibold uppercase leading-tight tracking-wide text-muted-foreground">
                Produk
              </span>
            </div>
            <div className="flex min-w-0 flex-1">
              <div className="w-52 shrink-0 border-r border-border/30" />
              <div className="relative h-8 min-w-0 flex-1">
                {productTrack()}
              </div>
            </div>
          </div>
        )}
        <div className="relative min-h-0 flex-1 flex flex-col">
          {LAYOUT_ZONES.map((zone) => {
          const items = itemsInZone(layoutConfig, zone.id)
          return (
            <div
              key={zone.id}
              data-layout-zone={zone.id}
              className="relative mx-2 mb-1.5 flex overflow-hidden rounded-lg border border-border/50 last:mb-2"
            >
              <div className="flex w-14 shrink-0 items-center justify-center border-r border-border/40 bg-muted/50 px-0.5 py-1">
                <span className="text-center text-[8px] font-semibold uppercase leading-tight tracking-wide text-muted-foreground">
                  {zone.label}
                </span>
              </div>
              <div data-layout-list className="relative min-w-0 min-h-0 flex-1 divide-y divide-border/30">
                {items.map((item) => {
                  const Icon = kindIcon(item.kind)
                  const active = selectedId === item.id
                  return (
                    <div
                      key={item.id}
                      data-layout-row={item.id}
                      onClick={() => selectTimelineItem(item.id)}
                      className={`flex h-5 items-center ${
                        draggedLayoutItem === item.id
                          ? 'bg-sky-50'
                          : active
                            ? 'bg-sky-50/80'
                            : 'hover:bg-muted/40'
                      }`}
                    >
                      <div className="flex w-52 shrink-0 items-center gap-0.5 px-1.5">
                        <button
                          type="button"
                          onPointerDown={(event) => handleLayoutPointerDown(event, item.id)}
                          className={`inline-flex size-5 shrink-0 touch-none items-center justify-center rounded-sm text-foreground ${
                            draggedLayoutItem === item.id ? 'cursor-grabbing' : 'cursor-grab'
                          }`}
                          aria-label={`Drag ${item.label}`}
                        >
                          <DotsSixVertical className="size-3.5" weight="bold" />
                        </button>
                        <Icon className="size-3.5 shrink-0 text-muted-foreground" />
                        <div
                          className="flex min-w-0 flex-1 items-center"
                          onClick={() => selectTimelineItem(item.id)}
                        >
                          <LayoutRowEditor
                            itemId={item.id}
                            kind={item.kind}
                            label={item.label}
                            layoutConfig={layoutConfig}
                            onUpdateLayout={onUpdateLayout}
                            products={products}
                            onUpdateProduct={onUpdateProduct}
                            openCopyId={openCopyId}
                            onToggleCopy={toggleCopy}
                            openExtraId={openExtraId}
                            onToggleExtra={toggleExtra}
                            onFocusCopy={setFocusedCopyId}
                          />
                        </div>
                        <button
                          type="button"
                          onPointerDown={(event) => event.stopPropagation()}
                          onClick={() => hideLayoutItem(item.id)}
                          className={`inline-flex size-5 shrink-0 items-center justify-center rounded-sm ${
                            item.hidden ? 'text-rose-400' : 'text-muted-foreground hover:text-foreground'
                          }`}
                          aria-label={item.hidden ? `Tampilkan ${item.label}` : `Sembunyikan ${item.label}`}
                        >
                          {item.hidden ? <EyeSlash className="size-3.5" /> : <Eye className="size-3.5" />}
                        </button>
                        {(item.kind === 'text' || item.kind === 'image') && (
                          <button
                            type="button"
                            onPointerDown={(event) => event.stopPropagation()}
                            onClick={() => deleteItem(item.id)}
                            className="inline-flex size-5 shrink-0 items-center justify-center rounded-sm text-muted-foreground hover:text-rose-500"
                            aria-label={`Hapus ${item.label}`}
                          >
                            <Trash className="size-3.5" />
                          </button>
                        )}
                      </div>
                      <div
                        className="relative min-h-6 min-w-0 flex-1 px-2 py-0.5"
                        onClick={
                          productClipOnly
                            ? undefined
                            : (event) => {
                                event.stopPropagation()
                                const el = clipRangeRef.current
                                if (!el) return
                                const rect = el.getBoundingClientRect()
                                if (rect.width <= 0) return
                                const percent = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width))
                                onSeek(percent * durationSec)
                                selectTimelineItem(item.id)
                              }
                        }
                      >
                        {!productClipOnly && (
                          <div
                            className={`absolute inset-y-1 left-0 right-0 rounded-md ${
                              active ? 'bg-sky-400' : 'bg-muted-foreground/20'
                            } ${item.hidden ? 'opacity-40' : ''}`}
                          >
                            <span className="absolute inset-y-0.5 left-0.5 w-0.5 rounded-full bg-white/80" />
                            <span className="absolute inset-y-0.5 right-0.5 w-0.5 rounded-full bg-white/80" />
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
                {items.length === 0 && (
                  <div className="flex h-6 items-center px-3 text-[11px] text-muted-foreground/70">Drop here</div>
                )}
              </div>
            </div>
          )
        })}
        {productClipOnly && (
          <div className="pointer-events-none absolute left-[17rem] right-2 top-0 bottom-2 z-10">
            {productTrack()}
          </div>
        )}
        </div>
        </div>
      </div>
      <div className="flex w-14 shrink-0 flex-col items-stretch gap-1.5 border-l border-border/50 px-1 py-2">
        <button
          type="button"
          onClick={() => setIsCollapsed((prev) => !prev)}
          className="inline-flex h-6 w-full items-center justify-center gap-0.5 rounded-md border border-border/60 bg-muted/50 px-1 text-[10px] font-semibold tabular-nums text-foreground outline-none hover:bg-muted"
          aria-label={isCollapsed ? 'Buka timeline' : 'Tutup timeline'}
          aria-expanded={!isCollapsed}
        >
          {isCollapsed ? (
            <CaretUp className="size-2.5 text-muted-foreground" />
          ) : (
            <CaretDown className="size-2.5 text-muted-foreground" />
          )}
        </button>
        <DropdownMenu
          open={durationMenuOpen}
          onOpenChange={(open) => {
            setDurationMenuOpen(open)
            if (open) setDurationDraft(String(durationSec))
          }}
        >
          <DropdownMenuTrigger
            className="inline-flex h-8 w-full items-center justify-center gap-0.5 rounded-md border border-border/60 bg-muted/50 px-1 text-[10px] font-semibold tabular-nums text-foreground outline-none hover:bg-muted"
            aria-label="Pilih durasi"
          >
            {durationSec}s
            <CaretDown className="size-2.5 text-muted-foreground" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="left" sideOffset={8} className="w-24 min-w-24 p-1 text-[11px]">
            <p className="mb-1 px-1 text-[10px] font-medium text-muted-foreground">Durasi</p>
            <div className="flex flex-col gap-px">
              {DURATION_PRESETS_SEC.map((sec) => {
                const selected = durationSec === sec
                return (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => {
                      onDurationChange(sec)
                      setDurationDraft(String(sec))
                      setDurationMenuOpen(false)
                    }}
                    className={`w-full rounded-md px-2 py-1 text-[11px] font-medium tabular-nums transition-colors ${
                      selected
                        ? 'bg-primary text-primary-foreground'
                        : 'text-foreground hover:bg-muted'
                    }`}
                  >
                    {sec}s
                  </button>
                )
              })}
            </div>
            <div
              className="mt-1.5 border-t border-border/50 pt-1.5"
              onPointerDown={(event) => event.stopPropagation()}
            >
              <div className="flex items-center gap-1 rounded-md border border-border bg-background px-1.5">
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  aria-label="Durasi custom (detik)"
                  value={durationDraft}
                  onChange={(event) => {
                    const digits = event.target.value.replace(/[^\d]/g, '').slice(0, 2)
                    setDurationDraft(digits)
                    const parsed = Number.parseInt(digits, 10)
                    if (Number.isFinite(parsed) && parsed >= MIN_DURATION_SEC) {
                      onDurationChange(clampDurationSec(parsed))
                    }
                  }}
                  onBlur={() => commitDuration(durationDraft)}
                  onKeyDown={(event) => {
                    event.stopPropagation()
                    if (event.key === 'Enter') {
                      commitDuration(durationDraft)
                      setDurationMenuOpen(false)
                    }
                  }}
                  className="h-7 min-w-0 flex-1 bg-transparent text-center text-[11px] font-medium tabular-nums outline-none"
                />
                <span className="text-[10px] font-semibold text-muted-foreground">s</span>
              </div>
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
        <p className="text-center text-[8px] font-medium uppercase tracking-wide text-muted-foreground">FPS</p>
        <div className="flex flex-col gap-0.5 rounded-md border border-border/60 bg-muted/50 p-0.5">
          {PREVIEW_FPS_OPTIONS.map((fps) => (
            <button
              key={fps}
              type="button"
              onClick={() => onPreviewFpsChange(fps)}
              className={`rounded px-1 py-1 text-[9px] font-semibold tabular-nums transition-all ${
                previewFps === fps
                  ? 'bg-white text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {fps}
            </button>
          ))}
        </div>
      </div>
      </div>
    </footer>
  )
}
