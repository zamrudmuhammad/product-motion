import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import {
  AlignBottom,
  AlignTop,
  ArrowClockwise,
  DotsSixVertical,
  EyeSlash,
  Gear,
  Image,
  Package,
  Plus,
  SlidersHorizontal,
  Square,
  Star,
  X,
} from '@phosphor-icons/react'
import { AccordionSection } from '../common/AccordionSection'
import {
  LAYOUT_ITEM_BY_ID,
  defaultLayoutPlacement,
  getItemZone,
  itemsInZone,
  moveLayoutItem,
  resolveBrandMarkMode,
  type CanvasZone,
  type ClipartBadge,
  type LayoutItemId,
  type ProductItemData,
  type TemplateElementLayout,
} from './templates-engine'

export interface LeftPanelProps {
  products: ProductItemData[]
  onUpdateProduct: (id: string, patch: Partial<ProductItemData>) => void
  onAddProduct: () => void
  onDeleteProduct: (id: string) => void
  onReorderProducts: (newProducts: ProductItemData[]) => void
  layoutConfig: TemplateElementLayout
  onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void
}

function zoneElementAtPoint(frame: HTMLElement | null, x: number, y: number) {
  if (!frame) return null
  const frameRect = frame.getBoundingClientRect()
  if (x < frameRect.left - 12 || x > frameRect.right + 12) return null

  const zones = Array.from(frame.querySelectorAll<HTMLElement>('[data-layout-zone]'))
  if (zones.length === 0) return null

  // Lowest zone wins so Hidden is not covered by Footer at the shared edge.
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

export function LeftPanel({
  products,
  onUpdateProduct,
  onAddProduct,
  onDeleteProduct,
  onReorderProducts,
  layoutConfig,
  onUpdateLayout,
}: LeftPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const logoInputRef = useRef<HTMLInputElement>(null)
  const activeUploadId = useRef<string | null>(null)
  const [draggedProductIndex, setDraggedProductIndex] = useState<number | null>(null)
  const [draggedLayoutItem, setDraggedLayoutItem] = useState<LayoutItemId | null>(null)
  const draggedLayoutItemRef = useRef<LayoutItemId | null>(null)
  const layoutConfigRef = useRef(layoutConfig)
  if (!draggedLayoutItemRef.current) {
    layoutConfigRef.current = layoutConfig
  }
  const layoutFrameRef = useRef<HTMLDivElement>(null)
  const layoutScrollRef = useRef<HTMLDivElement>(null)
  const layoutScrollInnerRef = useRef<HTMLDivElement>(null)
  const layoutGutterRef = useRef<HTMLDivElement>(null)
  const layoutGutterSpacerRef = useRef<HTMLDivElement>(null)
  const layoutScrollTopRef = useRef<number | null>(null)
  const layoutFlipFirstRef = useRef<Map<string, { x: number; y: number }> | null>(null)

  useEffect(() => {
    const content = layoutScrollRef.current
    const inner = layoutScrollInnerRef.current
    const gutter = layoutGutterRef.current
    const spacer = layoutGutterSpacerRef.current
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

  useLayoutEffect(() => {
    const scroll = layoutScrollRef.current
    if (scroll && layoutScrollTopRef.current != null) {
      scroll.scrollTop = layoutScrollTopRef.current
      if (layoutGutterRef.current) {
        layoutGutterRef.current.scrollTop = layoutScrollTopRef.current
      }
    }
    const first = layoutFlipFirstRef.current
    if (!first) return
    animateLayoutFlip(layoutFrameRef.current, first, draggedLayoutItemRef.current)
    layoutFlipFirstRef.current = null
  }, [layoutConfig.slots, layoutConfig.layoutOrder])

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !activeUploadId.current) return
    const targetId = activeUploadId.current
    const reader = new FileReader()
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string
      onUpdateProduct(targetId, { image: dataUrl })
    }
    reader.readAsDataURL(file)
    activeUploadId.current = null
    e.target.value = ''
  }

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    // Gunakan Data URL (Base64) agar permanen dan bisa disimpan di LocalStorage
    const reader = new FileReader()
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string
      onUpdateLayout({ brandLogoImage: dataUrl, brandMarkMode: 'logo' })
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  // Product Reordering Handlers
  const handleProductDragStart = (index: number) => {
    setDraggedProductIndex(index)
  }

  const handleProductDragOver = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault()
    if (draggedProductIndex === null || draggedProductIndex === targetIndex) return
    const updated = [...products]
    const [movedItem] = updated.splice(draggedProductIndex, 1)
    updated.splice(targetIndex, 0, movedItem)
    setDraggedProductIndex(targetIndex)
    onReorderProducts(updated)
  }

  // Layout Element Drop to Zone Handler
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
    const fromIndex = itemsInZone(layout, targetZone).findIndex((item) => item.id === itemId)
    if (getItemZone(layout, itemId) === targetZone && fromIndex === nextIndex) return
    const next = moveLayoutItem(layout, itemId, targetZone, nextIndex)
    layoutConfigRef.current = { ...layout, ...next }
    layoutFlipFirstRef.current = snapshotLayoutRows(layoutFrameRef.current)
    layoutScrollTopRef.current = layoutScrollRef.current?.scrollTop ?? 0
    onUpdateLayout(next)
  }

  const handleLayoutPointerDown = (e: React.PointerEvent, itemId: LayoutItemId) => {
    if (e.button !== 0) return
    e.preventDefault()
    // Capture on the frame, not the row. Reparenting the row (Card → Footer → Hidden)
    // destroys the original node and would drop row-level capture after one hop.
    layoutFrameRef.current?.setPointerCapture(e.pointerId)
    draggedLayoutItemRef.current = itemId
    layoutScrollTopRef.current = layoutScrollRef.current?.scrollTop ?? 0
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

  const brandMode = resolveBrandMarkMode(layoutConfig)

  const layoutZones: {
    id: CanvasZone
    label: string
    icon: ReactNode
  }[] = [
    { id: 'header', label: 'Header', icon: <AlignTop className="size-3.5" /> },
    { id: 'product_card', label: 'Card', icon: <Square className="size-3.5" /> },
    { id: 'footer', label: 'Footer', icon: <AlignBottom className="size-3.5" /> },
    { id: 'hidden', label: 'Hidden', icon: <EyeSlash className="size-3.5" /> },
  ]

  return (
    <aside className="flex min-h-0 w-60 shrink-0 overflow-hidden rounded-t-lg bg-[#f5f5f5]">
      <div className="min-h-0 min-w-0 flex-1 overflow-hidden rounded-t-lg">
      <div
        ref={layoutScrollRef}
        className="[overflow-anchor:none] h-full overflow-y-auto p-3 pt-0 pr-0 pl-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
      >
      <div ref={layoutScrollInnerRef} className="space-y-3">
        
        {/* Accordion 0: Brand mark (logo or text) */}
        <div className="overflow-hidden rounded-lg bg-[#d4d4d4]">
          <AccordionSection
            title="Brand"
            icon={<Image className="size-4" />}
            defaultOpen
          >
            <div className="p-1 space-y-2.5">
              <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-muted/40 p-1 border border-border/60">
                <button
                  type="button"
                  onClick={() => onUpdateLayout({ brandMarkMode: 'logo' })}
                  className={`flex items-center justify-center rounded-md py-1 text-[10px] font-semibold transition-all ${
                    brandMode === 'logo'
                      ? 'bg-white text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Logo
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateLayout({ brandMarkMode: 'text' })}
                  className={`flex items-center justify-center rounded-md py-1 text-[10px] font-semibold transition-all ${
                    brandMode === 'text'
                      ? 'bg-white text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Teks
                </button>
              </div>

              {brandMode === 'logo' ? (
                <div className="flex items-center gap-3">
                  <div
                    onClick={() => logoInputRef.current?.click()}
                    className="group relative flex size-12 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-dashed border-border bg-white p-1 shadow-sm transition-colors hover:border-foreground/40"
                    title="Upload Brand Logo"
                  >
                    {layoutConfig.brandLogoImage ? (
                      <img
                        src={layoutConfig.brandLogoImage}
                        alt="Brand Logo"
                        className="size-full object-contain"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center text-muted-foreground/60 group-hover:text-foreground">
                        <Plus className="size-4" />
                        <span className="text-[8px] font-semibold">LOGO</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-center gap-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-foreground truncate">
                        {layoutConfig.brandLogoImage ? 'Custom Logo' : 'Belum ada logo'}
                      </span>
                      {layoutConfig.brandLogoImage && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateLayout({
                              brandLogoImage: undefined,
                            })
                          }
                          className="text-[10px] text-rose-500 hover:text-rose-600 font-medium"
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      className="inline-flex items-center justify-center rounded bg-white px-2 py-1 text-[11px] font-medium text-foreground shadow-xs border border-border/80 hover:bg-muted/30 transition-colors"
                    >
                      {layoutConfig.brandLogoImage ? 'Ganti Logo' : 'Upload Logo'}
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <span className="text-[11px] font-medium text-foreground block mb-1">
                    Brand Name / CTA
                  </span>
                  <input
                    type="text"
                    value={layoutConfig.customBrandText || 'COMPLEX'}
                    onChange={(e) => onUpdateLayout({ customBrandText: e.target.value })}
                    placeholder="Brand name..."
                    className="h-7 w-full rounded border border-border bg-white px-2 text-[11px] outline-none focus:border-foreground"
                  />
                </div>
              )}
            </div>
          </AccordionSection>
        </div>

        {/* Accordion 1: Produk List */}
        <div className="overflow-hidden rounded-lg bg-[#d4d4d4]">
          <AccordionSection
            title={`Produk (${products.length})`}
            icon={<Package className="size-4" />}
            defaultOpen
            footer={
              <div className="flex items-stretch gap-1">
                <button
                  type="button"
                  onClick={onAddProduct}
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
            <div className="divide-y divide-border/30 rounded-lg border-0 px-0">
              {products.map((item, index) => (
                <div
                  key={item.id}
                  draggable
                  onDragStart={() => handleProductDragStart(index)}
                  onDragOver={(e) => handleProductDragOver(e, index)}
                  onDragEnd={() => setDraggedProductIndex(null)}
                  className={`flex items-center p-1.5 px-0 transition-all ${
                    draggedProductIndex === index ? 'opacity-40 bg-muted/40' : 'hover:bg-muted/20'
                  }`}
                >
                  <div className="cursor-grab active:cursor-grabbing p-0.5" title="Drag to reorder">
                    <DotsSixVertical className="size-4 shrink-0 text-muted-foreground/70 hover:text-muted-foreground" />
                  </div>
                  
                  {/* Thumbnail */}
                  <label
                    onClick={() => {
                      activeUploadId.current = item.id
                    }}
                    className="relative size-10 shrink-0 cursor-pointer overflow-hidden rounded-md bg-muted-foreground/15 transition-transform hover:scale-105"
                    title="Upload product image"
                  >
                    {item.image ? (
                      <img src={item.image} alt={item.headline} className="size-full object-cover" />
                    ) : (
                      <Plus className="absolute left-1/2 top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 text-muted-foreground/70" />
                    )}
                  </label>

                  {/* Headline & Description */}
                  <div className="ml-2 flex flex-1 flex-col">
                    <input
                      type="text"
                      value={item.headline}
                      onChange={(e) => onUpdateProduct(item.id, { headline: e.target.value })}
                      placeholder="Headline"
                      className="w-full bg-transparent px-1 py-0.5 text-xs font-medium text-foreground placeholder:text-foreground/70 outline-none"
                    />
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) => onUpdateProduct(item.id, { description: e.target.value })}
                      placeholder="Description"
                      className="w-full bg-transparent px-1 py-0.5 text-xs text-muted-foreground/70 placeholder:text-muted-foreground/70 outline-none"
                    />
                  </div>

                  {/* Star & Delete */}
                  <div className="flex shrink-0 items-center">
                    <button
                      type="button"
                      onClick={() => onUpdateProduct(item.id, { isHighlighted: !item.isHighlighted })}
                      className={`rounded p-1 transition-colors ${
                        item.isHighlighted
                          ? 'text-amber-500 hover:text-amber-600'
                          : 'text-muted-foreground/60 hover:text-foreground'
                      }`}
                      aria-label="Highlight product"
                    >
                      <Star className="size-3.5" weight={item.isHighlighted ? 'fill' : 'regular'} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteProduct(item.id)}
                      disabled={products.length <= 1}
                      className="rounded p-1 text-muted-foreground/60 transition-colors hover:bg-muted hover:text-destructive disabled:opacity-30"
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

        <AccordionSection
          title="Layout"
          icon={<SlidersHorizontal className="size-4" />}
          defaultOpen
        >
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
              {layoutZones.map((zone) => {
                const items = itemsInZone(layoutConfig, zone.id)
                return (
                  <div
                    key={zone.id}
                    data-layout-zone={zone.id}
                    className={`p-1.5 ${zone.id === 'hidden' ? 'border-t border-border/60' : ''}`}
                  >
                    <div className={`mb-1 flex items-center gap-1.5 px-1 py-0.5 text-[11px] font-medium text-muted-foreground ${zone.id === 'header' ? 'pr-7' : ''}`}>
                      {zone.icon}
                      {zone.label}
                    </div>
                    <div
                      data-layout-list
                      className="flex min-h-8 flex-col gap-1"
                    >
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

            <div className="border-t border-border/40 pt-2.5 space-y-2.5">
              <div>
                <span className="text-[11px] font-medium text-foreground block mb-1.5">Spacing</span>
                <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-muted/40 p-1 border border-border/60">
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

              <div>
                <span className="text-[11px] font-medium text-foreground block mb-1">
                  {LAYOUT_ITEM_BY_ID.title.label}
                </span>
                <input
                  type="text"
                  value={layoutConfig.customTitleText || 'Accessories'}
                  onChange={(e) => onUpdateLayout({ customTitleText: e.target.value })}
                  placeholder={`${LAYOUT_ITEM_BY_ID.title.label}...`}
                  className="h-7 w-full rounded border border-border bg-white px-2 text-[11px] outline-none focus:border-foreground"
                />
              </div>

              <div>
                <span className="text-[11px] font-medium text-foreground block mb-1">Badge</span>
                <select
                  value={layoutConfig.clipartBadge}
                  onChange={(e) => onUpdateLayout({ clipartBadge: e.target.value as ClipartBadge })}
                  className="h-7 w-full rounded border border-border bg-white px-2 text-[11px] font-medium text-foreground outline-none focus:border-foreground"
                >
                  <option value="none">None</option>
                  <option value="best_seller">Best Seller</option>
                  <option value="new_arrival">New Drop</option>
                  <option value="discount_50">50% OFF</option>
                  <option value="limited_edition">Limited</option>
                </select>
              </div>
            </div>
          </div>
        </AccordionSection>

        {/* Hidden File Input for Image Upload */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".svg,image/svg+xml,.webp,image/webp,image/png,image/jpeg,image/gif,image/*"
          onChange={handleImageUpload}
          className="hidden"
        />

        {/* Hidden File Input for Brand Logo Upload */}
        <input
          ref={logoInputRef}
          type="file"
          accept=".svg,image/svg+xml,.webp,image/webp,image/png,image/jpeg,image/gif,image/*"
          onChange={handleLogoUpload}
          className="hidden"
        />

        <AccordionSection title="Library" icon={<Image className="size-4" />}>
          <div className="py-6 text-center text-xs text-muted-foreground">Empty</div>
        </AccordionSection>
      </div>
      </div>
      </div>
      <div
        ref={layoutGutterRef}
        className="w-2.5 shrink-0 overflow-y-auto overflow-x-hidden [overflow-anchor:none] [scrollbar-color:rgba(0,0,0,0.28)_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-black/25 [&::-webkit-scrollbar-track]:bg-transparent"
      >
        <div ref={layoutGutterSpacerRef} aria-hidden className="w-px" />
      </div>
    </aside>
  )
}
