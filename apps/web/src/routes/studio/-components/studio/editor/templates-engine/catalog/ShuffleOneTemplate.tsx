import { useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { Plus } from '@phosphor-icons/react'
import { copyFlexJustify, copyStyleToCss, copyTypeOverrideCss, formatCopyText, resolveButtonFill, resolveCopyStyle } from '../copy-style'
import { BadgeIconMark, resolveBadgeLook } from '../badge'
import { BadgeShapeFrame } from '../badge-shapes'
import {
  cardTopCountAfterMove,
  getItemZone,
  getLayoutNode,
  isCardFooterItem,
  isCardPhotoOverlay,
  itemsInZone,
  moveLayoutItem,
  resolveCardTopCount,
  shouldShowBrandLogo,
  zoneIndexFromVisibleInsert,
} from '../layout-items'
import type {
  CanvasZone,
  CopyItemId,
  LayoutItemId,
  ProductBadge,
  ProductItemData,
  TemplateElementLayout,
  TemplateProps,
} from '../types'
import { CanvasItemFrame } from '../../copy/CanvasItemFrame'

const DEFAULT_PRODUCTS: ProductItemData[] = [
  {
    id: 'p1',
    headline: 'WHAT HAPPENED TO GOD',
    description: '"Mazisme" Beanie',
    image: 'https://images.unsplash.com/photo-1576871337632-b9aef4c17ab9?w=400&q=80',
  },
  {
    id: 'p2',
    headline: 'NIKE',
    description: 'Air Max 95 OG - Black/Neon',
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&q=80',
  },
  {
    id: 'p3',
    headline: 'UNDERCOVER',
    description: 'Life Crisis Teddy Plush',
    image: 'https://images.unsplash.com/photo-1559563458-527698bf5295?w=400&q=80',
  },
]

const DEFAULT_LAYOUT: TemplateElementLayout = {
  slots: {
    title: 'header',
    logo: 'footer',
    product_info: 'product_card',
    clipart_badge: 'product_card',
    cta: 'product_card',
  },
  clipartBadge: 'none',
  customTitleText: 'Headline',
  customBrandText: 'COMPLEX',
  ctaText: 'Shop Now',
  brandMarkMode: 'text',
  cardPreset: 'full_image',
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

type PlaceSide = 'left' | 'center' | 'right'
type PlaceTarget = 'header' | 'footer' | 'card_photo' | 'card_footer'

function placementStyleId(id: LayoutItemId) {
  return id === 'product_info' ? 'product_headline' : id
}

type CanvasDrag = {
  enabled: boolean
  draggingId: string | null
  hotZone: CanvasZone | null
  hotPlacement: PlaceSide | null
  hotStackRow: number | null
  hotLaneRows: number
  hotPlaceTarget: PlaceTarget | null
  onItemPointerDown: (event: ReactPointerEvent, id: LayoutItemId) => void
}

function CanvasItem({
  id,
  drag,
  layout,
  className = '',
  children,
  onUpdateLayout,
  onUpdateProduct,
  products,
  highlightedCopyId,
}: {
  id: LayoutItemId
  drag: CanvasDrag
  layout?: TemplateElementLayout
  className?: string
  children: ReactNode
  onUpdateLayout?: TemplateProps['onUpdateLayout']
  onUpdateProduct?: TemplateProps['onUpdateProduct']
  products?: ProductItemData[]
  highlightedCopyId?: CopyItemId | null
}) {
  const style = resolveCopyStyle(placementStyleId(id), layout)
  const justify = copyFlexJustify(style.align)
  const fill = style.colSpan === 3
  return (
    <div
      data-canvas-item={id}
      onPointerDown={drag.enabled ? (event) => drag.onItemPointerDown(event, id) : undefined}
      className={`relative z-[11] flex w-full min-w-0 max-w-full ${justify} ${className} ${
        drag.enabled ? 'cursor-grab' : ''
      } ${drag.draggingId === id ? 'opacity-40' : ''}`}
    >
      <CanvasItemFrame
        itemId={id}
        layout={layout}
        fill={fill}
        onUpdateLayout={drag.enabled ? onUpdateLayout : undefined}
        onUpdateProduct={drag.enabled ? onUpdateProduct : undefined}
        products={products}
        highlightedCopyId={highlightedCopyId}
        quiet={Boolean(drag.draggingId)}
      >
        {children}
      </CanvasItemFrame>
    </div>
  )
}

function zoneTone(dragging: boolean, hot: boolean) {
  if (!dragging) return ''
  return hot
    ? 'outline outline-2 outline-sky-400 outline-offset-[-2px] bg-sky-400/15'
    : 'outline outline-2 outline-dashed outline-white/35 outline-offset-[-2px] bg-white/5'
}

function dragSlotRing(on: boolean, tone: 'light' | 'dark') {
  if (!on) return ''
  return tone === 'dark'
    ? 'rounded-md outline outline-1 outline-dashed outline-black/25'
    : 'rounded-md outline outline-1 outline-dashed outline-white/45'
}

function stackRowOf(id: LayoutItemId, layout?: TemplateElementLayout) {
  const n = layout?.copyStyles?.[placementStyleId(id)]?.stackRow
  return typeof n === 'number' && n > 0 ? Math.floor(n) : 0
}

function colStart(place: PlaceSide, span: 1 | 2 | 3) {
  if (span === 3) return 1
  if (place === 'left') return 1
  if (place === 'right') return span === 2 ? 2 : 3
  return span === 2 ? 1 : 2
}

function itemTrack(id: LayoutItemId, layout?: TemplateElementLayout) {
  const style = resolveCopyStyle(placementStyleId(id), layout)
  const place = style.placement === 'right' || style.placement === 'center' ? style.placement : 'left'
  const span = style.colSpan === 1 || style.colSpan === 3 ? style.colSpan : 2
  return { place, span, start: colStart(place, span), prefer: stackRowOf(id, layout) }
}

function packRows(ids: LayoutItemId[], layout?: TemplateElementLayout, exclude?: string | null) {
  const used: boolean[][] = []
  const rowOf = new Map<LayoutItemId, number>()
  for (const id of ids) {
    if (id === exclude) continue
    const { start, span, prefer } = itemTrack(id, layout)
    let row = prefer
    while (true) {
      const cells = used[row] ?? (used[row] = [false, false, false])
      let blocked = false
      for (let col = start; col < start + span; col++) {
        if (cells[col - 1]) blocked = true
      }
      if (!blocked) break
      row += 1
    }
    const cells = used[row] ?? (used[row] = [false, false, false])
    for (let col = start; col < start + span; col++) cells[col - 1] = true
    rowOf.set(id, row)
  }
  return rowOf
}

function occupiedStackRows(ids: LayoutItemId[], layout?: TemplateElementLayout, exclude?: string | null) {
  const packed = packRows(ids, layout, exclude)
  let max = 0
  for (const row of packed.values()) max = Math.max(max, row)
  return packed.size ? max + 1 : 1
}

function stackHint(occupied: number, t: number) {
  const grow = t >= occupied / (occupied + 1)
  const count = occupied + (grow ? 1 : 0)
  return { count, row: Math.min(count - 1, Math.floor(t * count)) }
}

function PlaceLanes({
  show,
  active,
  activeRow,
  rowCount,
  lit,
  tone,
}: {
  show: boolean
  active: PlaceSide | null
  activeRow: number | null
  rowCount: number
  lit: boolean
  tone: 'light' | 'dark'
}) {
  if (!show) return null
  const idle = tone === 'dark' ? 'border-black/25' : 'border-white/40'
  const hot = 'border-sky-400 bg-sky-400/20'
  const rows = Math.max(1, rowCount)
  const cols: PlaceSide[] = ['left', 'center', 'right']
  return (
    <div
      className="pointer-events-none absolute inset-0 z-10 grid grid-cols-3 gap-1 p-0.5"
      style={{ gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: rows }, (_, row) =>
        cols.map((col) => (
          <span
            key={`${row}-${col}`}
            aria-hidden
            className={`min-h-0 min-w-0 rounded-md border border-dashed ${
              lit && active === col && activeRow === row ? hot : idle
            }`}
          />
        )),
      )}
    </div>
  )
}

function laneFromX(rect: DOMRect, x: number): PlaceSide {
  const t = (x - rect.left) / Math.max(1, rect.width)
  if (t < 1 / 3) return 'left'
  if (t < 2 / 3) return 'center'
  return 'right'
}

function gridTrack(place: PlaceSide, span: 1 | 2 | 3) {
  if (span === 3) return '1 / 4'
  if (place === 'left') return span === 2 ? '1 / 3' : '1 / 2'
  if (place === 'right') return span === 2 ? '2 / 4' : '3 / 4'
  return span === 2 ? '1 / 3' : '2 / 3'
}

function PlaceColumns({
  ids,
  layout,
  render,
  className = '',
}: {
  ids: LayoutItemId[]
  layout?: TemplateElementLayout
  render: (id: LayoutItemId) => ReactNode
  className?: string
}) {
  if (ids.length <= 1) {
    return (
      <div className={`relative z-[11] flex w-full min-w-0 flex-col gap-1 ${className}`}>
        {ids.map(render)}
      </div>
    )
  }
  const packed = packRows(ids, layout)
  const rows = occupiedStackRows(ids, layout)
  return (
    <div
      className={`relative z-[11] grid w-full grid-cols-3 items-center gap-1 ${className}`}
      style={{ gridTemplateRows: `repeat(${rows}, auto)` }}
    >
      {ids.map((id) => {
        const { place, span } = itemTrack(id, layout)
        const row = (packed.get(id) ?? 0) + 1
        return (
          <div
            key={id}
            className="min-h-0 min-w-0"
            style={{ gridColumn: gridTrack(place, span), gridRow: `${row} / ${row + 1}` }}
          >
            {render(id)}
          </div>
        )
      })}
    </div>
  )
}

function idsForPlaceTarget(layout: TemplateElementLayout, target: PlaceTarget): LayoutItemId[] {
  if (target === 'header') return itemsInZone(layout, 'header').filter((item) => !item.hidden).map((item) => item.id)
  if (target === 'footer') return itemsInZone(layout, 'footer').filter((item) => !item.hidden).map((item) => item.id)
  const cardIds = itemsInZone(layout, 'product_card').filter((item) => !item.hidden).map((item) => item.id)
  const { top, bottom } = splitCardItems(cardIds, layout)
  return target === 'card_footer' ? bottom : top
}

function useCanvasLayoutDrag(
  layout: TemplateElementLayout,
  onUpdateLayout?: (patch: Partial<TemplateElementLayout>) => void,
) {
  const rootRef = useRef<HTMLDivElement>(null)
  const layoutRef = useRef(layout)
  layoutRef.current = layout
  const startRef = useRef<{ id: LayoutItemId; x: number; y: number } | null>(null)
  const draggingRef = useRef<LayoutItemId | null>(null)
  const [draggingId, setDraggingId] = useState<LayoutItemId | null>(null)
  const [hotZone, setHotZone] = useState<CanvasZone | null>(null)
  const [hotPlacement, setHotPlacement] = useState<PlaceSide | null>(null)
  const [hotStackRow, setHotStackRow] = useState<number | null>(null)
  const [hotLaneRows, setHotLaneRows] = useState(1)
  const [hotPlaceTarget, setHotPlaceTarget] = useState<PlaceTarget | null>(null)

  const zoneAtPoint = (x: number, y: number): CanvasZone | null => {
    const zones = Array.from(rootRef.current?.querySelectorAll<HTMLElement>('[data-canvas-zone]') ?? [])
    const hit = [...zones].reverse().find((zone) => {
      const rect = zone.getBoundingClientRect()
      return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom
    })
    return (hit?.dataset.canvasZone as CanvasZone) || null
  }

  const placeHitAtPoint = (
    x: number,
    y: number,
  ): { rect: DOMRect; target: PlaceTarget } | null => {
    const root = rootRef.current
    const zone = zoneAtPoint(x, y)
    if (!root || !zone) return null
    if (zone === 'header' || zone === 'footer') {
      const el = root.querySelector<HTMLElement>(`[data-canvas-zone="${zone}"]`)
      const rect = el?.getBoundingClientRect()
      return rect ? { rect, target: zone } : null
    }
    const card = root.querySelector<HTMLElement>('[data-canvas-center]')
    const footer = card?.querySelector<HTMLElement>('[data-card-footer]')
    const photo = card?.querySelector<HTMLElement>('[data-canvas-photo]')
    const hit = [footer, photo].find((el) => {
      if (!el) return false
      const r = el.getBoundingClientRect()
      return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom
    })
    if (hit) {
      return {
        rect: hit.getBoundingClientRect(),
        target: hit === footer ? 'card_footer' : 'card_photo',
      }
    }
    const rect = (photo ?? footer ?? card)?.getBoundingClientRect()
    return rect ? { rect, target: 'card_photo' } : null
  }

  const dropIndex = (zone: CanvasZone, y: number, draggedId: LayoutItemId) => {
    const root = rootRef.current
    const layout = layoutRef.current
    const all = itemsInZone(layout, zone).filter((item) => item.id !== draggedId)

    if (zone === 'product_card') {
      const cardIds = visibleZoneItems(layout, 'product_card').map((item) => item.id)
      const topCount = resolveCardTopCount(cardIds, layout)
      const fromIndex = cardIds.indexOf(draggedId)
      const wasInTop = fromIndex !== -1 && fromIndex < topCount
      const remaining = cardIds.filter((id) => id !== draggedId)
      const remainingTop = wasInTop ? topCount - 1 : Math.min(topCount, remaining.length)
      const scope = root?.querySelector('[data-canvas-center]')
      const seen = new Set<string>()
      let passedPhoto = false
      for (const el of Array.from(
        scope?.querySelectorAll<HTMLElement>('[data-canvas-item], [data-canvas-photo]') ?? [],
      )) {
        if (el.hasAttribute('data-canvas-photo')) {
          const rect = el.getBoundingClientRect()
          if (y < rect.top + rect.height / 2) {
            return { index: remainingTop, cardTopCount: remainingTop + 1 }
          }
          passedPhoto = true
          continue
        }
        const id = el.dataset.canvasItem
        if (!id || id === draggedId || seen.has(id)) continue
        seen.add(id)
        const rect = el.getBoundingClientRect()
        if (y < rect.top + rect.height / 2) {
          const index = remaining.findIndex((itemId) => itemId === id)
          const insertAt = index === -1 ? remaining.length : index
          return {
            index: insertAt,
            cardTopCount: passedPhoto ? remainingTop : remainingTop + 1,
          }
        }
      }
      return { index: remaining.length, cardTopCount: remainingTop }
    }

    const scope = root?.querySelector(`[data-canvas-zone="${zone}"]`)
    const seen = new Set<string>()
    for (const el of Array.from(scope?.querySelectorAll<HTMLElement>('[data-canvas-item]') ?? [])) {
      const id = el.dataset.canvasItem
      if (!id || id === draggedId || seen.has(id)) continue
      seen.add(id)
      const rect = el.getBoundingClientRect()
      if (y < rect.top + rect.height / 2) {
        const index = all.findIndex((item) => item.id === id)
        const insertAt = index === -1 ? all.length : index
        return {
          index: insertAt,
          cardTopCount: cardTopCountAfterMove(layout, draggedId, zone, insertAt),
        }
      }
    }
    return {
      index: all.length,
      cardTopCount: cardTopCountAfterMove(layout, draggedId, zone, all.length),
    }
  }

  const onItemPointerDown = (event: ReactPointerEvent, id: LayoutItemId) => {
    if (!onUpdateLayout || event.button !== 0) return
    if ((event.target as HTMLElement).closest('button, input, textarea, select')) return
    event.preventDefault()
    startRef.current = { id, x: event.clientX, y: event.clientY }
    rootRef.current?.setPointerCapture(event.pointerId)
  }

  const onRootPointerMove = (event: ReactPointerEvent) => {
    const start = startRef.current
    if (!start) return
    if (!draggingRef.current) {
      if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < 6) return
      draggingRef.current = start.id
      setDraggingId(start.id)
    }
    setHotZone(zoneAtPoint(event.clientX, event.clientY))
    const hit = placeHitAtPoint(event.clientX, event.clientY)
    if (!hit) {
      setHotPlacement(null)
      setHotStackRow(null)
      setHotLaneRows(1)
      setHotPlaceTarget(null)
      return
    }
    const occupied = occupiedStackRows(
      idsForPlaceTarget(layoutRef.current, hit.target),
      layoutRef.current,
      draggingRef.current,
    )
    const t = (event.clientY - hit.rect.top) / Math.max(1, hit.rect.height)
    const hint = stackHint(occupied, t)
    setHotPlacement(laneFromX(hit.rect, event.clientX))
    setHotStackRow(hint.row)
    setHotLaneRows(hint.count)
    setHotPlaceTarget(hit.target)
  }

  const endDrag = (event: ReactPointerEvent) => {
    const draggedId = draggingRef.current
    startRef.current = null
    draggingRef.current = null
    if (rootRef.current?.hasPointerCapture(event.pointerId)) {
      rootRef.current.releasePointerCapture(event.pointerId)
    }
    if (draggedId && onUpdateLayout) {
      const zone = zoneAtPoint(event.clientX, event.clientY)
      const layout = layoutRef.current
      const hit = placeHitAtPoint(event.clientX, event.clientY)
      const placement = hit ? laneFromX(hit.rect, event.clientX) : null
      const stackRow = hit
        ? stackHint(
            occupiedStackRows(
              idsForPlaceTarget(layout, hit.target),
              layout,
              draggedId,
            ),
            (event.clientY - hit.rect.top) / Math.max(1, hit.rect.height),
          ).row
        : null
      const styleId = placementStyleId(draggedId)
      const copyStyles =
        placement || stackRow != null
          ? {
              ...layout.copyStyles,
              [styleId]: {
                ...layout.copyStyles?.[styleId],
                ...(placement ? { placement } : {}),
                ...(stackRow != null ? { stackRow } : {}),
              },
            }
          : layout.copyStyles
      if (zone) {
        const { index, cardTopCount } = dropIndex(zone, event.clientY, draggedId)
        const zoneIndex =
          zone === 'product_card'
            ? zoneIndexFromVisibleInsert(layout, zone, draggedId, index)
            : index
        onUpdateLayout({
          ...moveLayoutItem(layout, draggedId, zone, zoneIndex),
          cardTopCount,
          copyStyles,
        })
      } else if (placement || stackRow != null) {
        onUpdateLayout({ copyStyles })
      }
    }
    setDraggingId(null)
    setHotZone(null)
    setHotPlacement(null)
    setHotStackRow(null)
    setHotLaneRows(1)
    setHotPlaceTarget(null)
  }

  return {
    rootRef,
    draggingId,
    hotZone,
    drag: {
      enabled: Boolean(onUpdateLayout),
      draggingId,
      hotZone,
      hotPlacement,
      hotStackRow,
      hotLaneRows,
      hotPlaceTarget,
      onItemPointerDown,
    } satisfies CanvasDrag,
    onRootPointerMove,
    endDrag,
  }
}

