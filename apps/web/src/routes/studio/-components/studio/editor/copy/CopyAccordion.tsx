import { useEffect, useRef, useState } from 'react'
import { Faders, TextT } from '@phosphor-icons/react'
import { AccordionSection } from '../../common/AccordionSection'
import {
  LAYOUT_ITEM_BY_ID,
  type ClipartBadge,
  type CopyItemId,
  type TemplateElementLayout,
} from '../templates-engine'
import { CopyStylePopover } from './CopyStylePopover'

export function CopyAccordion({
  layoutConfig,
  onUpdateLayout,
  onHighlightCopy,
}: {
  layoutConfig: TemplateElementLayout
  onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void
  onHighlightCopy?: (id: CopyItemId | null) => void
}) {
  const [openId, setOpenId] = useState<CopyItemId | null>(null)
  const [focusedId, setFocusedId] = useState<CopyItemId | null>(null)
  const toggle = (id: CopyItemId) => {
    setOpenId((prev) => {
      const next = prev === id ? null : id
      if (next) onHighlightCopy?.(next)
      return next
    })
  }
  const highlightId = openId ?? focusedId

  useEffect(() => {
    onHighlightCopy?.(highlightId)
  }, [highlightId, onHighlightCopy])

  useEffect(() => {
    return () => onHighlightCopy?.(null)
  }, [onHighlightCopy])

  return (
    <AccordionSection title="Copy" icon={<TextT className="size-4" />} defaultOpen>
      <div className="space-y-2.5 pt-1">
        <div>
          <span className="mb-1 block text-[11px] font-medium text-foreground">
            {LAYOUT_ITEM_BY_ID.title.label}
          </span>
          <div className="flex items-center gap-1">
            <input
              type="text"
              value={layoutConfig.customTitleText || 'Accessories'}
              onChange={(e) => onUpdateLayout({ customTitleText: e.target.value })}
              onFocus={() => setFocusedId('title')}
              onBlur={() => setFocusedId((prev) => (prev === 'title' ? null : prev))}
              placeholder={`${LAYOUT_ITEM_BY_ID.title.label}...`}
              className="h-7 min-w-0 flex-1 rounded border border-border bg-white px-2 text-[11px] outline-none focus:border-foreground"
            />
            <StyleTrigger
              itemId="title"
              openId={openId}
              onToggle={toggle}
              layoutConfig={layoutConfig}
              onUpdateLayout={onUpdateLayout}
            />
          </div>
        </div>

        <div>
          <span className="mb-1 block text-[11px] font-medium text-foreground">
            {LAYOUT_ITEM_BY_ID.cta.label}
          </span>
          <div className="flex items-center gap-1">
            <input
              type="text"
              value={layoutConfig.ctaText ?? 'Shop Now'}
              onChange={(e) => onUpdateLayout({ ctaText: e.target.value })}
              onFocus={() => setFocusedId('cta')}
              onBlur={() => setFocusedId((prev) => (prev === 'cta' ? null : prev))}
              placeholder="Shop Now"
              className="h-7 min-w-0 flex-1 rounded border border-border bg-white px-2 text-[11px] outline-none focus:border-foreground"
            />
            <StyleTrigger
              itemId="cta"
              openId={openId}
              onToggle={toggle}
              layoutConfig={layoutConfig}
              onUpdateLayout={onUpdateLayout}
            />
          </div>
        </div>

        <div>
          <span className="mb-1 block text-[11px] font-medium text-foreground">Badge</span>
          <div className="flex items-center gap-1">
            <select
              value={layoutConfig.clipartBadge}
              onChange={(e) => onUpdateLayout({ clipartBadge: e.target.value as ClipartBadge })}
              onFocus={() => setFocusedId('clipart_badge')}
              onBlur={() => setFocusedId((prev) => (prev === 'clipart_badge' ? null : prev))}
              className="h-7 min-w-0 flex-1 rounded border border-border bg-white px-2 text-[11px] font-medium text-foreground outline-none focus:border-foreground"
            >
              <option value="none">None</option>
              <option value="best_seller">Best Seller</option>
              <option value="new_arrival">New Drop</option>
              <option value="discount_50">50% OFF</option>
              <option value="limited_edition">Limited</option>
            </select>
            <StyleTrigger
              itemId="clipart_badge"
              openId={openId}
              onToggle={toggle}
              layoutConfig={layoutConfig}
              onUpdateLayout={onUpdateLayout}
            />
          </div>
        </div>
      </div>
    </AccordionSection>
  )
}

function StyleTrigger({
  itemId,
  openId,
  onToggle,
  layoutConfig,
  onUpdateLayout,
}: {
  itemId: CopyItemId
  openId: CopyItemId | null
  onToggle: (id: CopyItemId) => void
  layoutConfig: TemplateElementLayout
  onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void
}) {
  const buttonRef = useRef<HTMLButtonElement>(null)

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => onToggle(itemId)}
        className={`inline-flex size-7 shrink-0 items-center justify-center rounded-md border border-border/70 transition-colors ${
          openId === itemId
            ? 'bg-muted text-foreground'
            : 'bg-white text-muted-foreground hover:text-foreground'
        }`}
        aria-label="Typography"
        title="Typography"
      >
        <Faders className="size-3.5" />
      </button>
      {openId === itemId && buttonRef.current && (
        <CopyStylePopover
          itemId={itemId}
          layoutConfig={layoutConfig}
          onUpdateLayout={onUpdateLayout}
          anchor={buttonRef.current}
          onClose={() => onToggle(itemId)}
        />
      )}
    </>
  )
}
