import { placementStyleId } from "../canvas-engine/grid-pack";
import type {
	BadgeKind,
	BrandMarkMode,
	BuiltinLayoutId,
	CanvasZone,
	LayoutItemDescriptor,
	LayoutItemId,
	LayoutNode,
	LayoutNodeKind,
	ProductItemData,
	TemplateElementLayout,
} from "../types";

export const LAYOUT_ITEMS: LayoutItemDescriptor[] = [
	{ id: "title", kind: "title", label: "Headline", zone: "header" },
	{
		id: "clipart_badge",
		kind: "clipart_badge",
		label: "Badge",
		zone: "product_card",
	},
	{
		id: "product_info",
		kind: "product_info",
		label: "Produk Info",
		zone: "product_card",
	},
	{ id: "cta", kind: "cta", label: "CTA", zone: "product_card" },
	{ id: "logo", kind: "logo", label: "Logo", zone: "footer" },
];

export const LAYOUT_ITEM_BY_ID = Object.fromEntries(
	LAYOUT_ITEMS.map((item) => [item.id, item]),
) as Record<BuiltinLayoutId, LayoutItemDescriptor>;

export const LAYOUT_ZONE_ORDER: CanvasZone[] = [
	"header",
	"product_card",
	"footer",
];

function parseZone(
	raw: unknown,
	fallback: CanvasZone = "product_card",
): CanvasZone {
	if (raw === "header" || raw === "product_card" || raw === "footer")
		return raw;
	return fallback;
}

function defaultNodes(): LayoutNode[] {
	return LAYOUT_ITEMS.map((item) => ({
		id: item.id,
		kind: item.kind,
		zone: item.zone,
	}));
}

export function nodeLabel(node: LayoutNode): string {
	if (node.kind === "text") return node.text?.trim() || "Text";
	if (node.kind === "image") return "Image";
	return LAYOUT_ITEM_BY_ID[node.kind as BuiltinLayoutId]?.label ?? node.kind;
}

/** Resolves any CopyItemId (including the product_info sub-parts, which aren't real LayoutNodes) to its display label. */
export function getCopyItemLabel(
	itemId: string,
	layout: TemplateElementLayout,
): string {
	if (
		itemId === "product_headline" ||
		itemId === "product_desc" ||
		itemId === "product_price"
	) {
		return LAYOUT_ITEM_BY_ID.product_info.label;
	}
	const node = getLayoutNode(layout, itemId);
	if (node) return nodeLabel(node);
	return LAYOUT_ITEM_BY_ID[itemId as BuiltinLayoutId]?.label ?? itemId;
}

export function toDescriptor(node: LayoutNode): LayoutItemDescriptor {
	return {
		id: node.id,
		kind: node.kind,
		label: nodeLabel(node),
		zone: node.zone,
		hidden: node.hidden,
	};
}

function normalizeNode(node: LayoutNode): LayoutNode {
	const legacy = node as LayoutNode & { lastZone?: unknown; zone: unknown };
	const wasHidden = node.hidden || (legacy.zone as string) === "hidden";
	return {
		...node,
		zone: parseZone(
			(legacy.zone as string) === "hidden" ? legacy.lastZone : legacy.zone,
			"product_card",
		),
		hidden: wasHidden || undefined,
	};
}

export function resolveNodes(layout: TemplateElementLayout): LayoutNode[] {
	if (layout.nodes?.length) {
		const seen = new Set(layout.nodes.map((node) => node.id));
		const missing = defaultNodes().filter((node) => !seen.has(node.id));
		return [...layout.nodes.map(normalizeNode), ...missing];
	}
	const fallback = LAYOUT_ITEMS.map((item) => item.id);
	const saved = layout.layoutOrder?.filter((id) =>
		Boolean(LAYOUT_ITEM_BY_ID[id as BuiltinLayoutId]),
	);
	const savedSet = new Set(saved);
	const order = saved?.length
		? [...saved, ...fallback.filter((id) => !savedSet.has(id))]
		: fallback;
	return order.map((id) => {
		const spec = LAYOUT_ITEM_BY_ID[id as BuiltinLayoutId];
		const raw = layout.slots?.[id];
		return {
			id,
			kind: (spec?.kind ?? id) as LayoutNodeKind,
			zone: parseZone(
				(raw as string) === "hidden" ? spec?.zone : raw,
				spec?.zone ?? "product_card",
			),
			hidden: (raw as string) === "hidden" || undefined,
		};
	});
}

