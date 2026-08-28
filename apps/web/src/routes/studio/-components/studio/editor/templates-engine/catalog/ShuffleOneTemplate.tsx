import { useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { Flame, Plus, Sparkle, Tag } from '@phosphor-icons/react'
import { copyStyleToCss, copyTypeOverrideCss, formatCopyText, resolveButtonFill, resolveCopyStyle } from '../copy-style'
import {
  cardTopCountAfterMove,
  getItemZone,
  getLayoutNode,
  itemsInZone,
  moveLayoutItem,
  resolveCardTopCount,
  shouldShowBrandLogo,
  zoneIndexFromVisibleInsert,
} from '../layout-items'
import type {
  CanvasZone,
  CopyAlign,
  CopyItemId,
  LayoutItemId,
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
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

function alignBox(id: LayoutItemId, layout?: TemplateElementLayout) {
  const styleId = id === 'product_info' ? 'product_headline' : id
  const align: CopyAlign = resolveCopyStyle(styleId, layout).align
  if (align === 'left' || align === 'justify') return 'flex justify-start text-left'
  if (align === 'right') return 'flex justify-end text-right'
  return 'flex justify-center text-center'
}

type CanvasDrag = {
  enabled: boolean
  draggingId: string | null
  onItemPointerDown: (event: ReactPointerEvent, id: LayoutItemId) => void
}

function CanvasItem({
  id,
  drag,
  layout,
  className = '',
  children,
  onUpdateLayout,
  highlightedCopyId,
}: {
  id: LayoutItemId
  drag: CanvasDrag
  layout?: TemplateElementLayout
  className?: string
  children: ReactNode
  onUpdateLayout?: TemplateProps['onUpdateLayout']
  highlightedCopyId?: CopyItemId | null
}) {
  return (
    <div
      data-canvas-item={id}
      onPointerDown={drag.enabled ? (event) => drag.onItemPointerDown(event, id) : undefined}
      className={`${alignBox(id, layout)} ${className} ${
        drag.enabled ? 'cursor-grab' : ''
      } ${drag.draggingId === id ? 'opacity-40' : ''}`}
    >
      <CanvasItemFrame
        itemId={id}
        layout={layout}
        onUpdateLayout={drag.enabled ? onUpdateLayout : undefined}
        highlightedCopyId={highlightedCopyId}
        fill={className.includes('flex-1') || className.includes('w-full')}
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

  const zoneAtPoint = (x: number, y: number): CanvasZone | null => {
    const zones = Array.from(rootRef.current?.querySelectorAll<HTMLElement>('[data-canvas-zone]') ?? [])
    const hit = [...zones].reverse().find((zone) => {
      const rect = zone.getBoundingClientRect()
      return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom
    })
    return (hit?.dataset.canvasZone as CanvasZone) || null
  }

  const dropIndex = (zone: CanvasZone, y: number, draggedId: LayoutItemId) => {
    const root = rootRef.current
    const layout = layoutRef.current
    const all = itemsInZone(layout, zone).filter((item) => item.id !== draggedId)

    if (zone === 'product_card') {
      const clipart = layout.clipartBadge || 'none'
      const cardIds = visibleZoneItems(layout, 'product_card', clipart).map((item) => item.id)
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
  }

  const endDrag = (event: ReactPointerEvent) => {
    const draggedId = draggingRef.current
    const start = startRef.current
    startRef.current = null
    draggingRef.current = null
    if (rootRef.current?.hasPointerCapture(event.pointerId)) {
      rootRef.current.releasePointerCapture(event.pointerId)
    }
    if (draggedId && onUpdateLayout) {
      const zone = zoneAtPoint(event.clientX, event.clientY)
      if (zone) {
        const { index, cardTopCount } = dropIndex(zone, event.clientY, draggedId)
        const layout = layoutRef.current
        const clipart = layout.clipartBadge || 'none'
        const zoneIndex =
          zone === 'product_card'
            ? zoneIndexFromVisibleInsert(layout, zone, draggedId, index, clipart)
            : index
        const from = getItemZone(layout, draggedId)
        const fromIndex = itemsInZone(layout, zone).findIndex((item) => item.id === draggedId)
        if (!(from === zone && fromIndex === zoneIndex && layout.cardTopCount === cardTopCount)) {
          onUpdateLayout({
            ...moveLayoutItem(layout, draggedId, zone, zoneIndex),
            cardTopCount,
          })
        }
      }
    }
    setDraggingId(null)
    setHotZone(null)
    void start
  }

  return {
    rootRef,
    draggingId,
    hotZone,
    drag: {
      enabled: Boolean(onUpdateLayout),
      draggingId,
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
  const clipartBadge = layoutConfig?.clipartBadge || 'none'
  const zoneSpacing = layoutConfig?.zoneSpacing || 'compact'
  const headerItems = visibleZoneItems(layout, 'header', clipartBadge)
  const footerItems = visibleZoneItems(layout, 'footer', clipartBadge)
  const contentItems = visibleZoneItems(layout, 'product_card', clipartBadge)

  const currentProduct = activeProducts[currentStep % total]
  const mediaCtx: MediaItemContext = {
    titleText,
    brandText,
    ctaText,
    brandLogoImage,
    showBrandLogo,
    clipartBadge,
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
        {canvas.draggingId && (
          <span className="pointer-events-none absolute left-2 top-1 text-[9px] font-semibold uppercase tracking-wider text-white/50">
            Header
          </span>
        )}
        {headerItems.map((item) => (
          <CanvasItem
            key={item.id}
            id={item.id}
            drag={canvas.drag}
            layout={layout}
            onUpdateLayout={onUpdateLayout}
            highlightedCopyId={highlightedCopyId}
          >
            <MediaZoneItem id={item.id} size="header" ctx={mediaCtx} />
          </CanvasItem>
        ))}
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
                className={`absolute top-1/2 left-1/2 w-[82%] rounded-2xl will-change-transform ${isCenter ? '' : 'pointer-events-none'}`}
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
                  brandLogoImage={showBrandLogo ? brandLogoImage : undefined}
                  brandText={showBrandLogo ? undefined : brandText}
                  clipartBadge={clipartBadge}
                  ctaText={ctaText}
                  layout={layout}
                  highlightedCopyId={highlightedCopyId}
                  onUpdateLayout={onUpdateLayout}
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
        {canvas.draggingId && (
          <span className="pointer-events-none absolute left-2 top-1 text-[9px] font-semibold uppercase tracking-wider text-white/50">
            Footer
          </span>
        )}
        {footerItems.map((item) => (
          <CanvasItem
            key={item.id}
            id={item.id}
            drag={canvas.drag}
            layout={layout}
            onUpdateLayout={onUpdateLayout}
            highlightedCopyId={highlightedCopyId}
          >
            <MediaZoneItem id={item.id} size="footer" ctx={mediaCtx} />
          </CanvasItem>
        ))}
      </div>
    </div>
  )
}

function visibleZoneItems(
  layout: TemplateElementLayout,
  zone: 'header' | 'product_card' | 'footer',
  clipartBadge: string,
) {
  return itemsInZone(layout, zone).filter(
    (item) => !item.hidden && (item.id !== 'clipart_badge' || clipartBadge !== 'none'),
  )
}

function splitCardItems(ids: LayoutItemId[], layout?: TemplateElementLayout) {
  const cut = resolveCardTopCount(ids, layout)
  return { top: ids.slice(0, cut), bottom: ids.slice(cut) }
}

function splitFooterRows(ids: LayoutItemId[]) {
  const copy = ids.filter((id) => id === 'product_info')
  const chips = ids.filter((id) => id !== 'product_info')
  return {
    copy,
    chips,
    stacked: copy.length > 0 && chips.length > 0,
  }
}

type MediaItemContext = {
  titleText: string
  brandText: string
  ctaText: string
  brandLogoImage?: string
  showBrandLogo: boolean
  clipartBadge: string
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
  if (ctx.showBrandLogo && ctx.brandLogoImage) {
    return (
      <img
        src={ctx.brandLogoImage}
        alt="Brand Logo"
        className={
          size === 'card'
            ? 'max-h-4 max-w-[60px] object-contain'
            : 'h-8 max-w-[140px] object-contain drop-shadow-md'
        }
        onError={(e) => {
          e.currentTarget.style.display = 'none'
        }}
      />
    )
  }
  if (size === 'card') {
    return (
      <span className="text-[9px] font-black uppercase tracking-widest text-black/80">
        {ctx.brandText}
      </span>
    )
  }
  if (size === 'header') {
    return (
      <span className="inline-block rounded bg-white px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-black">
        {ctx.brandText}
      </span>
    )
  }
  return (
    <div className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-4 py-1.5 shadow-sm backdrop-blur-xs">
      <span className="text-xs font-black uppercase tracking-widest text-white">
        {ctx.brandText}
      </span>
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
      <div className="min-w-0 flex-1 pr-1" style={{ textAlign: align === 'auto' ? undefined : align }}>
        <p className="whitespace-normal text-[9px] font-bold uppercase tracking-wider text-black" style={headline}>
          {product?.headline || 'BRAND'}
        </p>
        <p className="whitespace-normal text-[10px] font-medium text-neutral-600" style={desc}>
          {product?.description || 'Product Name'}
        </p>
      </div>
    )
  }
  return (
    <div style={{ textAlign: align }}>
      <p className="text-sm font-bold uppercase tracking-wider text-white drop-shadow-sm" style={headlineCss}>
        {product?.headline}
      </p>
      {product?.description && (
        <p className="text-xs font-medium text-white/80" style={descCss}>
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
  const css = copyStyleToCss({
    ...copy,
    color: onCard && copy.display !== 'button' && copy.color === '#FFFFFF' ? '#111111' : copy.color,
  })
  const label = formatCopyText(text, copy.textCase)
  if (copy.display === 'button') {
    return (
      <span
        className="inline-flex rounded-full px-3 py-1 shadow-sm"
        style={{ ...css, backgroundColor: resolveButtonFill(copy) }}
      >
        {label}
      </span>
    )
  }
  const Tag = size === 'footer' ? 'h3' : size === 'header' ? 'h2' : 'span'
  return (
    <Tag className={onCard ? undefined : 'drop-shadow-sm'} style={css}>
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
          ? 'max-h-8 max-w-[72px] object-contain'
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
    return (
      <ClipartBadgeSlot
        visible={Boolean(ctx.product?.isHighlighted)}
        badge={ctx.clipartBadge}
        layout={ctx.layout}
      />
    )
  }
  if (id === 'title') {
    const copy = resolveCopyStyle('title', ctx.layout)
    const css = copyStyleToCss(copy)
    const label = formatCopyText(ctx.titleText, copy.textCase)
    const Tag = size === 'header' ? 'h2' : 'h3'
    if (copy.display === 'button') {
      return (
        <span className="inline-flex rounded-full px-3 py-1 shadow-sm" style={{ ...css, backgroundColor: resolveButtonFill(copy) }}>
          {label}
        </span>
      )
    }
    return (
      <Tag className="drop-shadow-sm" style={css}>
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
    return <span className="max-w-full whitespace-normal break-words" style={css}>{label}</span>
  }
  return (
    <span
      className="inline-flex max-w-full items-center justify-center rounded-full px-2 py-0.5 text-center shadow-sm"
      style={{ ...css, backgroundColor: resolveButtonFill(copy) }}
    >
      <span className="whitespace-normal break-words">{label}</span>
    </span>
  )
}

function ClipartBadgeSlot({
  visible,
  badge,
  layout,
}: {
  visible: boolean
  badge: string
  layout?: TemplateElementLayout
}) {
  if (badge === 'none') return null
  const node = <ClipartBadgeRenderer badge={badge} layout={layout} />
  if (!visible) return <div className="invisible" aria-hidden>{node}</div>
  return node
}

function ClipartBadgeRenderer({
  badge,
  layout,
}: {
  badge: string
  layout?: TemplateElementLayout
}) {
  if (badge === 'none') return null
  const copy = resolveCopyStyle('clipart_badge', layout)
  const css = copyStyleToCss(copy)
  const wrap = (node: ReactNode, className: string) => (
    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 shadow-md ${className}`} style={{ ...css, backgroundColor: copy.backgroundColor || undefined }}>
      {node}
    </span>
  )
  return (
    <div>
      {badge === 'best_seller' &&
        wrap(
          <>
            <Flame className="size-3.5" weight="fill" /> {formatCopyText('Best Seller', copy.textCase)}
          </>,
          'bg-rose-500',
        )}
      {badge === 'new_arrival' &&
        wrap(
          <>
            <Sparkle className="size-3.5" weight="fill" /> {formatCopyText('New Drop', copy.textCase)}
          </>,
          'bg-amber-500',
        )}
      {badge === 'discount_50' &&
        wrap(
          <>
            <Tag className="size-3.5" weight="fill" /> {formatCopyText('50% OFF', copy.textCase)}
          </>,
          'bg-emerald-600',
        )}
      {badge === 'limited_edition' &&
        wrap(
          <>{formatCopyText('Limited', copy.textCase)}</>,
          'bg-black',
        )}
    </div>
  )
}

function ShuffleProductCard({
  item,
  itemIds,
  titleText = '',
  brandLogoImage,
  brandText,
  clipartBadge = 'none',
  ctaText,
  layout,
  highlightedCopyId = null,
  onUpdateLayout,
  drag,
}: {
  item: ProductItemData
  itemIds: LayoutItemId[]
  titleText?: string
  brandLogoImage?: string
  brandText?: string
  clipartBadge?: string
  ctaText?: string
  layout?: TemplateElementLayout
  highlightedCopyId?: CopyItemId | null
  onUpdateLayout?: TemplateProps['onUpdateLayout']
  drag?: CanvasDrag
}) {
  const canvasDrag: CanvasDrag = drag ?? { enabled: false, draggingId: null, onItemPointerDown: () => {} }
  const { top, bottom } = splitCardItems(itemIds, layout)
  const cover = layout?.cardPreset === 'full_image'
  const footer = splitFooterRows(bottom)
  const ctx: MediaItemContext = {
    titleText,
    brandText: brandText || '',
    ctaText: ctaText ?? '',
    brandLogoImage,
    showBrandLogo: Boolean(brandLogoImage),
    clipartBadge,
    product: item,
    layout,
  }

  const renderCardItem = (id: LayoutItemId) => {
    if (id === 'clipart_badge') {
      return (
        <ClipartBadgeSlot
          visible={Boolean(item.isHighlighted)}
          badge={clipartBadge}
          layout={layout}
        />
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
      return <span style={css}>{label}</span>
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
      highlightedCopyId={highlightedCopyId}
      className={className}
    >
      {renderCardItem(id)}
    </CanvasItem>
  )

  const footerShell = cover
    ? 'bg-white px-3 py-2.5 text-left'
    : 'mt-2 border-t border-neutral-100 pt-2 text-left'

  return (
    <div
      className={`relative flex aspect-[3/4] w-full flex-col overflow-hidden rounded-2xl bg-white ${
        cover ? '' : 'justify-between p-3'
      }`}
    >
      {!cover && top.length > 0 && (
        <div className="flex min-w-0 flex-col items-stretch gap-1">
          {top.map((id) => (
            <CanvasItem
              key={id}
              id={id}
              drag={canvasDrag}
              layout={layout}
              onUpdateLayout={onUpdateLayout}
              highlightedCopyId={highlightedCopyId}
              className={id === 'product_info' ? 'min-w-0' : ''}
            >
              {renderCardItem(id)}
            </CanvasItem>
          ))}
        </div>
      )}

      <div
        data-canvas-photo=""
        className={
          cover
            ? 'relative min-h-0 flex-1 overflow-hidden bg-neutral-100'
            : 'relative flex flex-1 items-center justify-center overflow-hidden p-1'
        }
      >
        {cover && top.length > 0 && (
          <div className="absolute top-2 left-2 right-2 z-10 flex min-w-0 flex-col items-stretch gap-1">
            {top.map((id) => (
              <CanvasItem
                key={id}
                id={id}
                drag={canvasDrag}
                layout={layout}
                onUpdateLayout={onUpdateLayout}
                highlightedCopyId={highlightedCopyId}
                className={id === 'product_info' ? 'min-w-0' : ''}
              >
                {renderCardItem(id)}
              </CanvasItem>
            ))}
          </div>
        )}
        {item.image ? (
          <img
            src={item.image}
            alt={item.description}
            className={cover ? 'absolute inset-0 size-full object-cover' : 'h-full w-full object-contain'}
          />
        ) : (
          <div className="flex size-full items-center justify-center rounded-lg bg-neutral-100 text-neutral-400">
            <span className="text-xs font-semibold">No Image</span>
          </div>
        )}
      </div>

      {bottom.length > 0 ? (
        footer.stacked ? (
          <div className={`flex flex-col gap-1.5 ${footerShell}`}>
            <div className="min-w-0 w-full">
              {footer.copy.map((id) => footerItem(id, 'min-w-0 w-full'))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {footer.chips.map((id) => footerItem(id, 'min-w-0 max-w-full shrink-0'))}
            </div>
          </div>
        ) : (
          <div className={`flex flex-wrap items-start gap-1.5 ${footerShell}`}>
            {bottom.map((id) =>
              footerItem(id, id === 'product_info' ? 'min-w-0 w-full' : 'min-w-0 max-w-full shrink-0'),
            )}
          </div>
        )
      ) : (
        !cover && <div className="h-1" />
      )}
    </div>
  )
}

export default ShuffleOneTemplate
