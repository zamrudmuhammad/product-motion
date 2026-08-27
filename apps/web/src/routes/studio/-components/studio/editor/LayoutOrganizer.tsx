import { useEffect, useLayoutEffect, useRef, useState, type Dispatch, type ReactNode, type RefObject, type SetStateAction } from 'react'
import { createPortal } from 'react-dom'
import {
  AlignBottom,
  AlignTop,
  ArrowClockwise,
  DotsSixVertical,
  EyeSlash,
  Faders,
  Gear,
  Plus,
  SlidersHorizontal,
  Square,
  X,
} from '@phosphor-icons/react'
import { AccordionSection } from '../common/AccordionSection'
import { CopyStyleTrigger } from './copy/CopyStylePopover'
import {
  COPY_SIZE_OPTIONS,
  COPY_WEIGHT_OPTIONS,
  defaultLayoutPlacement,
  getItemZone,
  itemsInZone,
  moveLayoutItem,
  productTypeInherit,
  resolveBrandMarkMode,
  type CanvasZone,
  type ClipartBadge,
  type CopyItemId,
  type LayoutItemId,
  type TemplateElementLayout,
} from './templates-engine'

function zoneElementAtPoint(frame: HTMLElement | null, x: number, y: number) {
  if (!frame) return null
  const frameRect = frame.getBoundingClientRect()
  if (x < frameRect.left - 12 || x > frameRect.right + 12) return null

  const zones = Array.from(frame.querySelectorAll<HTMLElement>('[data-layout-zone]'))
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

const LAYOUT_ZONES: {
  id: CanvasZone
  label: string
  icon: ReactNode
}[] = [
  { id: 'header', label: 'Header', icon: <AlignTop className="size-3.5" /> },
  { id: 'product_card', label: 'Content', icon: <Square className="size-3.5" /> },
  { id: 'footer', label: 'Footer', icon: <AlignBottom className="size-3.5" /> },
  { id: 'hidden', label: 'Hidden', icon: <EyeSlash className="size-3.5" /> },
]

export function LayoutOrganizer({
  layoutConfig,
  onUpdateLayout,
  onHighlightCopy,
  scrollRef,
  gutterRef,
}: {
  layoutConfig: TemplateElementLayout
  onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void
  onHighlightCopy?: (id: CopyItemId | null) => void
  scrollRef?: RefObject<HTMLDivElement | null>
  gutterRef?: RefObject<HTMLDivElement | null>
}) {
  const [draggedLayoutItem, setDraggedLayoutItem] = useState<LayoutItemId | null>(null)
  const [openCopyId, setOpenCopyId] = useState<CopyItemId | null>(null)
  const [focusedCopyId, setFocusedCopyId] = useState<CopyItemId | null>(null)
  const [openExtraId, setOpenExtraId] = useState<'logo' | 'product_info' | null>(null)
  const highlightId =
    openCopyId ?? focusedCopyId ?? (openExtraId === 'product_info' ? 'product_headline' : null)

  useEffect(() => {
    onHighlightCopy?.(highlightId)
  }, [highlightId, onHighlightCopy])

  useEffect(() => {
    return () => onHighlightCopy?.(null)
  }, [onHighlightCopy])

  const toggleCopy = (id: CopyItemId) => {
    setOpenExtraId(null)
    setOpenCopyId((prev) => (prev === id ? null : id))
  }
  const toggleExtra = (id: 'logo' | 'product_info') => {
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
  }, [gutterRef, layoutConfig.layoutOrder, layoutConfig.slots, scrollRef])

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
    const fromIndex = itemsInZone(layout, targetZone).findIndex((entry) => entry.id === itemId)
    if (getItemZone(layout, itemId) === targetZone && fromIndex === nextIndex) return
    const next = moveLayoutItem(layout, itemId, targetZone, nextIndex)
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
                className={`p-1.5 ${zone.id === 'hidden' ? 'border-t border-border/60' : ''}`}
              >
                <div
                  className={`mb-1 flex items-center gap-1.5 px-1 py-0.5 text-[11px] font-medium text-muted-foreground ${zone.id === 'header' ? 'pr-7' : ''}`}
                >
                  {zone.icon}
                  {zone.label}
                </div>
                <div data-layout-list className="flex min-h-8 flex-col gap-1">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      data-layout-row={item.id}
                      className={`flex min-h-8 w-full items-center gap-1 rounded-md bg-muted px-1.5 py-1 ${
                        draggedLayoutItem === item.id
                          ? 'pointer-events-none bg-muted-foreground/15'
                          : 'hover:bg-muted-foreground/15'
                      }`}
                    >
                      <button
                        type="button"
                        onPointerDown={(e) => handleLayoutPointerDown(e, item.id)}
                        className={`inline-flex size-6 shrink-0 touch-none items-center justify-center rounded-sm text-foreground/70 ${
                          draggedLayoutItem === item.id ? 'cursor-grabbing' : 'cursor-grab'
                        }`}
                        aria-label={`Drag ${item.label}`}
                      >
                        <DotsSixVertical className="size-3.5" />
                      </button>
                      <LayoutRowEditor
                        itemId={item.id}
                        label={item.label}
                        layoutConfig={layoutConfig}
                        onUpdateLayout={onUpdateLayout}
                        openCopyId={openCopyId}
                        onToggleCopy={toggleCopy}
                        openExtraId={openExtraId}
                        onToggleExtra={toggleExtra}
                        onFocusCopy={setFocusedCopyId}
                      />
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

        <div className="border-t border-border/40 pt-2.5">
          <span className="mb-1.5 block text-[11px] font-medium text-foreground">Spacing</span>
          <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-border/60 bg-muted/40 p-1">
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
      </div>
    </AccordionSection>
  )
}

