import type { CanvasZone, LayoutItemDescriptor, LayoutItemId, TemplateElementLayout } from './types'

export const LAYOUT_ITEMS: LayoutItemDescriptor[] = [
  { id: 'title', label: 'Title', zone: 'header' },
  { id: 'clipart_badge', label: 'Promo Clipart Badge', zone: 'product_card' },
  { id: 'product_headline', label: 'Headline & Info', zone: 'product_card' },
  { id: 'brand_logo', label: 'Brand Footer & CTA', zone: 'footer' },
]

export const LAYOUT_ITEM_BY_ID = Object.fromEntries(
  LAYOUT_ITEMS.map((item) => [item.id, item]),
) as Record<LayoutItemId, LayoutItemDescriptor>

/** Maps legacy slot id `category_title` to `title` for saved layouts. */
export function migrateLayoutConfig(layout: TemplateElementLayout): TemplateElementLayout {
  const rawSlots = layout.slots as Partial<Record<LayoutItemId | 'category_title', CanvasZone>>
  const { category_title: legacyTitleZone, ...slots } = rawSlots
  if (legacyTitleZone && !slots.title) {
    slots.title = legacyTitleZone
  }
  return { ...layout, slots }
}
