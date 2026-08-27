import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import {
  AlignBottom,
  AlignTop,
  ArrowClockwise,
  DotsSixVertical,
  EyeSlash,
  SlidersHorizontal,
  Square,
  X,
} from '@phosphor-icons/react'
import { AccordionSection } from '../common/AccordionSection'
import {
  defaultLayoutPlacement,
  getItemZone,
  itemsInZone,
  moveLayoutItem,
  type CanvasZone,
  type LayoutItemId,
  type TemplateElementLayout,
} from './templates-engine'

function zoneElementAtPoint(frame: HTMLElement | null, x: number, y: number) {
  if (!frame) return null
  const frameRect = frame.getBoundingClientRect()
  if (x < frameRect.left - 12 || x > frameRect.right + 12) return null

  const zones = Array.from(frame.querySelectorAll<HTMLElement>('[data-layout-zone]'))
  if (zones.length === 0) return null

  const containing = [...zones].reverse().find((zone) => {
    const rect = zone.getBoundingClientRect()
    return y >= rect.top && y <= rect.bottom
  })
  if (containing) return containing

  if (y < frameRect.top - 28 || y > frameRect.bottom + 28) return null

  let nearest = zones[0]
  let nearestDist = Infinity
  for (const zone of zones) {
    const rect = zone.getBoundingClientRect()
    const dist = y < rect.top ? rect.top - y : y > rect.bottom ? y - rect.bottom : 0
    if (dist < nearestDist) {
      nearestDist = dist
      nearest = zone
    }
  }
  return nearest
}

function snapshotLayoutRows(root: HTMLElement | null) {
  if (!root) return new Map<string, { x: number; y: number }>()
  const origin = root.getBoundingClientRect()
  return new Map(
    Array.from(root.querySelectorAll<HTMLElement>('[data-layout-row]')).map((el) => {
      const rect = el.getBoundingClientRect()
      return [
        el.dataset.layoutRow ?? '',
        { x: rect.left - origin.left, y: rect.top - origin.top },
      ]
    }),
  )
}

function animateLayoutFlip(
  root: HTMLElement | null,
  first: Map<string, { x: number; y: number }>,
  draggedId: string | null,
) {
  if (!root || first.size === 0) return
  const origin = root.getBoundingClientRect()
  for (const el of root.querySelectorAll<HTMLElement>('[data-layout-row]')) {
    const id = el.dataset.layoutRow
    if (!id) continue
    const prev = first.get(id)
    if (!prev) continue
    const next = el.getBoundingClientRect()
    const dx = prev.x - (next.left - origin.left)
    const dy = prev.y - (next.top - origin.top)
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue
    el.getAnimations().forEach((animation) => animation.cancel())
    el.animate(
      [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }],
      {
        duration: id === draggedId ? 140 : 200,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    )
  }
}

const LAYOUT_ZONES: {
  id: CanvasZone
  label: string
  icon: ReactNode
}[] = [
  { id: 'header', label: 'Header', icon: <AlignTop className="size-3.5" /> },
  { id: 'product_card', label: 'Content', icon: <Square className="size-3.5" /> },
  { id: 'footer', label: 'Footer', icon: <AlignBottom className="size-3.5" /> },
  { id: 'hidden', label: 'Hidden', icon: <EyeSlash className="size-3.5" /> },
]