const FIELD =
  'h-6 min-w-0 flex-1 cursor-text border-0 border-b border-transparent bg-transparent px-1 text-[11px] outline-none hover:border-border/60 focus:border-foreground'
const ICON_BTN =
  'inline-flex size-6 shrink-0 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:text-foreground'

function LayoutRowEditor({
  itemId,
  label,
  layoutConfig,
  onUpdateLayout,
  openCopyId,
  onToggleCopy,
  openExtraId,
  onToggleExtra,
  onFocusCopy,
}: {
  itemId: LayoutItemId
  label: string
  layoutConfig: TemplateElementLayout
  onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void
  openCopyId: CopyItemId | null
  onToggleCopy: (id: CopyItemId) => void
  openExtraId: 'logo' | 'product_info' | null
  onToggleExtra: (id: 'logo' | 'product_info') => void
  onFocusCopy: Dispatch<SetStateAction<CopyItemId | null>>
}) {
  if (itemId === 'title' || itemId === 'cta') {
    const value =
      itemId === 'title' ? layoutConfig.customTitleText || 'Accessories' : layoutConfig.ctaText ?? 'Shop Now'
    return (
      <>
        <input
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
        <select
          value={layoutConfig.clipartBadge}
          onPointerDown={(e) => e.stopPropagation()}
          onChange={(e) => onUpdateLayout({ clipartBadge: e.target.value as ClipartBadge })}
          onFocus={() => onFocusCopy('clipart_badge')}
          onBlur={() => onFocusCopy((prev) => (prev === 'clipart_badge' ? null : prev))}
          className={`${FIELD} appearance-none font-medium`}
        >
          <option value="none">None</option>
          <option value="best_seller">Best Seller</option>
          <option value="new_arrival">New Drop</option>
          <option value="discount_50">50% OFF</option>
          <option value="limited_edition">Limited</option>
        </select>
        <CopyStyleTrigger
          itemId="clipart_badge"
          openId={openCopyId}
          onToggle={onToggleCopy}
          layoutConfig={layoutConfig}
          onUpdateLayout={onUpdateLayout}
        />
      </>
    )
  }

  if (itemId === 'logo' || itemId === 'product_info') {
    return (
      <>
        <span className="min-w-0 flex-1 truncate text-xs font-medium">{label}</span>
        <ExtraTrigger
          id={itemId}
          openId={openExtraId}
          onToggle={onToggleExtra}
          layoutConfig={layoutConfig}
          onUpdateLayout={onUpdateLayout}
        />
      </>
    )
  }

  return <span className="min-w-0 flex-1 truncate text-xs font-medium">{label}</span>
}