export function ShuffleOneTemplate({
  products = DEFAULT_PRODUCTS,
  layoutConfig = DEFAULT_LAYOUT,
  currentTimeSec = 0,
  durationSec = 6,
  highlightedCopyId = null,
  onUpdateLayout,
  onUpdateProduct,
}: TemplateProps) {
  const activeProducts = products && products.length > 0 ? products : DEFAULT_PRODUCTS
  const total = activeProducts.length
  const layout = layoutConfig ?? DEFAULT_LAYOUT
  const canvas = useCanvasLayoutDrag(layout, onUpdateLayout)

  const rawProgress = (currentTimeSec / (durationSec || 6)) * total
  const currentStep = Math.floor(rawProgress)
  const subT = rawProgress - currentStep

  const transitionStart = 0.6
  let stepOffset = 0
  if (subT > transitionStart) {
    const normT = (subT - transitionStart) / (1 - transitionStart)
    stepOffset = easeInOutCubic(normT)
  }
  const smoothProgress = (currentStep + stepOffset) % total

  const titleText = layoutConfig?.customTitleText || 'Headline'
  const brandText = layoutConfig?.customBrandText || 'COMPLEX'
  const ctaText = layoutConfig?.ctaText ?? 'Shop Now'
  const brandLogoImage = layoutConfig?.brandLogoImage
  const showBrandLogo = layoutConfig ? shouldShowBrandLogo(layoutConfig) : false
  const zoneSpacing = layoutConfig?.zoneSpacing || 'compact'
  const headerItems = visibleZoneItems(layout, 'header')
  const footerItems = visibleZoneItems(layout, 'footer')
  const contentItems = visibleZoneItems(layout, 'product_card')

  const currentProduct = activeProducts[currentStep % total]
  const mediaCtx: MediaItemContext = {
    titleText,
    brandText,
    ctaText,
    brandLogoImage,
    showBrandLogo,
    product: currentProduct,
    layout,
  }

  return (
    <div
      ref={canvas.rootRef}
      onPointerMove={canvas.onRootPointerMove}
      onPointerUp={canvas.endDrag}
      onPointerCancel={canvas.endDrag}
      className={`relative flex size-full flex-col overflow-hidden p-6 select-none ${
        zoneSpacing === 'compact'
          ? 'justify-center gap-4'
          : 'justify-between'
      }`}
    >
      <div
        data-canvas-zone="header"
        className={`relative flex min-h-12 shrink-0 flex-col items-stretch justify-center gap-1 pt-2 transition-all ${zoneTone(Boolean(canvas.draggingId), canvas.hotZone === 'header')}`}
      >
        <PlaceLanes
          show={Boolean(canvas.draggingId)}
          active={canvas.drag.hotPlacement}
          activeRow={canvas.drag.hotStackRow}
          rowCount={
            canvas.drag.hotPlaceTarget === 'header'
              ? canvas.drag.hotLaneRows
              : occupiedStackRows(
                  headerItems.map((item) => item.id),
                  layout,
                  canvas.draggingId,
                )
          }
          lit={canvas.drag.hotPlaceTarget === 'header'}
          tone="light"
        />
        {canvas.draggingId && (
          <span className="pointer-events-none absolute left-2 top-1 text-[9px] font-semibold uppercase tracking-wider text-white/50">
            Header
          </span>
        )}
        {headerItems.length > 0 || canvas.draggingId ? (
          <PlaceColumns
            ids={headerItems.map((item) => item.id)}
            layout={layout}
            render={(id) => (
              <CanvasItem
                key={id}
                id={id}
                drag={canvas.drag}
                layout={layout}
                onUpdateLayout={onUpdateLayout}
                onUpdateProduct={onUpdateProduct}
                products={activeProducts}
                highlightedCopyId={highlightedCopyId}
              >
                <MediaZoneItem id={id} size="header" ctx={mediaCtx} />
              </CanvasItem>
            )}
          />
        ) : null}
      </div>

      <div
        data-canvas-zone="product_card"
        className={`relative flex w-full items-center justify-center overflow-visible py-2 ${
          zoneSpacing === 'compact' ? 'my-0 shrink-0' : 'my-auto'
        } ${zoneTone(Boolean(canvas.draggingId), canvas.hotZone === 'product_card')}`}
      >
        {canvas.draggingId && (
          <span className="pointer-events-none absolute left-2 top-1 z-40 text-[9px] font-semibold uppercase tracking-wider text-white/50">
            Card
          </span>
        )}
        <div className="relative flex h-[360px] w-full max-w-[270px] items-center justify-center">
          {activeProducts.map((item, idx) => {
            let diff = (idx - smoothProgress) % total
            if (diff < -total / 2) diff += total
            if (diff > total / 2) diff -= total

            let xPercent = 0
            let rotateDeg = 0
            let scale = 1
            let opacity = 1
            let zIndex = 20

            if (diff >= -1 && diff <= 0) {
              const ratio = -diff
              xPercent = -44 * ratio
              rotateDeg = -6 * ratio
              scale = 1 - 0.12 * ratio
              opacity = 1 - 0.28 * ratio
              zIndex = Math.round(30 - 18 * ratio)
            } else if (diff > 0 && diff <= 1) {
              const ratio = diff
              xPercent = 44 * ratio
              rotateDeg = 6 * ratio
              scale = 1 - 0.12 * ratio
              opacity = 1 - 0.28 * ratio
              zIndex = Math.round(30 - 14 * ratio)
            } else if (diff < -1) {
              const ratio = Math.min(1, -diff - 1)
              xPercent = -44 - 30 * ratio
              rotateDeg = -6 - 4 * ratio
              scale = Math.max(0.7, 0.88 - 0.15 * ratio)
              opacity = Math.max(0, 0.72 * (1 - ratio * 1.5))
              zIndex = 5
            } else {
              const ratio = Math.min(1, diff - 1)
              xPercent = 44 + 30 * ratio
              rotateDeg = 6 + 4 * ratio
              scale = Math.max(0.7, 0.88 - 0.15 * ratio)
              opacity = Math.max(0, 0.72 * (1 - ratio * 1.5))
              zIndex = 5
            }

            const isCenter = Math.abs(diff) < 0.25

            return (
              <div
                key={item.id || idx}
                data-canvas-center={isCenter ? '' : undefined}
                className={`absolute top-1/2 left-1/2 w-[82%] overflow-visible rounded-2xl will-change-transform ${isCenter ? '' : 'pointer-events-none'}`}
                style={{
                  transform: `translate(calc(-50% + ${xPercent}%), -50%) rotate(${rotateDeg}deg) scale(${scale})`,
                  opacity,
                  zIndex,
                  boxShadow: isCenter
                    ? '0 20px 45px rgba(0,0,0,0.65)'
                    : '0 10px 25px rgba(0,0,0,0.4)',
                }}
              >
                <ShuffleProductCard
                  item={item}
                  itemIds={contentItems.map((entry) => entry.id)}
                  titleText={titleText}
                  brandLogoImage={brandLogoImage}
                  brandText={brandText}
                  ctaText={ctaText}
                  layout={layout}
                  highlightedCopyId={highlightedCopyId}
                  onUpdateLayout={onUpdateLayout}
                  onUpdateProduct={onUpdateProduct}
                  products={activeProducts}
                  drag={isCenter ? canvas.drag : { ...canvas.drag, enabled: false }}
                />
              </div>
            )
          })}
        </div>
      </div>

      <div
        data-canvas-zone="footer"
        className={`relative flex min-h-12 shrink-0 flex-col items-stretch justify-center gap-1.5 pb-2 transition-all ${zoneTone(Boolean(canvas.draggingId), canvas.hotZone === 'footer')}`}
      >
        <PlaceLanes
          show={Boolean(canvas.draggingId)}
          active={canvas.drag.hotPlacement}
          activeRow={canvas.drag.hotStackRow}
          rowCount={
            canvas.drag.hotPlaceTarget === 'footer'
              ? canvas.drag.hotLaneRows
              : occupiedStackRows(
                  footerItems.map((item) => item.id),
                  layout,
                  canvas.draggingId,
                )
          }
          lit={canvas.drag.hotPlaceTarget === 'footer'}
          tone="light"
        />
        {canvas.draggingId && (
          <span className="pointer-events-none absolute left-2 top-1 text-[9px] font-semibold uppercase tracking-wider text-white/50">
            Footer
          </span>
        )}
        {footerItems.length > 0 || canvas.draggingId ? (
          <PlaceColumns
            ids={footerItems.map((item) => item.id)}
            layout={layout}
            render={(id) => (
              <CanvasItem
                key={id}
                id={id}
                drag={canvas.drag}
                layout={layout}
                onUpdateLayout={onUpdateLayout}
                onUpdateProduct={onUpdateProduct}
                products={activeProducts}
                highlightedCopyId={highlightedCopyId}
              >
                <MediaZoneItem id={id} size="footer" ctx={mediaCtx} />
              </CanvasItem>
            )}
          />
        ) : null}
      </div>
    </div>
  )
}

