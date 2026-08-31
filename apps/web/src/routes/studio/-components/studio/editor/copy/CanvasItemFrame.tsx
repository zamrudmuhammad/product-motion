import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Gear, PencilSimple } from '@phosphor-icons/react'
import {
  copyFlexJustify,
  copyStyleToCss,
  getLayoutNode,
  patchLayoutNode,
  resolveCopyStyle,
  type LayoutItemId,
  type ProductItemData,
  type TemplateElementLayout,
} from '../templates-engine'
import { CopyStylePopover } from './CopyStylePopover'
import { BadgeSettings, LogoSettings, ProductTypeSettings, SidePopover } from './item-extra-settings'

function isHighlighted(itemId: LayoutItemId, highlightedCopyId?: string | null) {
  if (!highlightedCopyId) return false
  if (itemId === highlightedCopyId) return true
  return (
    itemId === 'product_info' &&
    (highlightedCopyId === 'product_headline' || highlightedCopyId === 'product_desc')
  )
}

export function configKind(itemId: LayoutItemId, layout?: TemplateElementLayout) {
  if (itemId === 'logo') return 'logo' as const
  if (itemId === 'product_info') return 'product_info' as const
  if (itemId === 'clipart_badge') return 'badge' as const
  if (getLayoutNode(layout, itemId)?.kind === 'image') return 'image' as const
  return 'copy' as const
}

function readEditableText(itemId: LayoutItemId, layout: TemplateElementLayout): string | null {
  if (itemId === 'title') return layout.customTitleText ?? ''
  if (itemId === 'cta') return layout.ctaText ?? ''
  if (itemId === 'logo') return layout.customBrandText ?? ''
  const node = getLayoutNode(layout, itemId)
  if (node?.kind === 'text') return node.text ?? ''
  return null
}

function writeEditableText(
  itemId: LayoutItemId,
  layout: TemplateElementLayout,
  value: string,
  onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void,
) {
  if (itemId === 'title') onUpdateLayout({ customTitleText: value })
  else if (itemId === 'cta') onUpdateLayout({ ctaText: value })
  else if (itemId === 'logo') onUpdateLayout({ customBrandText: value, brandMarkMode: 'text' })
  else onUpdateLayout(patchLayoutNode(layout, itemId, { text: value }))
}

const CHROME_BTN =
  'inline-flex size-5 items-center justify-center bg-blue-400 text-white transition-colors hover:bg-blue-600'

