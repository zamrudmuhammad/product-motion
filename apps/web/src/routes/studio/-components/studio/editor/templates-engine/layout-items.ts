import type {
  BrandMarkMode,
  CanvasZone,
  LayoutItemDescriptor,
  LayoutItemId,
  TemplateElementLayout,
} from './types'

export const LAYOUT_ITEMS: LayoutItemDescriptor[] = [
  { id: 'title', label: 'Title', zone: 'header' },
  { id: 'clipart_badge', label: 'Badge', zone: 'product_card' },
  { id: 'product_info', label: 'Produk Info', zone: 'product_card' },
  { id: 'cta', label: 'CTA', zone: 'product_card' },
  { id: 'logo', label: 'Logo', zone: 'footer' },
]

export const LAYOUT_ITEM_BY_ID = Object.fromEntries(
  LAYOUT_ITEMS.map((item) => [item.id, item]),
) as Record<LayoutItemId, LayoutItemDescriptor>

export const LAYOUT_ZONE_ORDER: CanvasZone[] = ['header', 'product_card', 'footer', 'hidden']

export function resolveLayoutOrder(layout: TemplateElementLayout): LayoutItemId[] {
  const fallback = LAYOUT_ITEMS.map((item) => item.id)
  const saved = layout.layoutOrder?.filter((id) => Boolean(LAYOUT_ITEM_BY_ID[id]))
  if (!saved?.length) return fallback
  const seen = new Set(saved)
  return [...saved, ...fallback.filter((id) => !seen.has(id))]
}

export function getItemZone(layout: TemplateElementLayout, id: LayoutItemId): CanvasZone {
  return layout.slots[id] || LAYOUT_ITEM_BY_ID[id]?.zone || 'product_card'
}

export function itemsInZone(layout: TemplateElementLayout, zone: CanvasZone) {
  return resolveLayoutOrder(layout)
    .map((id) => LAYOUT_ITEM_BY_ID[id])
    .filter((item): item is LayoutItemDescriptor => Boolean(item) && getItemZone(layout, item.id) === zone)
}

export function defaultLayoutPlacement(): Pick<TemplateElementLayout, 'slots' | 'layoutOrder'> {
  return {
    slots: Object.fromEntries(LAYOUT_ITEMS.map((item) => [item.id, item.zone])) as Partial<
      Record<LayoutItemId, CanvasZone>
    >,
    layoutOrder: LAYOUT_ITEMS.map((item) => item.id),
  }
}

export function moveLayoutItem(
  layout: TemplateElementLayout,
  itemId: LayoutItemId,
  targetZone: CanvasZone,
  targetIndex: number,
): Pick<TemplateElementLayout, 'slots' | 'layoutOrder'> {
  const without = resolveLayoutOrder(layout).filter((id) => id !== itemId)
  const next: LayoutItemId[] = []
  for (const zone of LAYOUT_ZONE_ORDER) {
    const ids = without.filter((id) => getItemZone(layout, id) === zone)
    if (zone === targetZone) {
      ids.splice(Math.max(0, Math.min(targetIndex, ids.length)), 0, itemId)
    }
    next.push(...ids)
  }
  return {
    slots: { ...layout.slots, [itemId]: targetZone },
    layoutOrder: next,
  }
}

export function resolveBrandMarkMode(layout: TemplateElementLayout): BrandMarkMode {
  if (layout.brandMarkMode) return layout.brandMarkMode
  return layout.brandLogoImage ? 'logo' : 'text'
}

export function shouldShowBrandLogo(layout: TemplateElementLayout): boolean {
  return resolveBrandMarkMode(layout) === 'logo' && Boolean(layout.brandLogoImage)
}

export function migrateLayoutConfig(layout: TemplateElementLayout): TemplateElementLayout {
  const rawSlots = layout.slots as Partial<
    Record<LayoutItemId | 'category_title' | 'brand_logo' | 'product_headline', CanvasZone>
  >
  const {
    category_title: legacyTitleZone,
    brand_logo: legacyLogoZone,
    product_headline: legacyProductInfoZone,
    ...slots
  } = rawSlots
  if (legacyTitleZone && !slots.title) {
    slots.title = legacyTitleZone
  }
  if (legacyLogoZone && !slots.logo) {
    slots.logo = legacyLogoZone
  }
  if (legacyProductInfoZone && !slots.product_info) {
    slots.product_info = legacyProductInfoZone
  }
  return {
    ...layout,
    slots,
    brandMarkMode: resolveBrandMarkMode(layout),
    layoutOrder: resolveLayoutOrder({ ...layout, slots }),
  }
}