function ExtraTrigger({
  id,
  openId,
  onToggle,
  layoutConfig,
  onUpdateLayout,
}: {
  id: 'logo' | 'product_info'
  openId: 'logo' | 'product_info' | null
  onToggle: (id: 'logo' | 'product_info') => void
  layoutConfig: TemplateElementLayout
  onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void
}) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const Icon = id === 'logo' ? Gear : Faders
  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => onToggle(id)}
        className={`${ICON_BTN} ${openId === id ? 'text-foreground' : ''}`}
        aria-label={id === 'logo' ? 'Brand' : 'Typography'}
        title={id === 'logo' ? 'Brand' : 'Typography'}
      >
        <Icon className="size-3.5" />
      </button>
      {openId === id && buttonRef.current && (
        <SidePopover anchor={buttonRef.current} onClose={() => onToggle(id)}>
          {id === 'logo' ? (
            <LogoSettings layoutConfig={layoutConfig} onUpdateLayout={onUpdateLayout} />
          ) : (
            <ProductTypeSettings layoutConfig={layoutConfig} onUpdateLayout={onUpdateLayout} />
          )}
        </SidePopover>
      )}
    </>
  )
}

function SidePopover({
  anchor,
  onClose,
  children,
}: {
  anchor: HTMLElement
  onClose: () => void
  children: ReactNode
}) {
  const panelRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const panel = panelRef.current
    if (!panel) return
    const rect = anchor.getBoundingClientRect()
    const top = Math.max(8, Math.min(rect.top, window.innerHeight - panel.offsetHeight - 8))
    panel.style.top = `${top}px`
    panel.style.left = `${Math.max(8, rect.left - 240 - 10)}px`
  }, [anchor])
  useEffect(() => {
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node
      if (panelRef.current?.contains(target) || anchor.contains(target)) return
      onClose()
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [anchor, onClose])
  return createPortal(
    <div
      ref={panelRef}
      className="fixed z-50 w-[230px] rounded-xl border border-border/60 bg-white p-2.5 shadow-lg"
    >
      {children}
    </div>,
    document.body,
  )
}

function LogoSettings({
  layoutConfig,
  onUpdateLayout,
}: {
  layoutConfig: TemplateElementLayout
  onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void
}) {
  const logoInputRef = useRef<HTMLInputElement>(null)
  const brandMode = resolveBrandMarkMode(layoutConfig)
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-1 rounded-md bg-muted p-0.5">
        <button
          type="button"
          onClick={() => onUpdateLayout({ brandMarkMode: 'logo' })}
          className={`rounded-md py-1 text-[10px] font-semibold ${
            brandMode === 'logo' ? 'bg-white shadow-xs' : 'text-muted-foreground'
          }`}
        >
          Logo
        </button>
        <button
          type="button"
          onClick={() => onUpdateLayout({ brandMarkMode: 'text' })}
          className={`rounded-md py-1 text-[10px] font-semibold ${
            brandMode === 'text' ? 'bg-white shadow-xs' : 'text-muted-foreground'
          }`}
        >
          Teks
        </button>
      </div>
      <input
        ref={logoInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (!file) return
          const reader = new FileReader()
          reader.onload = (event) => {
            onUpdateLayout({ brandLogoImage: event.target?.result as string, brandMarkMode: 'logo' })
          }
          reader.readAsDataURL(file)
          e.target.value = ''
        }}
      />
      {brandMode === 'logo' ? (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => logoInputRef.current?.click()}
            className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md border border-dashed border-border bg-muted"
          >
            {layoutConfig.brandLogoImage ? (
              <img src={layoutConfig.brandLogoImage} alt="" className="size-full object-contain" />
            ) : (
              <Plus className="size-4 text-muted-foreground" />
            )}
          </button>
          <button
            type="button"
            onClick={() => logoInputRef.current?.click()}
            className="h-6 rounded border border-border bg-white px-2 text-[10px] font-medium"
          >
            {layoutConfig.brandLogoImage ? 'Ganti' : 'Upload'}
          </button>
        </div>
      ) : (
        <input
          type="text"
          value={layoutConfig.customBrandText || 'COMPLEX'}
          onChange={(e) => onUpdateLayout({ customBrandText: e.target.value })}
          className={FIELD}
        />
      )}
    </div>
  )
}

function ProductTypeSettings({
  layoutConfig,
  onUpdateLayout,
}: {
  layoutConfig: TemplateElementLayout
  onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void
}) {
  const inherit = productTypeInherit(getItemZone(layoutConfig, 'product_info'))
  return (
    <div className="space-y-3">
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
