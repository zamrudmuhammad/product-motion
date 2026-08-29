import { useEffect, useLayoutEffect, useRef, useState, type Dispatch, type ReactNode, type RefObject, type SetStateAction } from 'react'
import {
  ArrowClockwise,
  DotsSixVertical,
  Eye,
  EyeSlash,
  Gear,
  Image as ImageIcon,
  Plus,
  SlidersHorizontal,
  TextT,
  Trash,
  PencilSimple,
} from '@phosphor-icons/react'
import { AccordionSection } from '../common/AccordionSection'
import { AspectRatioPicker } from './aspect-ratio-picker'
import { CopyStyleTrigger } from './copy/CopyStylePopover'
import { LogoSettings, ProductTypeSettings, BadgeSettings, SidePopover } from './copy/item-extra-settings'
import {
  addLayoutNode,
  cardTopCountAfterMove,
  defaultLayoutPlacement,
  getItemZone,
  getLayoutNode,
  itemsInZone,
  LAYOUT_ZONE_ORDER,
  moveLayoutItem,
  patchLayoutNode,
  removeLayoutNode,
  toggleLayoutItemHidden,
  type CanvasZone,
  type CopyItemId,
  type LayoutItemId,
  type LayoutNodeKind,
  type ProductItemData,
  type TemplateElementLayout,
  type AspectRatioType,
} from './templates-engine'