function visibleZoneItems(
  layout: TemplateElementLayout,
  zone: 'header' | 'product_card' | 'footer',
) {
  return itemsInZone(layout, zone).filter((item) => !item.hidden)
}

/** `top` overlays the photo; `bottom` is the card footer. See isCardPhotoOverlay. */
function splitCardItems(ids: LayoutItemId[], layout?: TemplateElementLayout) {
  const cut = resolveCardTopCount(ids, layout)
  const top: LayoutItemId[] = []
  const bottom: LayoutItemId[] = []
  ids.forEach((id, index) => {
    if (isCardPhotoOverlay(id, layout)) top.push(id)
    else if (isCardFooterItem(id, layout)) bottom.push(id)
    else if (index < cut) top.push(id)
    else bottom.push(id)
  })
  return { top, bottom }
}

type MediaItemContext = {
  titleText: string
  brandText: string
  ctaText: string
  brandLogoImage?: string
  showBrandLogo: boolean
  product?: ProductItemData
  layout?: TemplateElementLayout
}

function BrandMark({
  ctx,
  size,
}: {
  ctx: MediaItemContext
  size: 'header' | 'footer' | 'card'
}) {
  const copy = resolveCopyStyle('logo', ctx.layout)
  const css = copyStyleToCss(copy)
  const label = formatCopyText(ctx.brandText?.trim() || 'Logo', copy.textCase)
  const src = ctx.showBrandLogo ? ctx.brandLogoImage : undefined
  if (size === 'card') {
    return (
      <span className="inline-flex min-h-8 min-w-[2.75rem] shrink-0 items-center justify-center rounded-md bg-white px-1.5 shadow-md">
        {src ? (
          <img src={src} alt={label} className="h-6 w-auto max-w-[5.5rem] object-contain" />
        ) : (
          <span style={css}>{label}</span>
        )}
      </span>
    )
  }
  if (src) {
    return (
      <img src={src} alt={label} className="h-8 w-auto max-w-[140px] object-contain drop-shadow-md" />
    )
  }
  if (size === 'header') {
    return (
      <span className="inline-block rounded bg-white px-2 py-0.5" style={css}>
        {label}
      </span>
    )
  }
  return (
    <div className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-4 py-1.5 shadow-sm backdrop-blur-xs">
      <span style={css}>{label}</span>
    </div>
  )
}

