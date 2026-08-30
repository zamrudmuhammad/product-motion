import { useRef, type Dispatch, type RefObject, type SetStateAction } from 'react'
import {
  Gear,
  Image as ImageIcon,
  SlidersHorizontal,
  PencilSimple,
} from '@phosphor-icons/react'
import { AccordionSection } from '../common/AccordionSection'
import { AspectRatioPicker } from './aspect-ratio-picker'
import { CopyStyleTrigger } from './copy/CopyStylePopover'
import { LogoSettings, ProductTypeSettings, BadgeSettings, SidePopover } from './copy/item-extra-settings'
import {
  getLayoutNode,
  LAYOUT_ZONE_ORDER,
  patchLayoutNode,
  type CanvasZone,
  type CopyItemId,
  type LayoutItemId,
  type LayoutNodeKind,
  type ProductItemData,
  type TemplateElementLayout,
  type AspectRatioType,
} from './templates-engine'

export function zoneElementAtPoint(frame: HTMLElement | null, x: number, y: number) {
  if (!frame) return null
  const frameRect = frame.getBoundingClientRect()
  if (x < frameRect.left - 12 || x > frameRect.right + 12) return null

  const zones = Array.from(frame.querySelectorAll<HTMLElement>('[data-layout-zone]')).filter(
    (zone) => LAYOUT_ZONE_ORDER.includes(zone.dataset.layoutZone as CanvasZone),
  )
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

export function snapshotLayoutRows(root: HTMLElement | null) {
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

export function animateLayoutFlip(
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

export const LAYOUT_ZONES: { id: CanvasZone; label: string }[] = [
  { id: 'header', label: 'Header' },
  { id: 'product_card', label: 'Card' },
  { id: 'footer', label: 'Footer' },
]

export function LayoutOrganizer({
  layoutConfig,
  onUpdateLayout,
  aspectRatio,
  onAspectRatioChange,
}: {
  layoutConfig: TemplateElementLayout
  onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void
  products: ProductItemData[]
  onUpdateProduct: (id: string, patch: Partial<ProductItemData>) => void
  onHighlightCopy?: (id: CopyItemId | null) => void
  scrollRef?: RefObject<HTMLDivElement | null>
  gutterRef?: RefObject<HTMLDivElement | null>
  aspectRatio: AspectRatioType
  onAspectRatioChange: (next: AspectRatioType) => void
}) {
  return (
    <AccordionSection title="Layout" icon={<SlidersHorizontal className="size-4" />} defaultOpen>
      <div className="space-y-2.5 pt-1">
        <AspectRatioPicker value={aspectRatio} onChange={onAspectRatioChange} />
        <div className="flex items-center justify-between gap-2 border-t border-border/40 pt-2">
          <span className="shrink-0 text-[11px] font-medium text-foreground">Card</span>
          <div className="flex shrink-0 rounded-lg border border-border/60 bg-muted/80 p-0.5">
            <button
              type="button"
              onClick={() => onUpdateLayout({ cardPreset: 'classic' })}
              className={`rounded-md px-2 py-1 text-[10px] font-semibold transition-all ${
                (layoutConfig.cardPreset || 'full_image') === 'classic'
                  ? 'bg-white text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Classic
            </button>
            <button
              type="button"
              onClick={() => onUpdateLayout({ cardPreset: 'full_image' })}
              className={`rounded-md px-2 py-1 text-[10px] font-semibold transition-all ${
                (layoutConfig.cardPreset || 'full_image') === 'full_image'
                  ? 'bg-white text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Full
            </button>
          </div>
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-border/40 pt-2">
          <span className="shrink-0 text-[11px] font-medium text-foreground">Spacing</span>
          <div className="flex shrink-0 rounded-lg border border-border/60 bg-muted/80 p-0.5">
            <button
              type="button"
              onClick={() => onUpdateLayout({ zoneSpacing: 'spread' })}
              className={`rounded-md px-2 py-1 text-[10px] font-semibold transition-all ${
                (layoutConfig.zoneSpacing || 'compact') === 'spread'
                  ? 'bg-white text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Spread
            </button>
            <button
              type="button"
              onClick={() => onUpdateLayout({ zoneSpacing: 'compact' })}
              className={`rounded-md px-2 py-1 text-[10px] font-semibold transition-all ${
                (layoutConfig.zoneSpacing || 'compact') === 'compact'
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

const ROW_TEXT =
  'box-border block h-5 min-w-0 w-0 flex-1 px-1 text-left text-[11px] font-medium leading-5 text-foreground'
const FIELD =
  `${ROW_TEXT} cursor-text overflow-x-auto rounded-sm border-0 bg-transparent outline-none placeholder:text-foreground hover:bg-white focus:bg-white`
const ICON_BTN =
  'inline-flex size-5 shrink-0 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-black/5 hover:text-foreground'

function TextEditHint({ onEdit }: { onEdit: () => void }) {
  return (
    <button
      type="button"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={onEdit}
      className={ICON_BTN}
      aria-label="Edit text"
      title="Edit text"
    >
      <PencilSimple className="size-3" />
    </button>
  )
}

export function LayoutRowEditor({
  itemId,
  kind,
  label,
  layoutConfig,
  onUpdateLayout,
  products,
  onUpdateProduct,
  openCopyId,
  onToggleCopy,
  openExtraId,
  onToggleExtra,
  onFocusCopy,
}: {
  itemId: LayoutItemId
  kind: LayoutNodeKind
  label: string
  layoutConfig: TemplateElementLayout
  onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void
  products: ProductItemData[]
  onUpdateProduct: (id: string, patch: Partial<ProductItemData>) => void
  openCopyId: CopyItemId | null
  onToggleCopy: (id: CopyItemId) => void
  openExtraId: 'logo' | 'product_info' | 'clipart_badge' | null
  onToggleExtra: (id: 'logo' | 'product_info' | 'clipart_badge') => void
  onFocusCopy: Dispatch<SetStateAction<CopyItemId | null>>
}) {
  const node = getLayoutNode(layoutConfig, itemId)
  const textInputRef = useRef<HTMLInputElement>(null)

  if (kind === 'text') {
    return (
      <>
        <input
          ref={textInputRef}
          type="text"
          value={node?.text ?? ''}
          onPointerDown={(e) => e.stopPropagation()}
          onChange={(e) => onUpdateLayout(patchLayoutNode(layoutConfig, itemId, { text: e.target.value }))}
          onFocus={() => onFocusCopy(itemId)}
          onBlur={() => onFocusCopy((prev) => (prev === itemId ? null : prev))}
          placeholder="Text"
          className={FIELD}
        />
        <TextEditHint onEdit={() => textInputRef.current?.focus()} />
        <CopyStyleTrigger
          itemId={itemId}
          openId={openCopyId}
          onToggle={onToggleCopy}
          layoutConfig={layoutConfig}
          onUpdateLayout={onUpdateLayout}
        />
      </>
    )
  }

  if (kind === 'image') {
    return <CustomImageField itemId={itemId} layoutConfig={layoutConfig} onUpdateLayout={onUpdateLayout} />
  }
  if (itemId === 'title' || itemId === 'cta') {
    const value = itemId === 'title' ? layoutConfig.customTitleText ?? '' : layoutConfig.ctaText ?? ''
    return (
      <>
        <input
          ref={textInputRef}
          type="text"
          value={value}
          onPointerDown={(e) => e.stopPropagation()}
          onChange={(e) =>
            onUpdateLayout(itemId === 'title' ? { customTitleText: e.target.value } : { ctaText: e.target.value })
          }
          onFocus={() => onFocusCopy(itemId)}
          onBlur={() => onFocusCopy((prev) => (prev === itemId ? null : prev))}
          placeholder={label}
          className={FIELD}
        />
        <TextEditHint onEdit={() => textInputRef.current?.focus()} />
        <CopyStyleTrigger
          itemId={itemId}
          openId={openCopyId}
          onToggle={onToggleCopy}
          layoutConfig={layoutConfig}
          onUpdateLayout={onUpdateLayout}
        />
      </>
    )
  }

  if (itemId === 'clipart_badge') {
    return (
      <>
        <span className={`${ROW_TEXT} truncate`}>{label}</span>
        <ExtraTrigger
          id="clipart_badge"
          openId={openExtraId}
          onToggle={onToggleExtra}
          layoutConfig={layoutConfig}
          onUpdateLayout={onUpdateLayout}
          products={products}
          onUpdateProduct={onUpdateProduct}
        />
      </>
    )
  }

  if (itemId === 'logo' || itemId === 'product_info') {
    return (
      <>
        <span className={`${ROW_TEXT} truncate`}>{label}</span>
        <ExtraTrigger
          id={itemId}
          openId={openExtraId}
          onToggle={onToggleExtra}
          layoutConfig={layoutConfig}
          onUpdateLayout={onUpdateLayout}
          products={products}
          onUpdateProduct={onUpdateProduct}
        />
      </>
    )
  }

  return <span className={`${ROW_TEXT} truncate`}>{label}</span>
}

function CustomImageField({
  itemId,
  layoutConfig,
  onUpdateLayout,
}: {
  itemId: LayoutItemId
  layoutConfig: TemplateElementLayout
  onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const imageUrl = getLayoutNode(layoutConfig, itemId)?.imageUrl
  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (!file) return
          const reader = new FileReader()
          reader.onload = (event) => {
            onUpdateLayout(patchLayoutNode(layoutConfig, itemId, { imageUrl: event.target?.result as string }))
          }
          reader.readAsDataURL(file)
          e.target.value = ''
        }}
      />
      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => inputRef.current?.click()}
        className="flex min-w-0 flex-1 items-center gap-1.5"
      >
        <span className="flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-sm border border-dashed border-border bg-muted">
          {imageUrl ? <img src={imageUrl} alt="" className="size-full object-contain" /> : <ImageIcon className="size-3 text-muted-foreground" />}
        </span>
        <span className="truncate text-[11px] font-medium text-foreground">{imageUrl ? 'Ganti gambar' : 'Upload gambar'}</span>
      </button>
    </>
  )
}

function ExtraTrigger({
  id,
  openId,
  onToggle,
  layoutConfig,
  onUpdateLayout,
  products,
  onUpdateProduct,
}: {
  id: 'logo' | 'product_info' | 'clipart_badge'
  openId: 'logo' | 'product_info' | 'clipart_badge' | null
  onToggle: (id: 'logo' | 'product_info' | 'clipart_badge') => void
  layoutConfig: TemplateElementLayout
  onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void
  products: ProductItemData[]
  onUpdateProduct: (id: string, patch: Partial<ProductItemData>) => void
}) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const extraLabel = id === 'logo' ? 'Brand' : id === 'product_info' ? 'Typography' : 'Badge'
  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => onToggle(id)}
        className={`${ICON_BTN} ${openId === id ? 'text-foreground' : ''}`}
        aria-label={extraLabel}
        title={extraLabel}
      >
        <Gear className="size-3.5" />
      </button>
      {openId === id && buttonRef.current && (
        <SidePopover anchor={buttonRef.current} onClose={() => onToggle(id)}>
          {id === 'logo' ? (
            <LogoSettings layoutConfig={layoutConfig} onUpdateLayout={onUpdateLayout} />
          ) : id === 'product_info' ? (
            <ProductTypeSettings layoutConfig={layoutConfig} onUpdateLayout={onUpdateLayout} />
          ) : (
            <BadgeSettings
              products={products}
              onUpdateProduct={onUpdateProduct}
              layoutConfig={layoutConfig}
              onUpdateLayout={onUpdateLayout}
            />
          )}
        </SidePopover>
      )}
    </>
  )
}