function zoneElementAtPoint(frame: HTMLElement | null, x: number, y: number) {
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

const LAYOUT_ZONES: { id: CanvasZone; label: string }[] = [
  { id: 'header', label: 'Header' },
  { id: 'product_card', label: 'Card' },
  { id: 'footer', label: 'Footer' },
]

export function LayoutOrganizer({
  layoutConfig,
  onUpdateLayout,
  products,
  onUpdateProduct,
  onHighlightCopy,
  scrollRef,
  gutterRef,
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
  const [draggedLayoutItem, setDraggedLayoutItem] = useState<LayoutItemId | null>(null)
  const [openCopyId, setOpenCopyId] = useState<CopyItemId | null>(null)
  const [focusedCopyId, setFocusedCopyId] = useState<CopyItemId | null>(null)
  const [openExtraId, setOpenExtraId] = useState<'logo' | 'product_info' | 'clipart_badge' | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const addMenuRef = useRef<HTMLDivElement>(null)
  const highlightId =
    openCopyId ?? focusedCopyId ?? (openExtraId === 'product_info' ? 'product_headline' : openExtraId === 'clipart_badge' ? 'clipart_badge' : null)

  useEffect(() => {
    onHighlightCopy?.(highlightId)
  }, [highlightId, onHighlightCopy])

  useEffect(() => {
    if (!addOpen) return
    const onPointer = (event: PointerEvent) => {
      if (addMenuRef.current?.contains(event.target as Node)) return
      setAddOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAddOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [addOpen])

  useEffect(() => {
    return () => onHighlightCopy?.(null)
  }, [onHighlightCopy])

  const toggleCopy = (id: CopyItemId) => {
    setOpenExtraId(null)
    setOpenCopyId((prev) => (prev === id ? null : id))
  }
  const toggleExtra = (id: 'logo' | 'product_info' | 'clipart_badge') => {
    setOpenCopyId(null)
    setOpenExtraId((prev) => (prev === id ? null : id))
  }
  const draggedLayoutItemRef = useRef<LayoutItemId | null>(null)
  const layoutConfigRef = useRef(layoutConfig)
  if (!draggedLayoutItemRef.current) {
    layoutConfigRef.current = layoutConfig
  }
  const layoutFrameRef = useRef<HTMLDivElement>(null)
  const layoutScrollTopRef = useRef<number | null>(null)
  const layoutFlipFirstRef = useRef<Map<string, { x: number; y: number }> | null>(null)

  useLayoutEffect(() => {
    const scroll = scrollRef?.current
    if (scroll && layoutScrollTopRef.current != null) {
      scroll.scrollTop = layoutScrollTopRef.current
      if (gutterRef?.current) {
        gutterRef.current.scrollTop = layoutScrollTopRef.current
      }
    }
    const first = layoutFlipFirstRef.current
    if (!first) return
    animateLayoutFlip(layoutFrameRef.current, first, draggedLayoutItemRef.current)
    layoutFlipFirstRef.current = null
  }, [gutterRef, layoutConfig.layoutOrder, layoutConfig.nodes, layoutConfig.slots, scrollRef])

  const handleLayoutDragEnd = () => {
    draggedLayoutItemRef.current = null
    layoutScrollTopRef.current = null
    setDraggedLayoutItem(null)
  }

  const hideLayoutItem = (itemId: LayoutItemId) => {
    const layout = layoutConfigRef.current
    const next = toggleLayoutItemHidden(layout, itemId)
    layoutConfigRef.current = { ...layout, ...next }
    onUpdateLayout(next)
  }

  const addItem = (kind: 'text' | 'image') => {
    const layout = layoutConfigRef.current
    const next = addLayoutNode(layout, kind, 'product_card')
    layoutConfigRef.current = { ...layout, ...next }
    layoutFlipFirstRef.current = snapshotLayoutRows(layoutFrameRef.current)
    onUpdateLayout(next)
    setAddOpen(false)
  }

  const deleteItem = (itemId: LayoutItemId) => {
    const layout = layoutConfigRef.current
    const next = removeLayoutNode(layout, itemId)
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
    const fromIndex = itemsInZone(layout, targetZone).findIndex((entry) => entry.id === itemId)
    if (getItemZone(layout, itemId) === targetZone && fromIndex === nextIndex) return
    const next = {
      ...moveLayoutItem(layout, itemId, targetZone, nextIndex),
      cardTopCount: cardTopCountAfterMove(layout, itemId, targetZone, nextIndex),
    }
    layoutConfigRef.current = { ...layout, ...next }
    layoutFlipFirstRef.current = snapshotLayoutRows(layoutFrameRef.current)
    layoutScrollTopRef.current = scrollRef?.current?.scrollTop ?? 0
    onUpdateLayout(next)
  }

  const handleLayoutPointerDown = (e: React.PointerEvent, itemId: LayoutItemId) => {
    if (e.button !== 0) return
    e.preventDefault()
    layoutFrameRef.current?.setPointerCapture(e.pointerId)
    draggedLayoutItemRef.current = itemId
    layoutScrollTopRef.current = scrollRef?.current?.scrollTop ?? 0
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

  return (
    <AccordionSection title="Layout" icon={<SlidersHorizontal className="size-4" />} defaultOpen>
      <div className="space-y-2.5 pt-1">
        <AspectRatioPicker value={aspectRatio} onChange={onAspectRatioChange} />
        <div
          ref={layoutFrameRef}
          onPointerMove={handleLayoutPointerMove}
          onPointerUp={handleLayoutPointerUp}
          onPointerCancel={handleLayoutPointerUp}
          onLostPointerCapture={handleLayoutPointerUp}
          className="relative overflow-hidden rounded-lg border border-border/60 bg-white [overflow-anchor:none]"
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
          {LAYOUT_ZONES.map((zone) => {
            const items = itemsInZone(layoutConfig, zone.id)
            return (
              <div
                key={zone.id}
                data-layout-zone={zone.id}
                className="p-1.5"
              >
                <div
                  className={`mb-1 flex items-center gap-1.5 px-1 py-0.5 text-[11px] font-medium text-muted-foreground ${zone.id === 'header' ? 'pr-7' : ''}`}
                >
                  {zone.label}
                  {zone.id === 'product_card' && (
                    <div className="ml-auto flex rounded-full bg-[#529BF7] p-0.5">
                      {([
                        ['classic', 'Classic'],
                        ['full_image', 'Full'],
                      ] as const).map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={() => onUpdateLayout({ cardPreset: id })}
                          className={`rounded-full px-1.5 py-0.5 text-[9px] font-semibold ${
                            (layoutConfig.cardPreset || 'full_image') === id
                              ? 'bg-white text-foreground shadow-xs'
                              : 'text-white/80 hover:text-white'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div data-layout-list className="flex min-h-7 flex-col gap-1">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      data-layout-row={item.id}
                      className={`flex min-h-7 w-full items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 ${
                        draggedLayoutItem === item.id
                          ? 'pointer-events-none bg-muted-foreground/15'
                          : 'hover:bg-muted-foreground/15'
                      }`}
                    >
                      <button
                        type="button"
                        onPointerDown={(e) => handleLayoutPointerDown(e, item.id)}
                        className={`inline-flex size-6 shrink-0 touch-none items-center justify-center rounded-sm text-foreground ${
                          draggedLayoutItem === item.id ? 'cursor-grabbing' : 'cursor-grab'
                        }`}
                        aria-label={`Drag ${item.label}`}
                      >
                        <DotsSixVertical className="size-3.5" weight="bold" />
                      </button>
                      <LayoutRowEditor
                        itemId={item.id}
                        kind={item.kind}
                        label={item.label}
                        layoutConfig={layoutConfig}
                        onUpdateLayout={onUpdateLayout}
                        products={products}
                        onUpdateProduct={onUpdateProduct}
                        openCopyId={openCopyId}
                        onToggleCopy={toggleCopy}
                        openExtraId={openExtraId}
                        onToggleExtra={toggleExtra}
                        onFocusCopy={setFocusedCopyId}
                      />
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={() => hideLayoutItem(item.id)}
                        className={`inline-flex size-6 shrink-0 items-center justify-center rounded-sm transition-colors hover:bg-black/5 ${
                          item.hidden
                            ? 'text-rose-400 hover:text-rose-500'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                        aria-label={item.hidden ? `Tampilkan ${item.label}` : `Sembunyikan ${item.label}`}
                        title={item.hidden ? 'Tampilkan' : 'Sembunyikan'}
                      >
                        {item.hidden ? <EyeSlash className="size-3.5" /> : <Eye className="size-3.5" />}
                      </button>
                      {(item.kind === 'text' || item.kind === 'image') && (
                        <button
                          type="button"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={() => deleteItem(item.id)}
                          className="inline-flex size-6 shrink-0 items-center justify-center rounded-sm text-muted-foreground hover:text-rose-500"
                          aria-label={`Hapus ${item.label}`}
                        >
                          <Trash className="size-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                  {items.length === 0 && (
                    <div className="flex h-7 items-center px-2 text-[11px] text-muted-foreground/70">
                      Drop here
                    </div>
                  )}
                </div>
            </div>
          )
          })}
          <div ref={addMenuRef} className="relative border-t border-border/60 p-1">
            <button
              type="button"
              onClick={() => setAddOpen((open) => !open)}
              className="flex h-6 w-full items-center justify-center gap-1 rounded-md text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <Plus className="size-3.5" />
              Add item
            </button>
            {addOpen && (
              <div className="absolute inset-x-1.5 bottom-8 z-20 overflow-hidden rounded-md border border-border/60 bg-white py-1 shadow-md">
                <button
                  type="button"
                  onClick={() => addItem('text')}
                  className="flex w-full items-center gap-2 px-2 py-1.5 text-left text-[11px] hover:bg-muted"
                >
                  <TextT className="size-3.5" /> Text
                </button>
                <button
                  type="button"
                  onClick={() => addItem('image')}
                  className="flex w-full items-center gap-2 px-2 py-1.5 text-left text-[11px] hover:bg-muted"
                >
                  <ImageIcon className="size-3.5" /> Image
                </button>
              </div>
            )}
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
  'box-border block h-6 min-w-0 w-0 flex-1 px-1 text-left text-[11px] font-medium leading-6 text-foreground'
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

function LayoutRowEditor({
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