function ProductInfoBlock({
  product,
  tone,
  layout,
}: {
  product?: ProductItemData
  tone: 'media' | 'card'
  layout?: TemplateElementLayout
}) {
  const headlineCss = copyTypeOverrideCss('product_headline', layout)
  const descCss = copyTypeOverrideCss('product_desc', layout)
  const align = resolveCopyStyle('product_headline', layout).align
  if (tone === 'card') {
    const headline = headlineCss?.color === '#FFFFFF' ? { ...headlineCss, color: '#111111' } : headlineCss
    const desc = descCss?.color === '#FFFFFF' ? { ...descCss, color: '#525252' } : descCss
    return (
      <div className="max-w-full min-w-0 pr-1" style={{ textAlign: align === 'auto' ? undefined : align }}>
        <p className="whitespace-normal text-[11px] font-bold uppercase tracking-wider text-black" style={headline}>
          {product?.headline || 'BRAND'}
        </p>
        <p className="whitespace-normal text-[12px] font-medium text-neutral-600" style={desc}>
          {product?.description || 'Product Name'}
        </p>
      </div>
    )
  }
  return (
    <div className="max-w-full min-w-0" style={{ textAlign: align === 'auto' ? undefined : align }}>
      <p className="text-[16px] font-bold uppercase tracking-wider text-white drop-shadow-sm" style={headlineCss}>
        {product?.headline}
      </p>
      {product?.description && (
        <p className="text-[14px] font-medium text-white/80" style={descCss}>
          {product.description}
        </p>
      )}
    </div>
  )
}

