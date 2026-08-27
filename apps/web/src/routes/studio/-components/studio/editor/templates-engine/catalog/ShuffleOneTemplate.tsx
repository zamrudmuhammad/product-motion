import { Flame, Heart, Plus, Sparkle, Tag } from '@phosphor-icons/react'
import { shouldShowBrandLogo } from '../layout-items'
import type { TemplateProps, ProductItemData, TemplateElementLayout } from '../types'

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
  },
  clipartBadge: 'none',
  customTitleText: 'Accessories',
  customBrandText: 'COMPLEX',
  brandMarkMode: 'text',
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

export function ShuffleOneTemplate({
  products = DEFAULT_PRODUCTS,
  layoutConfig = DEFAULT_LAYOUT,
  currentTimeSec = 0,
  durationSec = 6,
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
  const brandLogoImage = layoutConfig?.brandLogoImage
  const showBrandLogo = layoutConfig ? shouldShowBrandLogo(layoutConfig) : false

  const titleZone = layoutConfig?.slots?.title || 'header'
  const brandZone = layoutConfig?.slots?.logo || 'footer'
  const productInfoZone = layoutConfig?.slots?.product_info || 'product_card'
  const clipartZone = layoutConfig?.slots?.clipart_badge || 'product_card'
  const clipartBadge = layoutConfig?.clipartBadge || 'none'
  const zoneSpacing = layoutConfig?.zoneSpacing || 'spread'

  const currentProduct = activeProducts[currentStep % total]

  return (
    <div
      className={`relative flex size-full flex-col overflow-hidden p-6 select-none ${
        zoneSpacing === 'compact'
          ? 'justify-center gap-4'
          : 'justify-between'
      }`}
    >
      {/* 1. Header Zone (Top) */}
      {titleZone === 'header' || brandZone === 'header' || productInfoZone === 'header' || (clipartZone === 'header' && clipartBadge !== 'none') ? (
        <div className="pt-2 text-center transition-all flex flex-col items-center justify-center gap-1 shrink-0">
          {clipartZone === 'header' && (
            <ClipartBadgeRenderer badge={clipartBadge} />
          )}
          {brandZone === 'header' && (
            showBrandLogo && brandLogoImage ? (
              <img
                src={brandLogoImage}
                alt="Brand Logo"
                className="max-h-8 max-w-[120px] object-contain drop-shadow"
              />
            ) : (
              <span className="inline-block rounded bg-white px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-black">
                {brandText}
              </span>
            )
          )}
          {titleZone === 'header' && (
            <h2 className="text-xl font-bold tracking-tight text-white drop-shadow-sm sm:text-2xl">
              {titleText}
            </h2>
          )}
          {productInfoZone === 'header' && (
            <div className="text-center">
              <p className="text-sm font-bold tracking-wider text-white uppercase drop-shadow-sm">
                {currentProduct?.headline}
              </p>
              {currentProduct?.description && (
                <p className="text-xs font-medium text-white/80">
                  {currentProduct?.description}
                </p>
              )}
            </div>
          )}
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
                  showTitleInside={titleZone === 'product_card'}
                  showInfoInside={productInfoZone === 'product_card'}
                  titleText={titleText}
                  brandLogoImage={brandZone === 'product_card' && showBrandLogo ? brandLogoImage : undefined}
                  brandText={brandZone === 'product_card' && !showBrandLogo ? brandText : undefined}
                  clipartBadge={clipartZone === 'product_card' ? clipartBadge : 'none'}
                />
              </div>
            )
          })}
        </div>
      </div>

      {/* 3. Footer Zone (Bottom) */}
      {brandZone === 'footer' || titleZone === 'footer' || productInfoZone === 'footer' || (clipartZone === 'footer' && clipartBadge !== 'none') ? (
        <div className="pb-2 text-center transition-all flex flex-col items-center justify-center gap-1.5 shrink-0">
          {clipartZone === 'footer' && (
            <ClipartBadgeRenderer badge={clipartBadge} />
          )}

          {titleZone === 'footer' && (
            <h3 className="text-lg font-bold tracking-tight text-white drop-shadow-sm">
              {titleText}
            </h3>
          )}

          {productInfoZone === 'footer' && (
            <div className="text-center">
              <p className="text-xs font-bold tracking-wider text-white uppercase">
                {currentProduct?.headline}
              </p>
              {currentProduct?.description && (
                <p className="text-[11px] font-medium text-white/80">
                  {currentProduct?.description}
                </p>
              )}
            </div>
          )}

          {brandZone === 'footer' && (
            showBrandLogo && brandLogoImage ? (
              <div className="flex items-center justify-center">
                <img
                  src={brandLogoImage}
                  alt="Brand Logo"
                  className="h-8 max-w-[140px] object-contain drop-shadow-md brightness-100"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none'
                  }}
                />
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 backdrop-blur-xs border border-white/15 shadow-sm">
                <span className="text-xs font-black tracking-widest text-white uppercase">
                  {brandText}
                </span>
              </div>
            )
          )}
        </div>
      ) : (
        <div className="h-4" />
      )}
    </div>
  )
}

