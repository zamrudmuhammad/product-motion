import { Flame, Heart, Plus, Sparkle, Tag } from '@phosphor-icons/react'
import { copyStyleToCss, copyTypeOverrideCss, formatCopyText, resolveCopyStyle } from '../copy-style'
import { itemsInZone, shouldShowBrandLogo } from '../layout-items'
import type {
  CopyItemId,
  LayoutItemId,
  ProductItemData,
  TemplateElementLayout,
  TemplateProps,
} from '../types'
import type { ReactNode } from 'react'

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
    product_desc: 'product_card',
    cta: 'product_card',
  },
  clipartBadge: 'none',
  customTitleText: 'Accessories',
  customBrandText: 'COMPLEX',
  ctaText: 'Shop Now',
  brandMarkMode: 'text',
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

function CopyEditRing({
  id,
  highlightedCopyId,
  className = 'inline-flex w-fit',
  children,
}: {
  id: CopyItemId
  highlightedCopyId?: CopyItemId | null
  className?: string
  children: ReactNode
}) {
  if (highlightedCopyId !== id) return children
  return (
    <div className={`relative ${className}`}>
      {children}
      <span className="pointer-events-none absolute -top-1 -left-1 size-2.5 border-t-2 border-l-2 border-red-500" />
      <span className="pointer-events-none absolute -top-1 -right-1 size-2.5 border-t-2 border-r-2 border-red-500" />
      <span className="pointer-events-none absolute -bottom-1 -left-1 size-2.5 border-b-2 border-l-2 border-red-500" />
      <span className="pointer-events-none absolute -bottom-1 -right-1 size-2.5 border-b-2 border-r-2 border-red-500" />
    </div>
  )
}

export function ShuffleOneTemplate({
  products = DEFAULT_PRODUCTS,
  layoutConfig = DEFAULT_LAYOUT,
  currentTimeSec = 0,
  durationSec = 6,
  highlightedCopyId = null,
}: TemplateProps) {
  const activeProducts = products && products.length > 0 ? products : DEFAULT_PRODUCTS
  const total = activeProducts.length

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

  const titleText = layoutConfig?.customTitleText || 'Accessories'
  const brandText = layoutConfig?.customBrandText || 'COMPLEX'
  const ctaText = layoutConfig?.ctaText ?? 'Shop Now'
  const brandLogoImage = layoutConfig?.brandLogoImage
  const showBrandLogo = layoutConfig ? shouldShowBrandLogo(layoutConfig) : false
  const clipartBadge = layoutConfig?.clipartBadge || 'none'
  const zoneSpacing = layoutConfig?.zoneSpacing || 'spread'
  const layout = layoutConfig ?? DEFAULT_LAYOUT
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
    highlightedCopyId,
  }

  return (
    <div
      className={`relative flex size-full flex-col overflow-hidden p-6 select-none ${
        zoneSpacing === 'compact'
          ? 'justify-center gap-4'
          : 'justify-between'
      }`}
    >
      {/* 1. Header Zone (Top) */}
      {headerItems.length > 0 ? (
        <div className="flex shrink-0 flex-col items-center justify-center gap-1 pt-2 text-center transition-all">
          {headerItems.map((item) => (
            <MediaZoneItem key={item.id} id={item.id} size="header" ctx={mediaCtx} />
          ))}
        </div>
      ) : (
        <div className="h-4" />
      )}

      {/* 2. Area 3D Card Shuffle Stage (Product Zone) */}
      <div
        className={`relative flex w-full items-center justify-center overflow-visible py-2 ${
          zoneSpacing === 'compact' ? 'my-0 shrink-0' : 'my-auto'
        }`}
      >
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
                className="absolute top-1/2 left-1/2 w-[82%] will-change-transform"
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
                  isBackground={!isCenter}
                  itemIds={contentItems.map((entry) => entry.id)}
                  titleText={titleText}
                  brandLogoImage={showBrandLogo ? brandLogoImage : undefined}
                  brandText={showBrandLogo ? undefined : brandText}
                  clipartBadge={clipartBadge}
                  ctaText={ctaText}
                  layout={layout}
                  highlightedCopyId={highlightedCopyId}
                />
              </div>
            )
          })}
        </div>
      </div>

      {/* 3. Footer Zone (Bottom) */}
      {footerItems.length > 0 ? (
        <div className="flex shrink-0 flex-col items-center justify-center gap-1.5 pb-2 text-center transition-all">
          {footerItems.map((item) => (
            <MediaZoneItem key={item.id} id={item.id} size="footer" ctx={mediaCtx} />
          ))}
        </div>
      ) : (
        <div className="h-4" />
      )}
    </div>
  )
}