function CustomTextNode({
  id,
  text,
  layout,
  onCard,
  size,
}: {
  id: LayoutItemId
  text: string
  layout?: TemplateElementLayout
  onCard?: boolean
  size?: 'header' | 'footer'
}) {
  const copy = resolveCopyStyle(id, layout)
  const css = copyStyleToCss(copy)
  const label = formatCopyText(text, copy.textCase)
  if (copy.display === 'button') {
    return (
      <span
        className="inline-flex max-w-full rounded-full px-3 py-1 shadow-sm"
        style={{ ...css, backgroundColor: resolveButtonFill(copy) }}
      >
        {label}
      </span>
    )
  }
  const Tag = size === 'footer' ? 'h3' : size === 'header' ? 'h2' : 'span'
  return (
    <Tag className={`max-w-full min-w-0 whitespace-normal break-words ${onCard ? '' : 'drop-shadow-sm'}`} style={css}>
      {label}
    </Tag>
  )
}

function CustomImageNode({
  src,
  size,
}: {
  src?: string
  size: 'header' | 'footer' | 'card'
}) {
  if (!src) return null
  return (
    <img
      src={src}
      alt=""
      className={
          size === 'card'
            ? 'max-h-8 max-w-[72px] object-contain drop-shadow-md'
            : 'h-8 max-w-[140px] object-contain drop-shadow-md'
      }
    />
  )
}