function syncFromNodes(
	nodes: LayoutNode[],
): Pick<TemplateElementLayout, "nodes" | "slots" | "layoutOrder"> {
	return {
		nodes,
		slots: Object.fromEntries(nodes.map((node) => [node.id, node.zone])),
		layoutOrder: nodes.map((node) => node.id),
	};
}

// Kept as engine API — no consumer yet; see gotcha #12 before removing.
export function resolveLayoutOrder(
	layout: TemplateElementLayout,
): LayoutItemId[] {
	return resolveNodes(layout).map((node) => node.id);
}

export function getItemZone(
	layout: TemplateElementLayout,
	id: LayoutItemId,
): CanvasZone {
	return (
		resolveNodes(layout).find((node) => node.id === id)?.zone || "product_card"
	);
}

export function getLayoutNode(
	layout: TemplateElementLayout | undefined,
	id: LayoutItemId,
): LayoutNode | undefined {
	if (!layout) return undefined;
	return resolveNodes(layout).find((node) => node.id === id);
}

export function itemsInZone(layout: TemplateElementLayout, zone: CanvasZone) {
	const result: ReturnType<typeof toDescriptor>[] = [];
	for (const node of resolveNodes(layout)) {
		if (node.zone === zone) result.push(toDescriptor(node));
	}
	return result;
}

export function defaultLayoutPlacement(): Pick<
	TemplateElementLayout,
	| "nodes"
	| "slots"
	| "layoutOrder"
	| "copyStyles"
	| "cardTopCount"
	| "cardPreset"
	| "zoneSpacing"
> {
	return {
		...syncFromNodes(defaultNodes()),
		copyStyles: {},
		cardTopCount: undefined,
		cardPreset: "full_image",
		zoneSpacing: "compact",
	};
}

/**
 * Card overlay/footer defaults: the first product_info/cta in the zone
 * order marks the footer start, so badge/logo/custom nodes default ABOVE
 * the photo and info/cta below it. `cardTopCount` (user's manual moves)
 * overrides this — splitCardItems is purely index-based.
 */
export function defaultCardTopCount(
	ids: LayoutItemId[],
	layout?: TemplateElementLayout,
): number {
	const cut = ids.findIndex((id) => {
		const kind = getLayoutNode(layout, id)?.kind ?? id;
		return kind === "product_info" || kind === "cta";
	});
	return cut === -1 ? ids.length : cut;
}

export function resolveCardTopCount(
	ids: LayoutItemId[],
	layout?: TemplateElementLayout,
): number {
	const fallback = defaultCardTopCount(ids, layout);
	const saved = layout?.cardTopCount;
	if (typeof saved !== "number" || !Number.isFinite(saved)) return fallback;
	return Math.max(0, Math.min(Math.round(saved), ids.length));
}

/** Top-count after moving `itemId` into `targetZone` at `targetIndex` (indexes = all nodes in that zone). */
export function cardTopCountAfterMove(
	layout: TemplateElementLayout,
	itemId: LayoutItemId,
	targetZone: CanvasZone,
	targetIndex: number,
): number | undefined {
	const cardIds = itemsInZone(layout, "product_card").map((item) => item.id);
	const fromIndex = cardIds.indexOf(itemId);
	const top = resolveCardTopCount(cardIds, layout);
	const wasInTop = fromIndex !== -1 && fromIndex < top;
	const remaining = cardIds.filter((id) => id !== itemId);
	if (!remaining.length) return undefined;
	const remainingTop = wasInTop ? top - 1 : Math.min(top, remaining.length);
	if (targetZone !== "product_card") return remainingTop;
	const nextIndex = Math.max(0, Math.min(targetIndex, remaining.length));
	return nextIndex <= remainingTop ? remainingTop + 1 : remainingTop;
}

