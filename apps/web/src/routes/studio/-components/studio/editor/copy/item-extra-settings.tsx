import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  AlignLeft,
  AlignRight,
  ArrowClockwise,
  Plus,
  TextAlignCenter,
  TextAlignJustify,
} from '@phosphor-icons/react'
import {
  COPY_SIZE_OPTIONS,
  COPY_WEIGHT_OPTIONS,
  getItemZone,
  productTypeInherit,
  resolveBrandMarkMode,
  resolveCopyStyle,
  autoButtonFill,
  BADGE_KIND_OPTIONS,
  BADGE_ICON_OPTIONS,
  BADGE_SHAPE_OPTIONS,
  BadgeIconMark,
  BadgeShapeThumb,
  resolveBadgeLook,
  type BadgeIcon,
  type BadgeKind,
  type BadgeShape,
  type CopyAlign,
  type ProductBadge,
  type ProductItemData,
  type TemplateElementLayout,
} from '../templates-engine'
import { CopyItemPosition } from './CopyStylePopover'

function ThumbPick({
  label,
  open,
  onOpen,
  onClose,
  trigger,
  menuClassName,
  children,
}: {
  label: string
  open: boolean
  onOpen: () => void
  onClose: () => void
  trigger: ReactNode
  menuClassName?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onPtr = (event: PointerEvent) => {
      if (ref.current?.contains(event.target as Node)) return
      onClose()
    }
    document.addEventListener('pointerdown', onPtr)
    return () => document.removeEventListener('pointerdown', onPtr)
  }, [open, onClose])
  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={() => (open ? onClose() : onOpen())}
        className="inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-border bg-white px-1 text-muted-foreground"
      >
        {trigger}
      </button>
      {open && (
        <div
          className={`absolute right-0 top-[calc(100%+4px)] z-20 rounded-md border border-border bg-white p-1 shadow-md ${menuClassName ?? ''}`}
        >
          {children}
        </div>
      )}
    </div>
  )
}

function BadgeLookPicks({
  icon,
  shape,
  bg,
  color,
  onIcon,
  onShape,
  onBg,
  onColor,
}: {
  icon: BadgeIcon
  shape: BadgeShape
  bg: string
  color: string
  onIcon: (icon: BadgeIcon) => void
  onShape: (shape: BadgeShape) => void
  onBg: (bg: string) => void
  onColor: (color: string) => void
}) {
  const [open, setOpen] = useState<null | 'icon' | 'shape'>(null)
  return (
    <div className="flex shrink-0 items-center gap-1">
      <ThumbPick
        label="Icon"
        open={open === 'icon'}
        onOpen={() => setOpen('icon')}
        onClose={() => setOpen(null)}
        trigger={
          icon === 'none' ? (
            <span className="text-[9px] font-semibold">—</span>
          ) : (
            <BadgeIconMark id={icon} className="size-3" />
          )
        }
        menuClassName="flex w-[132px] flex-wrap gap-0.5"
      >
        {BADGE_ICON_OPTIONS.map((id) => (
          <button
            key={id}
            type="button"
            title={id}
            onClick={() => {
              onIcon(id)
              setOpen(null)
            }}
            className={`inline-flex size-6 items-center justify-center rounded-md ${
              icon === id ? 'bg-muted text-foreground' : 'text-muted-foreground hover:bg-muted/70'
            }`}
          >
            {id === 'none' ? (
              <span className="text-[9px] font-semibold">—</span>
            ) : (
              <BadgeIconMark id={id} className="size-3.5" />
            )}
          </button>
        ))}
      </ThumbPick>
      <ThumbPick
        label="Shape"
        open={open === 'shape'}
        onOpen={() => setOpen('shape')}
        onClose={() => setOpen(null)}
        trigger={<BadgeShapeThumb shape={shape} fill="currentColor" className="h-3.5 w-5" />}
        menuClassName="flex w-[148px] flex-wrap gap-0.5"
      >
        {BADGE_SHAPE_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            title={opt.label}
            onClick={() => {
              onShape(opt.id)
              setOpen(null)
            }}
            className={`inline-flex h-8 w-9 items-center justify-center rounded-md ${
              shape === opt.id ? 'bg-muted text-foreground' : 'text-muted-foreground hover:bg-muted/70'
            }`}
          >
            <BadgeShapeThumb shape={opt.id} fill="currentColor" className="h-5 w-7" />
          </button>
        ))}
      </ThumbPick>
      <span className="flex items-center gap-1">
        <label
          title="Badge color"
          className="relative size-6 shrink-0 cursor-pointer overflow-hidden rounded-md border border-border"
          style={{ backgroundColor: bg }}
        >
          <input
            type="color"
            value={bg}
            onChange={(e) => onBg(e.target.value.toUpperCase())}
            className="absolute inset-0 cursor-pointer opacity-0"
          />
        </label>
        <label
          title="Text color"
          className="relative size-6 shrink-0 cursor-pointer overflow-hidden rounded-md border border-border"
          style={{ backgroundColor: autoButtonFill(color) }}
        >
          <span
            className="pointer-events-none absolute inset-0 flex items-center justify-center text-[9px] font-bold leading-none"
            style={{ color }}
          >
            Aa
          </span>
          <input
            type="color"
            value={color}
            onChange={(e) => onColor(e.target.value.toUpperCase())}
            className="absolute inset-0 z-10 cursor-pointer opacity-0"
          />
        </label>
      </span>
    </div>
  )
}