function MediaZoneItem({
  id,
  size,
  ctx,
}: {
  id: LayoutItemId
  size: 'header' | 'footer'
  ctx: MediaItemContext
}) {
  if (id === 'clipart_badge') {
    return <ClipartBadgeSlot product={ctx.product} layout={ctx.layout} />
  }
  if (id === 'title') {
    const copy = resolveCopyStyle('title', ctx.layout)
    const css = copyStyleToCss(copy)
    const label = formatCopyText(ctx.titleText, copy.textCase)
    const Tag = size === 'header' ? 'h2' : 'h3'
    if (copy.display === 'button') {
      return (
        <span className="inline-flex max-w-full rounded-full px-3 py-1 shadow-sm" style={{ ...css, backgroundColor: resolveButtonFill(copy) }}>
          {label}
        </span>
      )
    }
    return (
      <Tag className="max-w-full min-w-0 whitespace-normal break-words drop-shadow-sm" style={css}>
        {label}
      </Tag>
    )
  }
  if (id === 'logo') return <BrandMark ctx={ctx} size={size} />
  if (id === 'product_info') {
    return <ProductInfoBlock product={ctx.product} tone="media" layout={ctx.layout} />
  }
  if (id === 'cta') {
    return <CtaChip text={ctx.ctaText} tone="on-media" layout={ctx.layout} />
  }
  const node = getLayoutNode(ctx.layout, id)
  if (node?.kind === 'text') {
    return (
      <CustomTextNode
        id={id}
        text={node.text || ''}
        layout={ctx.layout}
        size={size}
      />
    )
  }
  if (node?.kind === 'image') {
    return <CustomImageNode src={node.imageUrl} size={size} />
  }
  return null
}

