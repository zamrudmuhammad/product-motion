import { useRef, useState } from 'react'
import {
  DotsSixVertical,
  Gear,
  HandGrabbing,
  Image,
  Package,
  Plus,
  SlidersHorizontal,
  Star,
  X,
} from '@phosphor-icons/react'
import { AccordionSection } from '../common/AccordionSection'
import {
  LAYOUT_ITEM_BY_ID,
  LAYOUT_ITEMS,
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
      onUpdateLayout({ brandLogoImage: dataUrl })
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
  const handleDropToZone = (targetZone: CanvasZone) => {
    if (!draggedLayoutItem) return
    onUpdateLayout({
      slots: {
        ...layoutConfig.slots,
        [draggedLayoutItem]: targetZone,
      },
    })
    setDraggedLayoutItem(null)
  }

  const getItemsInZone = (zone: CanvasZone) => {
    return LAYOUT_ITEMS.filter(
      (item) => (layoutConfig.slots[item.id] || item.zone) === zone,
    )
  }

  return (
    <aside className="flex w-60 shrink-0 flex-col overflow-hidden rounded-t-lg bg-[#f5f5f5]">
      <div className="space-y-3 overflow-y-auto p-3 pt-0 pr-0 pl-0">
        
        {/* Accordion 0: Brand Logo Upload & Config */}
        <div className="overflow-hidden rounded-lg bg-[#d4d4d4]">
          <AccordionSection
            title="Brand Logo"
            icon={<Image className="size-4" />}
            defaultOpen
          >
            <div className="p-1 space-y-2.5">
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
                      {layoutConfig.brandLogoImage ? 'Custom Logo' : 'Logo Default'}
                    </span>
                    {layoutConfig.brandLogoImage && (
                      <button
                        type="button"
                        onClick={() => onUpdateLayout({ brandLogoImage: undefined })}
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

        {/* Accordion 2: Scalable Drag & Drop Zone Layout Organizer */}
        <AccordionSection
          title="Drag & Drop Layout Zones"
          icon={<SlidersHorizontal className="size-4" />}
          defaultOpen
        >
          <div className="space-y-3 pt-1 text-xs">
            {/* Drop Zone: 1. Header (Top) */}
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDropToZone('header')}
              className="rounded-lg border-2 border-dashed border-border/80 bg-muted/20 p-2 transition-colors hover:border-foreground/40 hover:bg-muted/40"
            >
              <div className="mb-1.5 flex items-center justify-between">
                <span className="font-semibold text-foreground text-[11px]">1. 📌 Header (Top Zone)</span>
                <span className="text-[9px] font-mono text-muted-foreground">TOP</span>
              </div>
              <div className="flex flex-wrap gap-1 min-h-[26px] items-center">
                {getItemsInZone('header').map((item) => (
                  <div
                    key={item.id}
                    draggable
                    onDragStart={() => setDraggedLayoutItem(item.id)}
                    className="flex cursor-grab items-center gap-1 rounded bg-white px-2 py-0.5 text-[10px] font-medium text-foreground shadow-sm border border-border/70 active:cursor-grabbing hover:bg-muted/50"
                  >
                    <HandGrabbing className="size-3 text-muted-foreground" />
                    {item.label}
                  </div>
                ))}
                {getItemsInZone('header').length === 0 && (
                  <span className="text-[10px] text-muted-foreground/60 italic pl-1">Drop item di sini...</span>
                )}
              </div>
            </div>

            {/* Drop Zone: 2. Inside Product Card (Stage) */}
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDropToZone('product_card')}
              className="rounded-lg border-2 border-dashed border-border/80 bg-muted/20 p-2 transition-colors hover:border-foreground/40 hover:bg-muted/40"
            >
              <div className="mb-1.5 flex items-center justify-between">
                <span className="font-semibold text-foreground text-[11px]">2. 🃏 Inside Card Zone</span>
                <span className="text-[9px] font-mono text-muted-foreground">STAGE</span>
              </div>
              <div className="flex flex-wrap gap-1 min-h-[26px] items-center">
                {getItemsInZone('product_card').map((item) => (
                  <div
                    key={item.id}
                    draggable
                    onDragStart={() => setDraggedLayoutItem(item.id)}
                    className="flex cursor-grab items-center gap-1 rounded bg-white px-2 py-0.5 text-[10px] font-medium text-foreground shadow-sm border border-border/70 active:cursor-grabbing hover:bg-muted/50"
                  >
                    <HandGrabbing className="size-3 text-muted-foreground" />
                    {item.label}
                  </div>
                ))}
                {getItemsInZone('product_card').length === 0 && (
                  <span className="text-[10px] text-muted-foreground/60 italic pl-1">Drop item di sini...</span>
                )}
              </div>
            </div>

            {/* Drop Zone: 3. Footer (Bottom) */}
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDropToZone('footer')}
              className="rounded-lg border-2 border-dashed border-border/80 bg-muted/20 p-2 transition-colors hover:border-foreground/40 hover:bg-muted/40"
            >
              <div className="mb-1.5 flex items-center justify-between">
                <span className="font-semibold text-foreground text-[11px]">3. 📌 Footer (Bottom Zone)</span>
                <span className="text-[9px] font-mono text-muted-foreground">BOTTOM</span>
              </div>
              <div className="flex flex-wrap gap-1 min-h-[26px] items-center">
                {getItemsInZone('footer').map((item) => (
                  <div
                    key={item.id}
                    draggable
                    onDragStart={() => setDraggedLayoutItem(item.id)}
                    className="flex cursor-grab items-center gap-1 rounded bg-white px-2 py-0.5 text-[10px] font-medium text-foreground shadow-sm border border-border/70 active:cursor-grabbing hover:bg-muted/50"
                  >
                    <HandGrabbing className="size-3 text-muted-foreground" />
                    {item.label}
                  </div>
                ))}
                {getItemsInZone('footer').length === 0 && (
                  <span className="text-[10px] text-muted-foreground/60 italic pl-1">Drop item di sini...</span>
                )}
              </div>
            </div>

            {/* Drop Zone: 4. Hidden Items (Unused) */}
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDropToZone('hidden')}
              className="rounded-lg border-2 border-dashed border-rose-200 bg-rose-50/40 p-2 transition-colors hover:border-rose-300"
            >
              <div className="mb-1.5 flex items-center justify-between">
                <span className="font-semibold text-rose-700 text-[11px]">🚫 Sembunyikan (Hidden)</span>
                <span className="text-[9px] font-mono text-rose-500">OFF</span>
              </div>
              <div className="flex flex-wrap gap-1 min-h-[26px] items-center">
                {getItemsInZone('hidden').map((item) => (
                  <div
                    key={item.id}
                    draggable
                    onDragStart={() => setDraggedLayoutItem(item.id)}
                    className="flex cursor-grab items-center gap-1 rounded bg-white px-2 py-0.5 text-[10px] font-medium text-rose-700 shadow-sm border border-rose-200 active:cursor-grabbing hover:bg-rose-50"
                  >
                    <HandGrabbing className="size-3 text-rose-400" />
                    {item.label}
                  </div>
                ))}
                {getItemsInZone('hidden').length === 0 && (
                  <span className="text-[10px] text-rose-400/60 italic pl-1">Tarik ke sini untuk sembunyikan</span>
                )}
              </div>
            </div>

            {/* Input Teks Tambahan & Spacing Mode */}
            <div className="border-t border-border/40 pt-2.5 space-y-2.5">
              {/* Mode Spacing Antar Zona */}
              <div>
                <span className="text-[11px] font-medium text-foreground block mb-1.5">Jarak Antar Zona (Layout)</span>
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
                    ↔️ Berpisah (Top/Bottom)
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
                    ↕️ Berdekatan (Center)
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
                <span className="text-[11px] font-medium text-foreground block mb-1">Badge Promo</span>
                <select
                  value={layoutConfig.clipartBadge}
                  onChange={(e) => onUpdateLayout({ clipartBadge: e.target.value as ClipartBadge })}
                  className="h-7 w-full rounded border border-border bg-white px-2 text-[11px] font-medium text-foreground outline-none focus:border-foreground"
                >
                  <option value="none">None</option>
                  <option value="best_seller">🔥 Best Seller</option>
                  <option value="new_arrival">✨ New Drop</option>
                  <option value="discount_50">🏷️ 50% OFF</option>
                  <option value="limited_edition">💎 Limited</option>
                </select>
              </div>

              <div>
                <span className="text-[11px] font-medium text-foreground block mb-1">Brand Name / CTA</span>
                <input
                  type="text"
                  value={layoutConfig.customBrandText || 'COMPLEX'}
                  onChange={(e) => onUpdateLayout({ customBrandText: e.target.value })}
                  placeholder="Brand name..."
                  className="h-7 w-full rounded border border-border bg-white px-2 text-[11px] outline-none focus:border-foreground"
                />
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
    </aside>
  )
}