function placeFixedPanel(panel: HTMLElement, anchor: HTMLElement, preferRight: boolean) {
  const rect = anchor.getBoundingClientRect()
  const height = panel.offsetHeight
  const width = panel.offsetWidth
  const top = Math.max(8, Math.min(rect.top, window.innerHeight - height - 8))
  let left = preferRight ? rect.right + 10 : rect.left - width - 10
  left = Math.max(8, Math.min(left, window.innerWidth - width - 8))
  panel.style.top = `${top}px`
  panel.style.left = `${left}px`
}

export function SidePopover({
  anchor,
  onClose,
  children,
  preferRight = false,
}: {
  anchor: HTMLElement
  onClose: () => void
  children: ReactNode
  preferRight?: boolean
}) {
  const panelRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const panel = panelRef.current
    if (!panel) return
    const place = () => placeFixedPanel(panel, anchor, preferRight)
    place()
    const ro = new ResizeObserver(place)
    ro.observe(panel)
    return () => ro.disconnect()
  }, [anchor, preferRight])
  useEffect(() => {
    const onPointer = (event: PointerEvent) => {
      const path = event.composedPath()
      if (path.includes(anchor) || (panelRef.current && path.includes(panelRef.current))) return
      onClose()
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('pointerdown', onPointer, true)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer, true)
      document.removeEventListener('keydown', onKey)
    }
  }, [anchor, onClose])
  return createPortal(
    <div
      ref={panelRef}
      className="fixed z-[200] w-[230px] rounded-xl border border-border/60 bg-white p-2.5 shadow-lg select-text"
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      {children}
    </div>,
    document.body,
  )
}

