import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  AlignLeft,
  AlignRight,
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
  type CopyAlign,
  type TemplateElementLayout,
} from '../templates-engine'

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
}: {
  label: string
  id: 'product_headline' | 'product_desc'
  layoutConfig: TemplateElementLayout
  inherit: { fontWeight: number; fontSize: number; color: string }
  onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void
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
        <button
          type="button"
          onClick={reset}
          disabled={!saved}
          className="text-[10px] font-medium text-muted-foreground hover:text-foreground disabled:opacity-30"
        >
          Reset
        </button>
      </div>
      <div className="grid grid-cols-[1fr_44px_28px] gap-1">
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
        <input
          type="color"
          value={value.color.slice(0, 7)}
          onChange={(e) => patch({ color: e.target.value })}
          className="size-7 cursor-pointer rounded-sm border-0 bg-transparent p-0"
        />
      </div>
    </div>
  )
}