export function zoneIndexFromVisibleInsert(
	layout: TemplateElementLayout,
	zone: CanvasZone,
	draggedId: LayoutItemId,
	visibleInsertIndex: number,
): number {
	const group = itemsInZone(layout, zone).filter(
		(item) => item.id !== draggedId,
	);
	const visible = group.filter((item) => !item.hidden);
	if (visibleInsertIndex >= visible.length) {
		if (!visible.length) return group.length;
		return (
			group.findIndex((item) => item.id === visible[visible.length - 1].id) + 1
		);
	}
	return group.findIndex((item) => item.id === visible[visibleInsertIndex].id);
}

export function moveLayoutItem(
	layout: TemplateElementLayout,
	itemId: LayoutItemId,
	targetZone: CanvasZone,
	targetIndex: number,
): Pick<TemplateElementLayout, "nodes" | "slots" | "layoutOrder"> {
	const nodes = resolveNodes(layout);
	const current = nodes.find((node) => node.id === itemId);
	if (!current) return syncFromNodes(nodes);
	const without = nodes.filter((node) => node.id !== itemId);
	const moved: LayoutNode = { ...current, zone: targetZone };
	const next: LayoutNode[] = [];
	for (const zone of LAYOUT_ZONE_ORDER) {
		const group = without.filter((node) => node.zone === zone);
		if (zone === targetZone) {
			group.splice(Math.max(0, Math.min(targetIndex, group.length)), 0, moved);
		}
		next.push(...group);
	}
	return syncFromNodes(next);
}

/**
 * Exchanges two items' positions in the zone order AND their explicit
 * `stackRow` values (which drive the vertical packing in grid-pack), so
 * the two swap visually even when one/both carry a preferred row. Each
 * item keeps its own placement/colSpan — only position is exchanged.
 */
export function swapLayoutItems(
	layout: TemplateElementLayout,
	idA: LayoutItemId,
	idB: LayoutItemId,
): Partial<TemplateElementLayout> {
	const nodes = resolveNodes(layout);
	const indexA = nodes.findIndex((node) => node.id === idA);
	const indexB = nodes.findIndex((node) => node.id === idB);
	if (indexA === -1 || indexB === -1) return {};
	const next = [...nodes];
	[next[indexA], next[indexB]] = [next[indexB], next[indexA]];
	const synced = syncFromNodes(next);
	const rows: { id: LayoutItemId; row: number }[] = [];
	for (const id of [idA, idB]) {
		const style = layout.copyStyles?.[placementStyleId(id)];
		rows.push({
			id,
			row: typeof style?.stackRow === "number" ? style.stackRow : 0,
		});
	}
	const [rowA, rowB] = rows;
	const copyStyles = { ...layout.copyStyles };
	for (const [from, to] of [
		[rowA, rowB],
		[rowB, rowA],
	] as const) {
		const styleId = placementStyleId(from.id);
		const style = copyStyles[styleId];
		copyStyles[styleId] = {
			...style,
			...(to.row > 0 ? { stackRow: to.row } : { stackRow: undefined }),
		};
		if (to.row === 0) {
			const { stackRow: _dropped, ...rest } = copyStyles[styleId];
			copyStyles[styleId] = rest;
		}
	}
	return { ...synced, copyStyles };
}

export function toggleLayoutItemHidden(
	layout: TemplateElementLayout,
	itemId: LayoutItemId,
): Pick<TemplateElementLayout, "nodes" | "slots" | "layoutOrder"> {
	const node = getLayoutNode(layout, itemId);
	if (!node) return syncFromNodes(resolveNodes(layout));
	return patchLayoutNode(layout, itemId, { hidden: !node.hidden });
}

