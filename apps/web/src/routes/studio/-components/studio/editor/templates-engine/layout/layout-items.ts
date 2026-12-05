import { placementStyleId } from "../canvas-engine/grid-pack";
import { DEFAULT_BRAND_LOGO_SRC } from "../styling/brand-logo";
import { DEFAULT_CURRENCY } from "../styling/currency";
import type {
	BadgeKind,
	BrandMarkMode,
	BuiltinLayoutId,
	CanvasZone,
	FreeRect,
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

/**
 * Default free-position `rect` for a builtin catalog item on the MAIN
 * canvas, keyed by `zone` — only "header" (title) and "footer" (logo/brand)
 * ever reach `defaultNodes()` as free items (`product_card` items live
 * inside the Card, positioned by the card-interior engine instead, not by
 * `rect` at all). Without this, both fell back to the SAME
 * `CardPackChrome.DEFAULT_FREE_RECT` after every template switch/reset
 * — title and the brand badge landed on the exact same box and rendered
 * directly on top of each other (real user report: badge pill overlapping
 * the headline text after Reset).
 */
export function defaultFreeRectFor(
	zone: CanvasZone,
	itemId?: LayoutItemId,
): FreeRect | undefined {
	if (zone === "header") {
		if (itemId === "product_info") return { xPct: 8, yPct: 43, widthPct: 84 };
		if (itemId === "cta") return { xPct: 32, yPct: 51, widthPct: 36 };
		return { xPct: 8, yPct: 11, widthPct: 84 };
	}
	// Keep the brand/logo below the default card pack on the main canvas.
	// The card starts around 32% and occupies roughly the middle half of the
	// canvas, so placing the footer at 84% leaves a clear visual separation
	// while keeping the logo inside the canvas bounds.
	if (zone === "footer") return { xPct: 32, yPct: 84, widthPct: 36 };
	return undefined;
}

function defaultNodes(): LayoutNode[] {
	return LAYOUT_ITEMS.map((item) => ({
		id: item.id,
		kind: item.kind,
		zone: item.zone,
		rect: defaultFreeRectFor(item.zone, item.id),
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
		unplaced: node.unplaced,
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
		const zone = parseZone(
			(raw as string) === "hidden" ? spec?.zone : raw,
			spec?.zone ?? "product_card",
		);
		return {
			id,
			kind: (spec?.kind ?? id) as LayoutNodeKind,
			zone,
			rect: defaultFreeRectFor(zone, id),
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

/**
 * Every visible item that is NOT inside the Card Pack — the main canvas's
 * free-position items (title, logo, any custom node placed outside the
 * card), positioned via its own `LayoutNode.rect` rather than zone/column
 * placement. `product_card` items (badge/product_info/cta) are excluded —
 * they stay under `visibleZoneItems(layout, "product_card")` and the
 * card-interior drag engine, unchanged. `header`/`footer` are no longer
 * distinct canvas regions (see plan doc), so both collapse into this one
 * list — a node's `zone` value still happens to read "header" or "footer"
 * internally (an implementation detail carried over for now, see plan doc
 * Fase 6/11), but nothing renders that distinction anymore.
 */
export function visibleFreeItems(layout: TemplateElementLayout) {
	const result: ReturnType<typeof toDescriptor>[] = [];
	for (const node of resolveNodes(layout)) {
		if (node.zone === "product_card") continue;
		if (node.hidden || node.unplaced) continue;
		result.push(toDescriptor(node));
	}
	return result;
}

/**
 * "Reset semua element item" (Timeline reset menu) — rebuilds nodes from
 * the builtin `LAYOUT_ITEMS` catalog, which drops any custom text/image
 * items the user added via "+Add item". Owns item PLACEMENT/STRUCTURE only.
 * Visual/style knobs (radius, scale, currency, card transition, etc.) are
 * `defaultStyleConfig`'s job below — see that doc comment before adding a
 * new `TemplateElementLayout` field to either list.
 */
export function defaultLayoutPlacement(): Pick<
	TemplateElementLayout,
	| "nodes"
	| "slots"
	| "layoutOrder"
	| "copyStyles"
	| "cardTopCount"
	| "cardPreset"
	| "zoneSpacing"
	| "cardRect"
	| "cardScale"
	| "cardHidden"
> {
	return {
		...syncFromNodes(defaultNodes()),
		copyStyles: {},
		cardTopCount: undefined,
		cardPreset: "full_gap",
		zoneSpacing: "compact",
		cardRect: undefined,
		cardScale: undefined,
		cardHidden: undefined,
	};
}

/**
 * "Reset style" (Timeline reset menu) — every `TemplateElementLayout` field
 * that is a pure visual/style knob, NOT item placement/structure (that's
 * `defaultLayoutPlacement` above), NOT user-authored TEXT content (that's
 * `defaultTextContent` below), and NOT canvas background/shader
 * (`backgroundStyle`/`baseBackground`/`backgroundShader` in
 * `useEditorState` — deliberately out of scope for every timeline reset
 * action; the user resets background themselves via the Style tab).
 *
 * `brandMarkMode`/`brandLogoImage` are deliberately EXCLUDED even though
 * they live right next to style fields on the type: `brandMarkMode` is a
 * content-mode switch (text vs. uploaded logo), not a style knob, and
 * resetting it to `"text"` would visually hide an uploaded logo even
 * though `brandLogoImage` itself was never touched (real user report:
 * "reset style menghapus logo yang diupload"). Neither belongs in
 * `defaultTextContent` either — a logo isn't text.
 *
 * Adding a field to `TemplateElementLayout`? Decide which of the three
 * reset functions in this file it belongs in (or none, if it's user
 * content this app doesn't reset at all, like `brandLogoImage`) so the
 * reset menu keeps resetting everything it claims to, and nothing else.
 */
export function defaultStyleConfig(): Pick<
	TemplateElementLayout,
	| "clipartBadge"
	| "cardRadius"
	| "zoneScale"
	| "currency"
	| "cardTransition"
	| "productInfoHidden"
> {
	return {
		clipartBadge: "none",
		cardRadius: undefined,
		zoneScale: undefined,
		currency: DEFAULT_CURRENCY,
		cardTransition: undefined,
		productInfoHidden: undefined,
	};
}

/**
 * "Reset Teks ke Default" (Timeline reset menu) — the template's built-in
 * TEXT fields only (headline, brand name, CTA label). Does not touch item
 * placement/structure (`defaultLayoutPlacement`), style (`defaultStyleConfig`),
 * or `brandMarkMode`/`brandLogoImage` (a mode switch and an uploaded asset,
 * not text — see `defaultStyleConfig`'s doc comment). Per-product copy
 * (headline/description/price on `ProductItemData`) is a different reset,
 * already covered by "Reset Produk" (`useEditorState.handleResetProducts`).
 */
export function defaultTextContent(): Pick<
	TemplateElementLayout,
	"customTitleText" | "customBrandText" | "ctaText"
> {
	return {
		customTitleText: "Headline",
		customBrandText: "COMPLEX",
		ctaText: "Shop Now",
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
	const cardIds = itemsInZone(layout, "product_card")
		.filter((item) => !item.hidden && !item.unplaced)
		.map((item) => item.id);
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
	const visible = group.filter((item) => !item.hidden && !item.unplaced);
	if (visibleInsertIndex >= visible.length) {
		if (!visible.length) return group.length;
		return (
			group.findIndex((item) => item.id === visible[visible.length - 1].id) + 1
		);
	}
	return group.findIndex((item) => item.id === visible[visibleInsertIndex].id);
}

/**
 * Same conversion as `zoneIndexFromVisibleInsert`, but for surfaces (Layers
 * panel, Timeline) whose rows still show `hidden` items and only omit
 * `unplaced` ones — so the DOM-measured insert index only excludes
 * `unplaced` nodes, not hidden ones.
 */
export function zoneIndexFromRowInsert(
	layout: TemplateElementLayout,
	zone: CanvasZone,
	draggedId: LayoutItemId,
	rowInsertIndex: number,
): number {
	const group = itemsInZone(layout, zone).filter(
		(item) => item.id !== draggedId,
	);
	const rows = group.filter((item) => !item.unplaced);
	if (rowInsertIndex >= rows.length) {
		if (!rows.length) return group.length;
		return group.findIndex((item) => item.id === rows[rows.length - 1].id) + 1;
	}
	return group.findIndex((item) => item.id === rows[rowInsertIndex].id);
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

/**
 * Remaps the ZONE of built-in items only (title/clipart_badge/product_info/
 * cta/logo) to a template's own `defaultSlots` (`registry.ts` metadata) —
 * used on template switch so a built-in item doesn't stay stranded in
 * whatever zone the PREVIOUS template happened to leave it in (real risk:
 * `handleSelectTemplate` used to leave `layoutConfig` completely untouched
 * across a switch — see the root AGENTS.md gotcha). Any custom text/image
 * node (uuid id, not a key in `defaultSlots`) is left exactly where the
 * user put it — this is a structural-safety reset, not a full layout reset.
 */
export function applyTemplateDefaultSlots(
	layout: TemplateElementLayout,
	defaultSlots: Partial<Record<BuiltinLayoutId, CanvasZone>>,
): Pick<TemplateElementLayout, "nodes" | "slots" | "layoutOrder"> {
	const nodes = resolveNodes(layout).map((node) => {
		const targetZone = defaultSlots[node.id as BuiltinLayoutId];
		if (!targetZone || targetZone === node.zone) return node;
		return {
			...node,
			zone: targetZone,
			// A clean bootstrap has no rect for items that started in
			// `product_card`. When a template promotes one of them to a free
			// canvas zone (Promo Marquee's product info/CTA), seed its correct
			// position instead of letting both fall back to the headline box.
			rect: node.rect ?? defaultFreeRectFor(targetZone, node.id),
		};
	});
	return syncFromNodes(nodes);
}

/**
 * Companion to `applyTemplateDefaultSlots` for the case it deliberately
 * doesn't cover: custom text/image nodes have no `defaultSlots` entry, so on
 * a template's first-ever visit this session they'd otherwise silently keep
 * whichever zone the PREVIOUS template left them in — which may not even
 * exist visually in the new template. Marks every custom node `unplaced`
 * instead, so it drops out of canvas rendering (`visibleZoneItems`) and its
 * old zone's Layers/Timeline list, and surfaces in the Layers panel's
 * "Belum ditempatkan" section for the user to explicitly re-place via
 * `placeUnplacedItem`. Only called on first-visit — a template the user has
 * already customized restores its own remembered snapshot instead (see
 * `handleSelectTemplate`), which never needs this.
 */
export function markCustomNodesUnplaced(
	layout: TemplateElementLayout,
): Pick<TemplateElementLayout, "nodes" | "slots" | "layoutOrder"> {
	const nodes = resolveNodes(layout).map((node) =>
		node.kind === "text" || node.kind === "image"
			? { ...node, unplaced: true }
			: node,
	);
	return syncFromNodes(nodes);
}

/** Custom nodes currently held outside the canvas — see `LayoutNode.unplaced`. */
export function unplacedItems(
	layout: TemplateElementLayout,
): LayoutItemDescriptor[] {
	return resolveNodes(layout)
		.filter((node) => node.unplaced)
		.map(toDescriptor);
}

/** Assigns a zone to a held item and clears its `unplaced` flag. */
export function placeUnplacedItem(
	layout: TemplateElementLayout,
	itemId: LayoutItemId,
	zone: CanvasZone,
): Pick<TemplateElementLayout, "nodes" | "slots" | "layoutOrder"> {
	return patchLayoutNode(layout, itemId, { zone, unplaced: false });
}

/**
 * Alternative to `placeUnplacedItem` for a held item the user doesn't want
 * to re-place right now: keeps it (and its last known `zone`) but hides it,
 * same as the manual hide toggle on any other item. Clears `unplaced` since
 * hidden items already have an explicit, intentional resting state — the
 * user can un-hide and re-place it later from the Layers panel.
 */
export function hideUnplacedItem(
	layout: TemplateElementLayout,
	itemId: LayoutItemId,
): Pick<TemplateElementLayout, "nodes" | "slots" | "layoutOrder"> {
	return patchLayoutNode(layout, itemId, { hidden: true, unplaced: false });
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
	// Upgrade untouched projects created before the shared placeholder logo
	// existed. An explicit Logo field (including an empty/customized one) or a
	// user-authored brand keeps its existing choice intact.
	const hasBrandLogoField = Object.hasOwn(layout, "brandLogoImage");
	const shouldMigrateDefaultLogo =
		!hasBrandLogoField &&
		resolveBrandMarkMode(migrated) === "text" &&
		migrated.customBrandText?.trim() === "COMPLEX" &&
		!migrated.contentOrigins?.brand;
	const legacyPromoTitle = migrated.customTitleText?.trim();
	const legacyPromoPlaceholder =
		!migrated.contentOrigins?.title &&
		(legacyPromoTitle === "50%\nOFF" ||
			legacyPromoTitle === "CLEARANCE SALE — UP TO 15% OFF");
	const legacyOrigins = { ...migrated.contentOrigins };
	if (
		!legacyPromoPlaceholder &&
		!legacyOrigins.title &&
		migrated.customTitleText &&
		migrated.customTitleText !== "Headline"
	)
		legacyOrigins.title = "user";
	if (
		!legacyOrigins.brand &&
		migrated.customBrandText &&
		migrated.customBrandText !== "COMPLEX"
	)
		legacyOrigins.brand = "user";
	if (!legacyOrigins.cta && migrated.ctaText && migrated.ctaText !== "Shop Now")
		legacyOrigins.cta = "user";
	return {
		...migrated,
		...(shouldMigrateDefaultLogo
			? {
					brandLogoImage: DEFAULT_BRAND_LOGO_SRC,
					brandMarkMode: "logo" as const,
				}
			: {}),
		customTitleText: legacyPromoPlaceholder
			? "Headline"
			: !migrated.customTitleText || migrated.customTitleText === "Accessories"
				? "Headline"
				: migrated.customTitleText,
		contentOrigins: legacyPromoPlaceholder
			? { ...legacyOrigins, title: "template-placeholder" }
			: legacyOrigins,
		brandMarkMode: shouldMigrateDefaultLogo
			? "logo"
			: resolveBrandMarkMode(migrated),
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