function ClipartBadgeRenderer({ badge }: { badge: string }) {
  if (badge === 'none') return null
  return (
    <div>
      {badge === 'best_seller' && (
        <span className="inline-flex items-center gap-1 rounded-md bg-rose-500 px-2 py-0.5 text-[10px] font-extrabold text-white shadow-md uppercase">
          <Flame className="size-3.5" weight="fill" /> Best Seller
        </span>
      )}
      {badge === 'new_arrival' && (
        <span className="inline-flex items-center gap-1 rounded-md bg-amber-500 px-2 py-0.5 text-[10px] font-extrabold text-white shadow-md uppercase">
          <Sparkle className="size-3.5" weight="fill" /> New Drop
        </span>
      )}
      {badge === 'discount_50' && (
        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-0.5 text-[10px] font-extrabold text-white shadow-md uppercase">
          <Tag className="size-3.5" weight="fill" /> 50% OFF
        </span>
      )}
      {badge === 'limited_edition' && (
        <span className="inline-flex items-center gap-1 rounded-md bg-black px-2 py-0.5 text-[10px] font-extrabold text-white shadow-md uppercase">
          💎 Limited
        </span>
      )}
    </div>
  )
}

function ShuffleProductCard({
  item,
  isBackground = false,
  showTitleInside = false,
  showInfoInside = true,
  titleText = '',
  brandLogoImage,
  brandText,
  clipartBadge = 'none',
}: {
  item: ProductItemData
  isBackground?: boolean
  showTitleInside?: boolean
  showInfoInside?: boolean
  titleText?: string
  brandLogoImage?: string
  brandText?: string
  clipartBadge?: string
}) {
  return (
    <div className="relative flex aspect-[3/4] w-full flex-col justify-between overflow-hidden rounded-2xl bg-white p-3 shadow-xl">
      {/* Dynamic Clipart / Promo Sticker */}
      {!isBackground && clipartBadge !== 'none' && (
        <div className="absolute top-2 left-2 z-10">
          {clipartBadge === 'best_seller' && (
            <span className="flex items-center gap-1 rounded-md bg-rose-500 px-1.5 py-0.5 text-[9px] font-extrabold text-white shadow-md uppercase">
              <Flame className="size-3" weight="fill" /> Best Seller
            </span>
          )}
          {clipartBadge === 'new_arrival' && (
            <span className="flex items-center gap-1 rounded-md bg-amber-500 px-1.5 py-0.5 text-[9px] font-extrabold text-white shadow-md uppercase">
              <Sparkle className="size-3" weight="fill" /> New Drop
            </span>
          )}
          {clipartBadge === 'discount_50' && (
            <span className="flex items-center gap-1 rounded-md bg-emerald-600 px-1.5 py-0.5 text-[9px] font-extrabold text-white shadow-md uppercase">
              <Tag className="size-3" weight="fill" /> 50% OFF
            </span>
          )}
          {clipartBadge === 'limited_edition' && (
            <span className="flex items-center gap-1 rounded-md bg-black px-1.5 py-0.5 text-[9px] font-extrabold text-white shadow-md uppercase">
              💎 Limited
            </span>
          )}
        </div>
      )}

      {/* Top Header inside Card */}
      <div className="flex items-center justify-between">
        {showTitleInside ? (
          <span className="text-[10px] font-bold uppercase tracking-wider text-black/80">
            {titleText}
          </span>
        ) : brandLogoImage ? (
          <img
            src={brandLogoImage}
            alt="Logo"
            className="max-h-4 max-w-[60px] object-contain"
          />
        ) : brandText ? (
          <span className="text-[9px] font-black uppercase tracking-widest text-black/80">
            {brandText}
          </span>
        ) : (
          <div />
        )}
        <button
          type="button"
          className="rounded-full p-1 text-black/50 transition-colors hover:text-black"
          aria-label="Wishlist"
        >
          <Heart className="size-4" weight="bold" />
        </button>
      </div>

      {/* Gambar Produk */}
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

      {/* Info Headline & Description Produk */}
      {showInfoInside ? (
        <div className="mt-2 border-t border-neutral-100 pt-2 text-left">
          <div className="flex items-end justify-between">
            <div className="min-w-0 flex-1 pr-1">
              <p className="truncate text-[9px] font-bold uppercase tracking-wider text-black">
                {item.headline || 'BRAND'}
              </p>
              <p className="truncate text-[10px] font-medium text-neutral-600">
                {item.description || 'Product Name'}
              </p>
            </div>
            {!isBackground && (
              <button
                type="button"
                className="flex size-5 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-black transition-colors hover:bg-neutral-200"
                aria-label="Add to cart"
              >
                <Plus className="size-3" weight="bold" />
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="h-1" />
      )}
    </div>
  )
}

export default ShuffleOneTemplate