function visibleZoneItems(
  layout: TemplateElementLayout,
  zone: 'header' | 'product_card' | 'footer' | 'hidden',
  clipartBadge: string,
) {
  return itemsInZone(layout, zone).filter(
    (item) => item.id !== 'clipart_badge' || clipartBadge !== 'none',
  )
}

function splitCardItems(ids: LayoutItemId[]) {
  const cut = ids.findIndex((id) => id === 'product_info' || id === 'cta')
  if (cut === -1) return { top: ids, bottom: [] as LayoutItemId[] }
  return { top: ids.slice(0, cut), bottom: ids.slice(cut) }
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
  highlightedCopyId?: CopyItemId | null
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
  if (tone === 'card') {
    return (
      <div className="min-w-0 flex-1 pr-1">
        <p className="truncate text-[9px] font-bold uppercase tracking-wider text-black" style={headlineCss}>
          {product?.headline || 'BRAND'}
        </p>
        <p className="truncate text-[10px] font-medium text-neutral-600" style={descCss}>
          {product?.description || 'Product Name'}
        </p>
      </div>
    )
  }
  return (
    <div className="text-center">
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
      <CopyEditRing id="clipart_badge" highlightedCopyId={ctx.highlightedCopyId}>
        <ClipartBadgeRenderer badge={ctx.clipartBadge} layout={ctx.layout} />
      </CopyEditRing>
    )
  }
  if (id === 'title') {
    const copy = resolveCopyStyle('title', ctx.layout)
    const css = copyStyleToCss(copy)
    const label = formatCopyText(ctx.titleText, copy.textCase)
    const Tag = size === 'header' ? 'h2' : 'h3'
    if (copy.display === 'button') {
      return (
        <CopyEditRing id="title" highlightedCopyId={ctx.highlightedCopyId}>
          <span className="inline-flex rounded-full bg-white px-3 py-1 shadow-sm" style={css}>
            {label}
          </span>
        </CopyEditRing>
      )
    }
    return (
      <CopyEditRing id="title" highlightedCopyId={ctx.highlightedCopyId}>
        <Tag className="drop-shadow-sm" style={css}>
          {label}
        </Tag>
      </CopyEditRing>
    )
  }
  if (id === 'logo') return <BrandMark ctx={ctx} size={size} />
  if (id === 'product_info') {
    return (
      <CopyEditRing id="product_headline" highlightedCopyId={ctx.highlightedCopyId}>
        <ProductInfoBlock product={ctx.product} tone="media" layout={ctx.layout} />
      </CopyEditRing>
    )
  }
  if (id === 'cta') {
    return (
      <CopyEditRing id="cta" highlightedCopyId={ctx.highlightedCopyId}>
        <CtaChip text={ctx.ctaText} tone="on-media" layout={ctx.layout} />
      </CopyEditRing>
    )
  }
  return null
}

