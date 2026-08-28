import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Gear, PencilSimple } from '@phosphor-icons/react'
import {
  copyStyleToCss,
  getLayoutNode,
  patchLayoutNode,
  resolveCopyStyle,
  type LayoutItemId,
  type TemplateElementLayout,
} from '../templates-engine'
import { CopyStylePopover } from './CopyStylePopover'
import { LogoSettings, ProductTypeSettings, SidePopover } from './item-extra-settings'

function isHighlighted(itemId: LayoutItemId, highlightedCopyId?: string | null) {
  if (!highlightedCopyId) return false
  if (itemId === highlightedCopyId) return true
  return (
    itemId === 'product_info' &&
    (highlightedCopyId === 'product_headline' || highlightedCopyId === 'product_desc')
  )
}

function configKind(itemId: LayoutItemId, layout?: TemplateElementLayout) {
  if (itemId === 'logo') return 'logo' as const
  if (itemId === 'product_info') return 'product_info' as const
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
  highlightedCopyId,
  fill = false,
  quiet = false,
  children,
}: {
  itemId: LayoutItemId
  layout?: TemplateElementLayout
  onUpdateLayout?: (patch: Partial<TemplateElementLayout>) => void
  highlightedCopyId?: string | null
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
  const chromeShow = `${lit ? 'opacity-100' : 'opacity-0 group-hover/frame:opacity-100'} ${quiet ? '!opacity-0' : ''}`

  useEffect(() => {
    if (quiet) {
      setOpen(false)
      setEditing(false)
    }
  }, [quiet])

  return (
    <div
      className={`group/frame relative p-1.5 ${fill ? 'flex w-full min-w-0' : 'inline-flex max-w-full'}`}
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
          className="min-w-[3ch] bg-transparent p-0 outline-none"
          style={copyStyleToCss(resolveCopyStyle(itemId === 'logo' ? 'title' : itemId, layout))}
        />
      ) : (
        children
      )}
      <span
        className={`pointer-events-none absolute inset-0 rounded-md outline outline-2 outline-blue-400 ${chromeShow}`}
      />
      {canEdit && (
        <>
          <div className={`absolute top-0 right-0 z-20 flex ${chromeShow}`}>
            {textValue !== null && (
              <button
                type="button"
                onPointerDown={(event) => {
                  event.preventDefault()
                  event.stopPropagation()
                }}
                onClick={() => {
                  setOpen(false)
                  if (itemId === 'logo') onUpdateLayout?.({ brandMarkMode: 'text' })
                  setEditing((prev) => !prev)
                }}
                className={`${CHROME_BTN} rounded-bl-sm`}
                aria-label="Edit text"
              >
                <PencilSimple className="size-3" weight="bold" />
              </button>
            )}
            <button
              ref={gearRef}
              type="button"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={() => {
                setEditing(false)
                if (kind === 'image') {
                  fileRef.current?.click()
                  return
                }
                setOpen((prev) => !prev)
              }}
              className={`${CHROME_BTN} rounded-tr-sm ${textValue === null ? 'rounded-bl-sm' : ''}`}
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