export function LayoutOrganizer({
  layoutConfig,
  onUpdateLayout,
  scrollRef,
  gutterRef,
}: {
  layoutConfig: TemplateElementLayout
  onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void
  scrollRef?: RefObject<HTMLDivElement | null>
  gutterRef?: RefObject<HTMLDivElement | null>
}) {
  const [draggedLayoutItem, setDraggedLayoutItem] = useState<LayoutItemId | null>(null)
  const draggedLayoutItemRef = useRef<LayoutItemId | null>(null)
  const layoutConfigRef = useRef(layoutConfig)
  if (!draggedLayoutItemRef.current) {
    layoutConfigRef.current = layoutConfig
  }
  const layoutFrameRef = useRef<HTMLDivElement>(null)
  const layoutScrollTopRef = useRef<number | null>(null)
  const layoutFlipFirstRef = useRef<Map<string, { x: number; y: number }> | null>(null)

  useLayoutEffect(() => {
    const scroll = scrollRef?.current
    if (scroll && layoutScrollTopRef.current != null) {
      scroll.scrollTop = layoutScrollTopRef.current
      if (gutterRef?.current) {
        gutterRef.current.scrollTop = layoutScrollTopRef.current
      }
    }
    const first = layoutFlipFirstRef.current
    if (!first) return
    animateLayoutFlip(layoutFrameRef.current, first, draggedLayoutItemRef.current)
    layoutFlipFirstRef.current = null
  }, [gutterRef, layoutConfig.layoutOrder, layoutConfig.slots, scrollRef])

  const handleLayoutDragEnd = () => {
    draggedLayoutItemRef.current = null
    layoutScrollTopRef.current = null
    setDraggedLayoutItem(null)
  }

  const hideLayoutItem = (itemId: LayoutItemId) => {
    const layout = layoutConfigRef.current
    if (getItemZone(layout, itemId) === 'hidden') return
    const next = moveLayoutItem(layout, itemId, 'hidden', itemsInZone(layout, 'hidden').length)
    layoutConfigRef.current = { ...layout, ...next }
    layoutFlipFirstRef.current = snapshotLayoutRows(layoutFrameRef.current)
    onUpdateLayout(next)
  }

  const moveLayoutItemToPoint = (clientX: number, clientY: number) => {
    const itemId = draggedLayoutItemRef.current
    if (!itemId) return

    const zoneEl = zoneElementAtPoint(layoutFrameRef.current, clientX, clientY)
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
    const next = moveLayoutItem(layout, itemId, targetZone, nextIndex)
    layoutConfigRef.current = { ...layout, ...next }
    layoutFlipFirstRef.current = snapshotLayoutRows(layoutFrameRef.current)
    layoutScrollTopRef.current = scrollRef?.current?.scrollTop ?? 0
    onUpdateLayout(next)
  }

  const handleLayoutPointerDown = (e: React.PointerEvent, itemId: LayoutItemId) => {
    if (e.button !== 0) return
    e.preventDefault()
    layoutFrameRef.current?.setPointerCapture(e.pointerId)
    draggedLayoutItemRef.current = itemId
    layoutScrollTopRef.current = scrollRef?.current?.scrollTop ?? 0
    setDraggedLayoutItem(itemId)
  }

  const handleLayoutPointerMove = (e: React.PointerEvent) => {
    if (!draggedLayoutItemRef.current) return
    moveLayoutItemToPoint(e.clientX, e.clientY)
  }

  const handleLayoutPointerUp = (e: React.PointerEvent) => {
    const frame = layoutFrameRef.current
    if (frame?.hasPointerCapture(e.pointerId)) {
      frame.releasePointerCapture(e.pointerId)
    }
    handleLayoutDragEnd()
  }

  return (
    <AccordionSection title="Layout" icon={<SlidersHorizontal className="size-4" />} defaultOpen>
      <div className="space-y-2.5 pt-1">
        <div
          ref={layoutFrameRef}
          onPointerMove={handleLayoutPointerMove}
          onPointerUp={handleLayoutPointerUp}
          onPointerCancel={handleLayoutPointerUp}
          onLostPointerCapture={handleLayoutPointerUp}
          className="relative overflow-hidden rounded-lg border border-border/60 bg-white [overflow-anchor:none] select-none"
        >
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => {
              layoutFlipFirstRef.current = snapshotLayoutRows(layoutFrameRef.current)
              onUpdateLayout(defaultLayoutPlacement())
            }}
            className="group absolute right-1.5 top-1.5 z-10 inline-flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Reset layout ke default"
            title="Reset layout"
          >
            <ArrowClockwise className="size-3.5 transition-transform duration-200 group-hover:rotate-45" />
          </button>
          {LAYOUT_ZONES.map((zone) => {
            const items = itemsInZone(layoutConfig, zone.id)
            return (
              <div
                key={zone.id}
                data-layout-zone={zone.id}
                className={`p-1.5 ${zone.id === 'hidden' ? 'border-t border-border/60' : ''}`}
              >
                <div
                  className={`mb-1 flex items-center gap-1.5 px-1 py-0.5 text-[11px] font-medium text-muted-foreground ${zone.id === 'header' ? 'pr-7' : ''}`}
                >
                  {zone.icon}
                  {zone.label}
                </div>
                <div data-layout-list className="flex min-h-8 flex-col gap-1">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      data-layout-row={item.id}
                      onPointerDown={(e) => handleLayoutPointerDown(e, item.id)}
                      className={`flex min-h-8 w-full touch-none items-center gap-1.5 rounded-md bg-muted px-2 py-1.5 text-xs font-medium text-foreground ${
                        draggedLayoutItem === item.id
                          ? 'pointer-events-none cursor-grabbing bg-muted-foreground/15'
                          : 'cursor-grab hover:bg-muted-foreground/15'
                      }`}
                    >
                      <DotsSixVertical className="size-3.5 shrink-0 text-foreground/70" />
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      {zone.id !== 'hidden' && (
                        <button
                          type="button"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={() => hideLayoutItem(item.id)}
                          className="inline-flex size-6 shrink-0 items-center justify-center rounded-sm text-muted-foreground/70 transition-colors hover:bg-black/5 hover:text-foreground"
                          aria-label={`Sembunyikan ${item.label}`}
                          title="Pindahkan ke Hidden"
                        >
                          <X className="size-3" weight="bold" />
                        </button>
                      )}
                    </div>
                  ))}
                  {items.length === 0 && (
                    <div className="flex h-8 items-center px-2 text-[11px] text-muted-foreground/70">
                      Drop here
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        <div className="border-t border-border/40 pt-2.5">
          <span className="mb-1.5 block text-[11px] font-medium text-foreground">Spacing</span>
          <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-border/60 bg-muted/40 p-1">
            <button
              type="button"
              onClick={() => onUpdateLayout({ zoneSpacing: 'spread' })}
              className={`flex items-center justify-center rounded-md py-1 text-[10px] font-semibold transition-all ${
                (layoutConfig.zoneSpacing || 'spread') === 'spread'
                  ? 'bg-white text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Spread
            </button>
            <button
              type="button"
              onClick={() => onUpdateLayout({ zoneSpacing: 'compact' })}
              className={`flex items-center justify-center rounded-md py-1 text-[10px] font-semibold transition-all ${
                layoutConfig.zoneSpacing === 'compact'
                  ? 'bg-white text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Compact
            </button>
          </div>
        </div>
      </div>
    </AccordionSection>
  )
}