function CtaChip({
  text,
  tone,
  layout,
}: {
  text: string
  tone: 'on-media' | 'on-card'
  layout?: TemplateElementLayout
}) {
  if (!text.trim()) return null
  const copy = resolveCopyStyle('cta', layout)
  const css = copyStyleToCss(copy)
  const label = formatCopyText(text, copy.textCase)
  if (copy.display === 'text') {
    return <span style={css}>{label}</span>
  }
  return (
    <span
      className={`inline-flex max-w-full shrink-0 items-center rounded-full px-2 py-0.5 shadow-sm ${
        tone === 'on-card' ? 'bg-black' : 'bg-white'
      }`}
      style={css}
    >
      <span className="truncate">{label}</span>
    </span>
  )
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
    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 shadow-md ${className}`} style={css}>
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
  isBackground = false,
  itemIds,
  titleText = '',
  brandLogoImage,
  brandText,
  clipartBadge = 'none',
  ctaText,
  layout,
  highlightedCopyId = null,
}: {
  item: ProductItemData
  isBackground?: boolean
  itemIds: LayoutItemId[]
  titleText?: string
  brandLogoImage?: string
  brandText?: string
  clipartBadge?: string
  ctaText?: string
  layout?: TemplateElementLayout
  highlightedCopyId?: CopyItemId | null
}) {
  const { top, bottom } = splitCardItems(itemIds)
  const showBadge = !isBackground && top.concat(bottom).includes('clipart_badge') && clipartBadge !== 'none'
  const ctx: MediaItemContext = {
    titleText,
    brandText: brandText || '',
    ctaText: ctaText ?? '',
    brandLogoImage,
    showBrandLogo: Boolean(brandLogoImage),
    clipartBadge,
    product: item,
    layout,
    highlightedCopyId,
  }

  const renderCardItem = (id: LayoutItemId) => {
    if (id === 'clipart_badge') return null
    if (id === 'title') {
      const copy = resolveCopyStyle('title', layout)
      const css = copyStyleToCss({ ...copy, color: copy.color === '#FFFFFF' ? '#111111' : copy.color })
      const label = formatCopyText(titleText, copy.textCase)
      if (copy.display === 'button') {
        return (
          <CopyEditRing id="title" highlightedCopyId={highlightedCopyId}>
            <span className="inline-flex rounded-full bg-black px-2 py-0.5" style={css}>
              {label}
            </span>
          </CopyEditRing>
        )
      }
      return (
        <CopyEditRing id="title" highlightedCopyId={highlightedCopyId}>
          <span style={css}>{label}</span>
        </CopyEditRing>
      )
    }
    if (id === 'logo') return <BrandMark ctx={ctx} size="card" />
    if (id === 'product_info') {
      return (
        <CopyEditRing
          id="product_headline"
          highlightedCopyId={highlightedCopyId}
          className="min-w-0 flex-1"
        >
          <ProductInfoBlock product={item} tone="card" layout={layout} />
        </CopyEditRing>
      )
    }
    if (id === 'cta') {
      if (isBackground) return null
      return ctaText ? (
        <CopyEditRing id="cta" highlightedCopyId={highlightedCopyId}>
          <CtaChip text={ctaText} tone="on-card" layout={layout} />
        </CopyEditRing>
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
    return null
  }

  return (
    <div className="relative flex aspect-[3/4] w-full flex-col justify-between overflow-hidden rounded-2xl bg-white p-3 shadow-xl">
      {showBadge && (
        <div className="absolute top-2 left-2 z-10">
          <CopyEditRing id="clipart_badge" highlightedCopyId={highlightedCopyId}>
            <ClipartBadgeRenderer badge={clipartBadge} layout={layout} />
          </CopyEditRing>
        </div>
      )}

      <div className="flex items-center justify-between gap-1">
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
          {top.map((id) => (
            <div key={id}>{renderCardItem(id)}</div>
          ))}
        </div>
        <button
          type="button"
          className="rounded-full p-1 text-black/50 transition-colors hover:text-black"
          aria-label="Wishlist"
        >
          <Heart className="size-4" weight="bold" />
        </button>
      </div>

      <div className="relative flex flex-1 items-center justify-center overflow-hidden p-1">
        {item.image ? (
          <img
            src={item.image}
            alt={item.description}
            className="h-full w-full object-contain"
          />
        ) : (
          <div className="flex size-full items-center justify-center rounded-lg bg-neutral-100 text-neutral-400">
            <span className="text-xs font-semibold">No Image</span>
          </div>
        )}
      </div>

      {bottom.length > 0 ? (
        <div className="mt-2 flex items-end justify-between gap-1.5 border-t border-neutral-100 pt-2 text-left">
          {bottom.map((id) => (
            <div key={id} className={id === 'product_info' ? 'min-w-0 flex-1' : 'shrink-0'}>
              {renderCardItem(id)}
            </div>
          ))}
        </div>
      ) : (
        <div className="h-1" />
      )}
    </div>
  )
}

export default ShuffleOneTemplate
