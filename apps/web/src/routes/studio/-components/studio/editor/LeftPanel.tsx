import { useEffect, useRef, useState } from 'react'
import {
  ArrowCounterClockwise,
  DotsSixVertical,
  Gear,
  Image,
  Layout,
  Package,
  Plus,
  VideoCamera,
  X,
} from '@phosphor-icons/react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@product-show/ui/components/alert-dialog'
import { AccordionSection } from '../common/AccordionSection'
import { TEMPLATE_LIST, type ProductItemData, type TemplateCategory } from './templates-engine'

const TEMPLATE_CATEGORIES: { id: TemplateCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'ecommerce', label: 'E-Comm' },
  { id: 'fashion', label: 'Fashion' },
  { id: 'social', label: 'Reels' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'cinematic', label: 'Cinema' },
]

function TemplateCard({
  title,
  active = false,
  onClick,
}: {
  title: string
  active?: boolean
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex flex-col items-center gap-1.5 text-center focus:outline-none"
    >
      <div
        className={`flex aspect-[4/3] w-full items-center justify-center rounded-lg transition-colors ${
          active
            ? 'bg-primary/10 text-primary ring-2 ring-primary'
            : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
        }`}
      >
        <VideoCamera className="size-5" />
      </div>
      <p
        className={`w-full truncate text-[10px] font-medium leading-tight ${
          active ? 'text-foreground font-semibold' : 'text-muted-foreground group-hover:text-foreground'
        }`}
        title={title}
      >
        {title}
      </p>
    </button>
  )
}

export interface LeftPanelProps {
  products: ProductItemData[]
  onUpdateProduct: (id: string, patch: Partial<ProductItemData>) => void
  onAddProduct: () => void
  onDeleteProduct: (id: string) => void
  onReorderProducts: (newProducts: ProductItemData[]) => void
  onResetProducts: () => void
  selectedTemplateId: string
  onSelectTemplate: (templateId: string) => void
}

export function LeftPanel({
  products,
  onUpdateProduct,
  onAddProduct,
  onDeleteProduct,
  onReorderProducts,
  onResetProducts,
  selectedTemplateId,
  onSelectTemplate,
}: LeftPanelProps) {

  const fileInputRef = useRef<HTMLInputElement>(null)
  const activeUploadId = useRef<string | null>(null)
  const [draggedProductIndex, setDraggedProductIndex] = useState<number | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<TemplateCategory>('all')
  const [resetDialogOpen, setResetDialogOpen] = useState(false)
  const layoutScrollRef = useRef<HTMLDivElement>(null)
  const layoutScrollInnerRef = useRef<HTMLDivElement>(null)
  const layoutGutterRef = useRef<HTMLDivElement>(null)
  const layoutGutterSpacerRef = useRef<HTMLDivElement>(null)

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

  const filteredTemplates =
    selectedCategory === 'all'
      ? TEMPLATE_LIST
      : TEMPLATE_LIST.filter((template) => template.category === selectedCategory)

  return (
    <>
    <aside className="flex min-h-0 w-60 shrink-0 overflow-hidden rounded-lg bg-[#eeeeee]">
      <div className="min-h-0 min-w-0 flex-1 overflow-hidden rounded-lg">
      <div
        ref={layoutScrollRef}
        className="[overflow-anchor:none] h-full overflow-y-auto p-3 pt-0 pr-0 pl-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
      >
      <div ref={layoutScrollInnerRef} className="space-y-3">
        {/* Accordion 1: Produk List */}
        <div className="overflow-hidden rounded-lg bg-[#d4d4d4]">
          <AccordionSection
            title="Produk"
            icon={<Package className="size-4" />}
            defaultOpen
            collapsible={false}
            rightElement={
              <span className="inline-flex h-4 min-w-[1.25rem] items-center justify-center rounded-full bg-[#0A6CFF] px-1.5 text-[9px] font-semibold text-white">
                {products.length}
              </span>
            }
            contentClassName="pl-0 pr-1.5"
            footer={
              <div className="flex items-stretch gap-1">
                <button
                  type="button"
                  onClick={onAddProduct}
                  className="flex flex-1 items-center gap-2 rounded-lg px-3 py-2 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-[#dcdcdc]"
                >
                  <Plus className="size-4" />
                  Add product
                </button>
                <button
                  type="button"
                  onClick={() => setResetDialogOpen(true)}
                  className="flex items-center rounded-lg px-3 transition-colors hover:bg-[#dcdcdc]"
                  aria-label="Reset to sample products"
                  title="Reset to sample products"
                >
                  <ArrowCounterClockwise className="size-3.5 text-muted-foreground" />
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
                      className="w-full bg-transparent px-1 py-0.5 text-[11px] font-medium text-foreground placeholder:text-foreground/70 outline-none"
                    />
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) => onUpdateProduct(item.id, { description: e.target.value })}
                      placeholder="Description"
                      className="w-full bg-transparent px-1 py-0.5 text-[11px] text-muted-foreground/70 placeholder:text-muted-foreground/70 outline-none"
                    />
                  </div>

                  <div className="flex shrink-0 items-center">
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

        <div className="overflow-hidden rounded-lg bg-[#d4d4d4]">
          <AccordionSection
            title={`Templates (${filteredTemplates.length})`}
            icon={<Layout className="size-4" />}
            defaultOpen
          >
            <div className="mb-2.5 flex items-center gap-1 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
              {TEMPLATE_CATEGORIES.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => setSelectedCategory(category.id)}
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium transition-colors ${
                    selectedCategory === category.id
                      ? 'bg-foreground text-background font-semibold'
                      : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  {category.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {filteredTemplates.map((template) => (
                <TemplateCard
                  key={template.id}
                  title={template.name}
                  active={selectedTemplateId === template.id}
                  onClick={() => onSelectTemplate(template.id)}
                />
              ))}
            </div>
          </AccordionSection>
        </div>

        {/* Hidden File Input for Image Upload */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".svg,image/svg+xml,.webp,image/webp,image/png,image/jpeg,image/gif,image/*"
          onChange={handleImageUpload}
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
    <AlertDialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
      <AlertDialogContent size="sm">
        <AlertDialogHeader>
          <AlertDialogTitle>Reset to sample products?</AlertDialogTitle>
          <AlertDialogDescription>
            This will replace your current product list with the three default examples. You can undo this action.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onResetProducts} variant="destructive">
            Reset
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </>
)
}