function CtaChip({
  text,
  layout,
}: {
  text: string
  tone?: 'on-media' | 'on-card'
  layout?: TemplateElementLayout
}) {
  if (!text.trim()) return null
  const copy = resolveCopyStyle('cta', layout)
  const css = copyStyleToCss(copy)
  const label = formatCopyText(text, copy.textCase)
  if (copy.display === 'text') {
    return <span className="max-w-full min-w-0 whitespace-normal break-words" style={css}>{label}</span>
  }
  return (
    <span
      className={`inline-flex max-w-full items-center justify-center rounded-full px-2 py-0.5 text-center shadow-sm ${
        copy.colSpan === 3 ? 'w-full' : ''
      }`}
      style={{ ...css, backgroundColor: resolveButtonFill(copy) }}
    >
      <span className="whitespace-normal break-words">{label}</span>
    </span>
  )
}

function activeBadge(product?: ProductItemData): ProductBadge | null {
  const badge = product?.badge
  if (!badge || badge.kind === 'none') return null
  if (badge.kind === 'custom' && !badge.text?.trim()) return null
  return badge
}

function ClipartBadgeSlot({
  product,
  layout,
}: {
  product?: ProductItemData
  layout?: TemplateElementLayout
}) {
  const badge = activeBadge(product)
  if (!badge) return null
  return <ClipartBadgeRenderer badge={badge} layout={layout} />
}

function ClipartBadgeRenderer({
  badge,
  layout,
}: {
  badge: ProductBadge
  layout?: TemplateElementLayout
}) {
  const look = resolveBadgeLook(badge)
  if (!look) return null
  const copy = resolveCopyStyle('clipart_badge', layout)
  const css = copyStyleToCss({ ...copy, color: look.color })
  const lines = formatCopyText(look.label, copy.textCase).split('\n')
  return (
    <BadgeShapeFrame shape={look.shape} fill={look.bg} color={look.color}>
      <span
        className="inline-flex flex-col items-center justify-center gap-px text-center leading-[1.05]"
        style={css}
      >
        <BadgeIconMark id={look.icon} />
        {lines.map((line, i) => (
          <span key={i} className="block whitespace-nowrap">
            {line || '\u00a0'}
          </span>
        ))}
      </span>
    </BadgeShapeFrame>
  )
}