export function CanvasItemFrame({
  itemId,
  layout,
  onUpdateLayout,
  onUpdateProduct,
  products,
  highlightedCopyId,
  onSelect,
  fill = false,
  quiet = false,
  children,
}: {
  itemId: LayoutItemId
  layout?: TemplateElementLayout
  onUpdateLayout?: (patch: Partial<TemplateElementLayout>) => void
  onUpdateProduct?: (id: string, patch: Partial<ProductItemData>) => void
  products?: ProductItemData[]
  highlightedCopyId?: string | null
  onSelect?: (itemId: LayoutItemId) => void
  fill?: boolean
  quiet?: boolean
  children: ReactNode
}) {
  const gearRef = useRef<HTMLButtonElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const kind = configKind(itemId, layout)
  const active = isHighlighted(itemId, highlightedCopyId)
  const lit = !quiet && (open || editing || active)
  const canEdit = Boolean(onUpdateLayout) && Boolean(layout)
  const textValue = layout ? readEditableText(itemId, layout) : null
  const chromeShow = `${lit ? 'opacity-100' : 'opacity-0 group-hover/hit:opacity-100'} ${quiet ? '!opacity-0' : ''}`

  useEffect(() => {
    if (quiet) {
      setOpen(false)
      setEditing(false)
    }
  }, [quiet])

  const chromeMin = canEdit && !fill ? (textValue !== null ? 'min-w-10' : 'min-w-5') : ''
  const styleId = itemId === 'product_info' ? 'product_headline' : itemId
  const justify = copyFlexJustify(layout ? resolveCopyStyle(styleId, layout).align : 'left')

  return (
    <div
      className={`relative box-border p-1.5 ${
        fill
          ? `flex w-full min-w-0 ${justify}`
          : `inline-flex max-w-full min-w-0 shrink-0 ${chromeMin} ${justify}`
      }`}
    >
      {editing && layout && onUpdateLayout && textValue !== null ? (
        <input
          autoFocus
          value={textValue}
          onPointerDown={(event) => event.stopPropagation()}
          onChange={(event) => writeEditableText(itemId, layout, event.target.value, onUpdateLayout)}
          onBlur={() => setEditing(false)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === 'Escape') event.currentTarget.blur()
          }}
          aria-label="Edit text"
          size={Math.max(textValue.length, 2)}
          className={
            fill
              ? 'w-full min-w-0 bg-transparent p-0 leading-none outline-none'
              : 'field-sizing-content w-auto min-w-[2ch] max-w-full bg-transparent p-0 leading-none outline-none'
          }
          style={copyStyleToCss(resolveCopyStyle(itemId, layout))}
        />
      ) : (
        children
      )}
      <span
        className={`pointer-events-none absolute inset-0 rounded-b-md border-x-2 border-b-2 border-t-0 border-blue-400 ${chromeShow}`}
      />
      {canEdit && (
        <>
          <div
            className={`absolute inset-x-0 bottom-full z-20 flex h-5 justify-center overflow-hidden rounded-t-sm bg-blue-400 ${chromeShow}`}
          >
            {textValue !== null && (
              <button
                type="button"
                onPointerDown={(event) => {
                  event.preventDefault()
                  event.stopPropagation()
                }}
                onClick={(event) => {
                  event.stopPropagation()
                  setOpen(false)
                  if (itemId === 'logo') onUpdateLayout?.({ brandMarkMode: 'text' })
                  setEditing((prev) => !prev)
                }}
                className={`${CHROME_BTN} rounded-none`}
                aria-label="Edit text"
              >
                <PencilSimple className="size-3" weight="bold" />
              </button>
            )}
            <button
              ref={gearRef}
              type="button"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => {
                event.stopPropagation()
                onSelect?.(itemId)
                setEditing(false)
                if (kind === 'image') {
                  fileRef.current?.click()
                  return
                }
              }}
              className={`${CHROME_BTN} rounded-none`}
              aria-label="Configure item"
            >
              <Gear className="size-3" weight="bold" />
            </button>
          </div>
          {kind === 'image' && (
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (!file || !layout || !onUpdateLayout) return
                const reader = new FileReader()
                reader.onload = (load) => {
                  onUpdateLayout(patchLayoutNode(layout, itemId, { imageUrl: load.target?.result as string }))
                }
                reader.readAsDataURL(file)
                event.target.value = ''
              }}
            />
          )}
          {open && gearRef.current && layout && onUpdateLayout && kind === 'copy' && (
            <CopyStylePopover
              itemId={itemId}
              layoutConfig={layout}
              onUpdateLayout={onUpdateLayout}
              anchor={gearRef.current}
              onClose={() => setOpen(false)}
              preferRight
            />
          )}
          {open && gearRef.current && layout && onUpdateLayout && kind !== 'copy' && kind !== 'image' && (
            <SidePopover anchor={gearRef.current} onClose={() => setOpen(false)} preferRight>
              {kind === 'logo' ? (
                <LogoSettings layoutConfig={layout} onUpdateLayout={onUpdateLayout} />
              ) : kind === 'badge' && products && onUpdateProduct ? (
                <BadgeSettings
                  products={products}
                  onUpdateProduct={onUpdateProduct}
                  layoutConfig={layout}
                  onUpdateLayout={onUpdateLayout}
                />
              ) : (
                <ProductTypeSettings layoutConfig={layout} onUpdateLayout={onUpdateLayout} />
              )}
            </SidePopover>
          )}
        </>
      )}
    </div>
  )
}