export function LogoSettings({
  layoutConfig,
  onUpdateLayout,
}: {
  layoutConfig: TemplateElementLayout
  onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void
}) {
  const logoInputRef = useRef<HTMLInputElement>(null)
  const brandMode = resolveBrandMarkMode(layoutConfig)
  const logoType = resolveCopyStyle('logo', layoutConfig)
  const onLogoFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (load) => {
      onUpdateLayout({ brandLogoImage: load.target?.result as string, brandMarkMode: 'logo' })
    }
    reader.readAsDataURL(file)
    event.target.value = ''
  }
  return (
    <div className="space-y-2.5">
      <CopyItemPosition itemId="logo" layoutConfig={layoutConfig} onUpdateLayout={onUpdateLayout} />
      <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-border/60 bg-muted/40 p-1">
        <button
          type="button"
          onClick={() => onUpdateLayout({ brandMarkMode: 'logo' })}
          className={`flex items-center justify-center rounded-md py-1 text-[10px] font-semibold transition-all ${
            brandMode === 'logo' ? 'bg-white text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          Logo
        </button>
        <button
          type="button"
          onClick={() => onUpdateLayout({ brandMarkMode: 'text' })}
          className={`flex items-center justify-center rounded-md py-1 text-[10px] font-semibold transition-all ${
            brandMode === 'text' ? 'bg-white text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          Teks
        </button>
      </div>
      <input
        ref={logoInputRef}
        type="file"
        accept=".svg,image/svg+xml,.webp,image/webp,image/png,image/jpeg,image/gif,image/*"
        className="hidden"
        onChange={onLogoFile}
      />
      {brandMode === 'logo' ? (
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => logoInputRef.current?.click()}
            className="group relative flex size-12 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-dashed border-border bg-white p-1 shadow-sm transition-colors hover:border-foreground/40"
            title="Upload Brand Logo"
          >
            {layoutConfig.brandLogoImage ? (
              <img src={layoutConfig.brandLogoImage} alt="Brand Logo" className="size-full object-contain" />
            ) : (
              <div className="flex flex-col items-center justify-center text-muted-foreground/60 group-hover:text-foreground">
                <Plus className="size-4" />
                <span className="text-[8px] font-semibold">LOGO</span>
              </div>
            )}
          </button>
          <div className="flex min-w-0 flex-1 flex-col justify-center gap-1">
            <div className="flex items-center justify-between">
              <span className="truncate text-xs font-semibold text-foreground">
                {layoutConfig.brandLogoImage ? 'Custom Logo' : 'Belum ada logo'}
              </span>
              {layoutConfig.brandLogoImage && (
                <button
                  type="button"
                  onClick={() => onUpdateLayout({ brandLogoImage: undefined })}
                  className="text-[10px] font-medium text-rose-500 hover:text-rose-600"
                >
                  Hapus
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => logoInputRef.current?.click()}
              className="inline-flex items-center justify-center rounded border border-border/80 bg-white px-2 py-1 text-[11px] font-medium text-foreground shadow-xs transition-colors hover:bg-muted/30"
            >
              {layoutConfig.brandLogoImage ? 'Ganti Logo' : 'Upload Logo'}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <div>
            <span className="mb-1 block text-[11px] font-medium text-foreground">Brand Name</span>
            <input
              type="text"
              value={layoutConfig.customBrandText ?? 'COMPLEX'}
              onPointerDown={(event) => event.stopPropagation()}
              onChange={(e) => onUpdateLayout({ customBrandText: e.target.value })}
              placeholder="Brand name..."
              className="relative z-10 h-7 w-full rounded border border-border bg-white px-2 text-[11px] outline-none select-text focus:border-foreground"
            />
          </div>
          <ProductTypeRow
            label="Typography"
            id="logo"
            layoutConfig={layoutConfig}
            inherit={{
              fontWeight: logoType.fontWeight,
              fontSize: logoType.fontSize,
              color: logoType.color,
            }}
            onUpdateLayout={onUpdateLayout}
          />
        </div>
      )}
    </div>
  )
}

export function ProductTypeSettings({
  layoutConfig,
  onUpdateLayout,
}: {
  layoutConfig: TemplateElementLayout
  onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void
}) {
  const inherit = productTypeInherit(getItemZone(layoutConfig, 'product_info'))
  const alignChoice = layoutConfig.copyStyles?.product_headline?.align ?? 'auto'
  const setAlign = (align: CopyAlign) => {
    onUpdateLayout({
      copyStyles: {
        ...layoutConfig.copyStyles,
        product_headline: { ...layoutConfig.copyStyles?.product_headline, align },
        product_desc: { ...layoutConfig.copyStyles?.product_desc, align },
      },
    })
  }
  return (
    <div className="space-y-3">
      <CopyItemPosition
        itemId="product_info"
        layoutConfig={layoutConfig}
        onUpdateLayout={onUpdateLayout}
      />
      <div className="flex items-center gap-2">
        <span className="w-14 shrink-0 text-[10px] text-muted-foreground">Align</span>
        <div className="flex min-w-0 flex-1 rounded-md bg-muted p-0.5">
          {(
            [
              ['auto', 'Auto'],
              ['left', <AlignLeft key="l" className="size-3.5" />],
              ['center', <TextAlignCenter key="c" className="size-3.5" />],
              ['right', <AlignRight key="r" className="size-3.5" />],
              ['justify', <TextAlignJustify key="j" className="size-3.5" />],
            ] as const
          ).map(([id, icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setAlign(id)}
              className={`inline-flex h-6 min-w-6 flex-1 items-center justify-center rounded-md text-[10px] font-semibold ${
                alignChoice === id ? 'bg-white text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {icon}
            </button>
          ))}
        </div>
      </div>
      <ProductTypeRow
        label="Name"
        id="product_headline"
        layoutConfig={layoutConfig}
        inherit={inherit.product_headline}
        onUpdateLayout={onUpdateLayout}
      />
      <ProductTypeRow
        label="Desc"
        id="product_desc"
        layoutConfig={layoutConfig}
        inherit={inherit.product_desc}
        onUpdateLayout={onUpdateLayout}
      />
    </div>
  )
}

function ProductTypeRow({
  label,
  id,
  layoutConfig,
  inherit,
  onUpdateLayout,
  showColor = true,
  showReset = true,
}: {
  label: string
  id: 'product_headline' | 'product_desc' | 'clipart_badge' | 'logo'
  layoutConfig: TemplateElementLayout
  inherit: { fontWeight: number; fontSize: number; color: string }
  onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void
  showColor?: boolean
  showReset?: boolean
}) {
  const saved = layoutConfig.copyStyles?.[id]
  const value = { ...inherit, ...saved }
  const patch = (next: { fontWeight?: number; fontSize?: number; color?: string }) => {
    onUpdateLayout({
      copyStyles: {
        ...layoutConfig.copyStyles,
        [id]: { ...saved, ...next },
      },
    })
  }
  const reset = () => {
    const copyStyles = { ...layoutConfig.copyStyles }
    delete copyStyles[id]
    onUpdateLayout({ copyStyles })
  }
  const sizes = [...new Set([value.fontSize, ...COPY_SIZE_OPTIONS])].sort((a, b) => a - b)
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-semibold text-muted-foreground">{label}</span>
        {showReset && (
          <button
            type="button"
            onClick={reset}
            disabled={!saved}
            className="text-[10px] font-medium text-muted-foreground hover:text-foreground disabled:opacity-30"
          >
            Reset
          </button>
        )}
      </div>
      <div className={`grid gap-1 ${showColor ? 'grid-cols-[1fr_44px_28px]' : 'grid-cols-[1fr_44px]'}`}>
        <select
          value={value.fontWeight}
          onChange={(e) => patch({ fontWeight: Number(e.target.value) })}
          className="h-7 rounded-md border border-border/70 bg-white px-1 text-[10px] outline-none"
        >
          {COPY_WEIGHT_OPTIONS.map((weight) => (
            <option key={weight.id} value={weight.id}>
              {weight.label}
            </option>
          ))}
        </select>
        <select
          value={value.fontSize}
          onChange={(e) => patch({ fontSize: Number(e.target.value) })}
          className="h-7 rounded-md border border-border/70 bg-white px-1 text-[10px] outline-none"
        >
          {sizes.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>
        {showColor && (
          <input
            type="color"
            value={value.color.slice(0, 7)}
            onChange={(e) => patch({ color: e.target.value })}
            className="size-7 cursor-pointer rounded-sm border-0 bg-transparent p-0"
          />
        )}
      </div>
    </div>
  )
}

export function BadgeSettings({
  products,
  onUpdateProduct,
  layoutConfig,
  onUpdateLayout,
}: {
  products: ProductItemData[]
  onUpdateProduct: (id: string, patch: Partial<ProductItemData>) => void
  layoutConfig: TemplateElementLayout
  onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void
}) {
  const inherit = resolveCopyStyle('clipart_badge', layoutConfig)
  const patchBadge = (productId: string, current: ProductBadge | undefined, next: Partial<ProductBadge>) => {
    const kind = next.kind ?? current?.kind ?? 'none'
    if (kind === 'none') {
      onUpdateProduct(productId, { badge: undefined })
      return
    }
    onUpdateProduct(productId, { badge: { ...current, ...next, kind } })
  }
  return (
    <div className="space-y-2">
      <CopyItemPosition
        itemId="clipart_badge"
        layoutConfig={layoutConfig}
        onUpdateLayout={onUpdateLayout}
      />
      <span className="text-[10px] font-semibold text-muted-foreground">Badge</span>
      <div className="space-y-2.5">
        {products.map((product, index) => {
          const kind = product.badge?.kind ?? 'none'
          const look = product.badge ? resolveBadgeLook(product.badge) : null
          return (
            <div
              key={product.id}
              className={`space-y-1 ${index > 0 ? 'border-t border-neutral-200 pt-2.5' : ''}`}
            >
              <div className="flex items-center gap-1.5">
                {product.image ? (
                  <img src={product.image} alt="" className="size-6 shrink-0 rounded object-cover" />
                ) : (
                  <span className="size-6 shrink-0 rounded bg-muted" />
                )}
                <span className="min-w-0 flex-1 truncate text-[11px] font-medium">
                  {product.headline || 'Product'}
                </span>
                <button
                  type="button"
                  title="Reset badge"
                  disabled={kind === 'none'}
                  onClick={() =>
                    onUpdateProduct(product.id, {
                      badge: kind === 'none' ? undefined : { kind },
                    })
                  }
                  className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
                >
                  <ArrowClockwise className="size-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-1">
                <select
                  value={kind}
                  onChange={(e) => {
                    const next = e.target.value as BadgeKind
                    if (next === 'none') {
                      onUpdateProduct(product.id, { badge: undefined })
                      return
                    }
                    patchBadge(product.id, product.badge, {
                      kind: next,
                      text: next === 'custom' ? product.badge?.text ?? '' : product.badge?.text,
                    })
                  }}
                  className="h-6 min-w-0 flex-1 rounded-md border border-border bg-white px-1 text-[11px] outline-none"
                >
                  {BADGE_KIND_OPTIONS.map((opt) => (
                    <option key={opt.kind} value={opt.kind}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {look && (
                  <BadgeLookPicks
                    icon={look.icon}
                    shape={look.shape}
                    bg={look.bg}
                    color={look.color}
                    onIcon={(icon) => patchBadge(product.id, product.badge, { icon })}
                    onShape={(shape) => patchBadge(product.id, product.badge, { shape })}
                    onBg={(bg) => patchBadge(product.id, product.badge, { bg })}
                    onColor={(color) => patchBadge(product.id, product.badge, { color })}
                  />
                )}
              </div>
              {kind === 'custom' && (
                <textarea
                  value={product.badge?.text ?? ''}
                  placeholder="Badge text — Enter for new line"
                  rows={3}
                  onChange={(e) => patchBadge(product.id, product.badge, { text: e.target.value })}
                  className="w-full resize-y rounded-md border border-border px-1 py-1 text-[11px] leading-tight outline-none"
                />
              )}
            </div>
          )
        })}
      </div>
      <div className="border-t border-border/50 pt-2">
        <ProductTypeRow
          label="Typography"
          id="clipart_badge"
          layoutConfig={layoutConfig}
          inherit={{ fontWeight: inherit.fontWeight, fontSize: inherit.fontSize, color: inherit.color }}
          onUpdateLayout={onUpdateLayout}
          showColor={false}
        />
      </div>
    </div>
  )
}