function ShuffleProductCard({
  item,
  itemIds,
  titleText = '',
  brandLogoImage,
  brandText,
  ctaText,
  layout,
  highlightedCopyId = null,
  onUpdateLayout,
  onUpdateProduct,
  products,
  drag,
}: {
  item: ProductItemData
  itemIds: LayoutItemId[]
  titleText?: string
  brandLogoImage?: string
  brandText?: string
  ctaText?: string
  layout?: TemplateElementLayout
  highlightedCopyId?: CopyItemId | null
  onUpdateLayout?: TemplateProps['onUpdateLayout']
  onUpdateProduct?: TemplateProps['onUpdateProduct']
  products?: ProductItemData[]
  drag?: CanvasDrag
}) {
  const canvasDrag: CanvasDrag = drag ?? {
    enabled: false,
    draggingId: null,
    hotZone: null,
    hotPlacement: null,
    hotStackRow: null,
    hotLaneRows: 1,
    hotPlaceTarget: null,
    onItemPointerDown: () => {},
  }
  const { top, bottom } = splitCardItems(itemIds, layout)
  const cover = layout?.cardPreset !== 'classic'
  const dragging = Boolean(canvasDrag.draggingId)
  const slotClass = dragSlotRing(dragging, 'dark')
  const overlaySlotClass = dragSlotRing(dragging, 'light')
  const ctx: MediaItemContext = {
    titleText,
    brandText: brandText || 'Logo',
    ctaText: ctaText ?? '',
    brandLogoImage,
    showBrandLogo: layout ? shouldShowBrandLogo(layout) : Boolean(brandLogoImage),
    product: item,
    layout,
  }

  const renderCardItem = (id: LayoutItemId) => {
    if (id === 'clipart_badge') {
      return (
        <ClipartBadgeSlot product={item} layout={layout} />
      )
    }
    if (id === 'title') {
      const copy = resolveCopyStyle('title', layout)
      const css = copyStyleToCss(
        copy.display === 'button' || copy.color !== '#FFFFFF'
          ? copy
          : { ...copy, color: '#111111' },
      )
      const label = formatCopyText(titleText, copy.textCase)
      if (copy.display === 'button') {
        return (
          <span className="inline-flex rounded-full px-2 py-0.5" style={{ ...css, backgroundColor: resolveButtonFill(copy) }}>
            {label}
          </span>
        )
      }
      return <span className="max-w-full min-w-0 whitespace-normal break-words" style={css}>{label}</span>
    }
    if (id === 'logo') return <BrandMark ctx={ctx} size="card" />
    if (id === 'product_info') {
      return <ProductInfoBlock product={item} tone="card" layout={layout} />
    }
    if (id === 'cta') {
      return ctaText ? (
        <CtaChip text={ctaText} tone="on-card" layout={layout} />
      ) : (
        <button
          type="button"
          className="flex size-5 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-black"
          aria-label="Add to cart"
        >
          <Plus className="size-3" weight="bold" />
        </button>
      )
    }
    const node = getLayoutNode(layout, id)
    if (node?.kind === 'text') {
      return <CustomTextNode id={id} text={node.text || ''} layout={layout} onCard />
    }
    if (node?.kind === 'image') {
      return <CustomImageNode src={node.imageUrl} size="card" />
    }
    return null
  }

  const footerItem = (id: LayoutItemId, className: string) => (
    <CanvasItem
      key={id}
      id={id}
      drag={canvasDrag}
      layout={layout}
      onUpdateLayout={onUpdateLayout}
      onUpdateProduct={onUpdateProduct}
      products={products}
      highlightedCopyId={highlightedCopyId}
      className={className}
    >
      {renderCardItem(id)}
    </CanvasItem>
  )

  const footerShell = cover
    ? 'overflow-hidden rounded-b-2xl bg-white px-3 py-2.5 text-left'
    : 'mt-2 border-t border-neutral-100 pt-2 text-left'

  return (
    <div
      className={`relative flex aspect-[3/4] w-full flex-col overflow-visible rounded-2xl bg-white ${
        cover ? '' : 'justify-between p-3'
      }`}
    >
      {/*
        CARD STACK — do not reorder or drop z-index.
        1. Photo (z-0) fills the media well; image is clipped, overlay is not.
        2. Overlay (z-20) = splitCardItems().top — logo, badge, custom nodes ON the photo.
        3. Footer = splitCardItems().bottom — below the photo, never under it.
        Classic vs Full only changes how the photo is cropped, not this order.
        Card overflow stays visible so edit chrome can sit above an item at the card edge.
      */}
      <div
        data-canvas-photo=""
        className={
          cover
            ? 'relative isolate min-h-0 flex-1 overflow-visible rounded-t-2xl bg-neutral-100'
            : 'relative isolate flex min-h-0 flex-1 items-center justify-center overflow-visible p-1'
        }
      >
        <div
          className={
            cover
              ? `absolute inset-0 z-0 overflow-hidden ${bottom.length > 0 ? 'rounded-t-2xl' : 'rounded-2xl'}`
              : 'absolute inset-0 z-0 overflow-hidden'
          }
        >
          {item.image ? (
            <img
              src={item.image}
              alt={item.description}
              className={
                cover
                  ? 'size-full object-cover'
                  : 'size-full object-contain p-1'
              }
            />
          ) : (
            <div className="flex size-full items-center justify-center rounded-lg bg-neutral-100 text-neutral-400">
              <span className="text-xs font-semibold">No Image</span>
            </div>
          )}
        </div>
        {(dragging || top.length > 0) && (
          <div
            className={`pointer-events-none absolute z-20 min-w-0 ${
              dragging ? 'inset-0 p-2' : 'inset-x-2 top-2'
            }`}
          >
            <PlaceLanes
              show={dragging}
              active={canvasDrag.hotPlacement}
              activeRow={canvasDrag.hotStackRow}
              rowCount={
                canvasDrag.hotPlaceTarget === 'card_photo'
                  ? canvasDrag.hotLaneRows
                  : occupiedStackRows(top, layout, canvasDrag.draggingId)
              }
              lit={canvasDrag.hotPlaceTarget === 'card_photo'}
              tone="light"
            />
            <PlaceColumns
              ids={top}
              className="pointer-events-auto"
              layout={layout}
              render={(id) => (
                <CanvasItem
                  key={id}
                  id={id}
                  drag={canvasDrag}
                  layout={layout}
                  onUpdateLayout={onUpdateLayout}
                  onUpdateProduct={onUpdateProduct}
                  products={products}
                  highlightedCopyId={highlightedCopyId}
                  className={overlaySlotClass}
                >
                  {renderCardItem(id)}
                </CanvasItem>
              )}
            />
          </div>
        )}
      </div>

      {bottom.length > 0 || dragging ? (
        <div
          data-card-footer=""
          className={`relative min-h-10 shrink-0 ${
            dragging && canvasDrag.hotLaneRows > 1 && canvasDrag.hotPlaceTarget === 'card_footer'
              ? 'min-h-16'
              : ''
          } ${footerShell}`}
        >
          <PlaceLanes
            show={dragging}
            active={canvasDrag.hotPlacement}
            activeRow={canvasDrag.hotStackRow}
            rowCount={
              canvasDrag.hotPlaceTarget === 'card_footer'
                ? canvasDrag.hotLaneRows
                : occupiedStackRows(bottom, layout, canvasDrag.draggingId)
            }
            lit={canvasDrag.hotPlaceTarget === 'card_footer'}
            tone="dark"
          />
          <PlaceColumns ids={bottom} layout={layout} render={(id) => footerItem(id, slotClass)} />
        </div>
      ) : (
        !cover && <div className="h-1" />
      )}
    </div>
  )
}

export default ShuffleOneTemplate