export function addLayoutNode(
	layout: TemplateElementLayout,
	kind: "text" | "image",
	zone: CanvasZone = "product_card",
): Pick<TemplateElementLayout, "nodes" | "slots" | "layoutOrder"> {
	const nodes = resolveNodes(layout);
	const node: LayoutNode = {
		id: crypto.randomUUID(),
		kind,
		zone,
		text: kind === "text" ? "Text" : undefined,
	};
	const without = nodes.filter((entry) => entry.id !== node.id);
	const next: LayoutNode[] = [];
	for (const z of LAYOUT_ZONE_ORDER) {
		const group = without.filter((entry) => entry.zone === z);
		if (z === zone) group.push(node);
		next.push(...group);
	}
	return syncFromNodes(next);
}

export function patchLayoutNode(
	layout: TemplateElementLayout,
	itemId: LayoutItemId,
	patch: Partial<LayoutNode>,
): Pick<TemplateElementLayout, "nodes" | "slots" | "layoutOrder"> {
	return syncFromNodes(
		resolveNodes(layout).map((node) =>
			node.id === itemId
				? { ...node, ...patch, id: node.id, kind: node.kind }
				: node,
		),
	);
}

export function removeLayoutNode(
	layout: TemplateElementLayout,
	itemId: LayoutItemId,
): Pick<
	TemplateElementLayout,
	"nodes" | "slots" | "layoutOrder" | "copyStyles"
> {
	const node = getLayoutNode(layout, itemId);
	if (!node || (node.kind !== "text" && node.kind !== "image")) {
		return {
			...syncFromNodes(resolveNodes(layout)),
			copyStyles: layout.copyStyles,
		};
	}
	const copyStyles = { ...layout.copyStyles };
	delete copyStyles[itemId];
	return {
		...syncFromNodes(
			resolveNodes(layout).filter((entry) => entry.id !== itemId),
		),
		copyStyles,
	};
}

export function resolveBrandMarkMode(
	layout: TemplateElementLayout,
): BrandMarkMode {
	if (layout.brandMarkMode) return layout.brandMarkMode;
	return layout.brandLogoImage ? "logo" : "text";
}

export function shouldShowBrandLogo(layout: TemplateElementLayout): boolean {
	return (
		resolveBrandMarkMode(layout) === "logo" && Boolean(layout.brandLogoImage)
	);
}

export function migrateLayoutConfig(
	layout: TemplateElementLayout,
): TemplateElementLayout {
	const rawSlots = (layout.slots ?? {}) as Partial<
		Record<
			LayoutItemId | "category_title" | "brand_logo" | "product_headline",
			CanvasZone
		>
	>;
	const {
		category_title: legacyTitleZone,
		brand_logo: legacyLogoZone,
		product_headline: legacyProductInfoZone,
		...slots
	} = rawSlots;
	if (legacyTitleZone && !slots.title) slots.title = legacyTitleZone;
	if (legacyLogoZone && !slots.logo) slots.logo = legacyLogoZone;
	if (legacyProductInfoZone && !slots.product_info)
		slots.product_info = legacyProductInfoZone;
	const migrated = { ...layout, slots };
	return {
		...migrated,
		customTitleText:
			!migrated.customTitleText || migrated.customTitleText === "Accessories"
				? "Headline"
				: migrated.customTitleText,
		brandMarkMode: resolveBrandMarkMode(migrated),
		...syncFromNodes(resolveNodes(migrated)),
	};
}

const LEGACY_BADGE_KINDS: BadgeKind[] = [
	"best_seller",
	"new_arrival",
	"discount_50",
	"limited_edition",
];

export function migrateProductBadges(
	products: ProductItemData[],
	layoutClipart?: string,
): ProductItemData[] {
	const legacyKind =
		layoutClipart && LEGACY_BADGE_KINDS.includes(layoutClipart as BadgeKind)
			? (layoutClipart as BadgeKind)
			: undefined;
	return products.map((product) => {
		const { isHighlighted, ...rest } = product;
		if (rest.badge) return rest;
		if (isHighlighted && legacyKind)
			return { ...rest, badge: { kind: legacyKind } };
		return rest;
	});
}
