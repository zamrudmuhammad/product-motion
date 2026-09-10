import {
	cardTopCountAfterMove,
	itemsInZone,
	resolveCardTopCount,
} from "../layout/layout-items";
import type { CanvasZone, LayoutItemId, TemplateElementLayout } from "../types";
import type { PlaceTarget } from "./types";

/**
 * Per-card frozen rects captured at drag start (see `useCanvasLayoutDrag`'s
 * `frozenRef`). Multi-card templates (Shuffle/Arc) render one item id per
 * card — a flat id→rect map would keep only one card's rect and hit-test
 * with the wrong geometry, so item rects are keyed `${cardIndex}:${id}`.
 */
export interface FrozenCards {
	items: Map<string, DOMRect>;
	cards: {
		center: DOMRect;
		photo: DOMRect | null;
		footer: DOMRect | null;
	}[];
}

/** Fraction of an item's width, measured from its right edge, that counts as
 * "aim right" (same-row, beside-it placement) rather than "aim at this slot". */
export const RIGHT_AIM_ZONE_RATIO = 0.3;

/**
 * Still used by the (unchanged) card-interior drag path — `useCanvasLayoutDrag`
 * now ENTERS that path via a dedicated pointer-down handler rather than
 * hit-testing zone membership (interior items are always `zone:
 * "product_card"` now, there's nothing else to migrate into), but once
 * inside, this still resolves which target the pointer is over. Its
 * `"header"`/`"footer"` branch is effectively unreachable post-migration
 * (those `[data-canvas-zone]` elements no longer render — see
 * `TemplateCardChrome`) but is left as-is rather than special-cased, since
 * removing it risks touching interior logic. The Layers panel's own,
 * separate zone-based reorder also still calls this directly — see plan doc
 * Fase 9/11 for eventual full removal.
 */
export function zoneAtPoint(
	root: HTMLElement | null,
	x: number,
	y: number,
): CanvasZone | null {
	const zones = Array.from(
		root?.querySelectorAll<HTMLElement>("[data-canvas-zone]") ?? [],
	);
	const hit = [...zones].reverse().find((zone) => {
		const rect = zone.getBoundingClientRect();
		return (
			x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom
		);
	});
	return (hit?.dataset.canvasZone as CanvasZone) || null;
}

/**
 * SINGLE resolver for "which [data-canvas-center] card is this" — every
 * card-aware read (hit-testing, drop index, vertical slot, swap, frozen
 * rects) must go through this or `cardIndexOf`, never re-query/re-derive
 * a card index locally. Multi-card templates (Shuffle/Arc) render one
 * card per product, all matching the same selectors — a second
 * hand-rolled copy of this resolution is exactly how the per-card
 * regression happened (TEMPLATE_ENGINE.md gotcha #9). Falls back to the
 * first card when none is directly under the pointer; null when there
 * are no cards at all.
 */
export function resolveCard(
	root: HTMLElement | null,
	x: number,
	y: number,
): { el: HTMLElement; index: number } | null {
	const cards = Array.from(
		root?.querySelectorAll<HTMLElement>("[data-canvas-center]") ?? [],
	);
	if (!cards.length) return null;
	const index = cards.findIndex((card) => {
		const r = card.getBoundingClientRect();
		return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
	});
	return index >= 0 ? { el: cards[index], index } : { el: cards[0], index: 0 };
}

/**
 * Index of the card CONTAINING `el` — the reverse direction of
 * `resolveCard` (element → card index, used when freezing/looking up an
 * item's rect rather than hit-testing a pointer). Pass a pre-queried
 * `cardEls` when calling this per-item in a loop to avoid re-querying
 * the DOM for every item.
 */
export function cardIndexOf(
	root: HTMLElement | null,
	el: HTMLElement,
	cardEls?: HTMLElement[],
): number {
	const cards =
		cardEls ??
		Array.from(
			root?.querySelectorAll<HTMLElement>("[data-canvas-center]") ?? [],
		);
	const idx = cards.indexOf(
		el.closest<HTMLElement>("[data-canvas-center]") as HTMLElement,
	);
	return idx < 0 ? 0 : idx;
}

/** Frozen rect for an item — keyed by the CARD the element renders in. */
export function frozenRect(
	root: HTMLElement | null,
	frozen: FrozenCards | null,
	el: HTMLElement,
	id: string,
): DOMRect {
	return (
		frozen?.items.get(`${cardIndexOf(root, el)}:${id}`) ??
		el.getBoundingClientRect()
	);
}

export function placeHitAtPoint(
	root: HTMLElement | null,
	frozen: FrozenCards | null,
	zone: CanvasZone | null,
	x: number,
	y: number,
): { rect: DOMRect; target: PlaceTarget } | null {
	if (!root || !zone) return null;
	if (zone === "header" || zone === "footer") {
		const el = root.querySelector<HTMLElement>(`[data-canvas-zone="${zone}"]`);
		const rect = el?.getBoundingClientRect();
		return rect ? { rect, target: zone } : null;
	}
	// Multi-card templates (Shuffle/Arc) render one card per product, each
	// transformed — hit-testing must use the CARD UNDER THE POINTER, not
	// the first card in the DOM (a translated side card). Single resolver
	// for this (see resolveCard above) — do not re-derive it here.
	const resolved = resolveCard(root, x, y);
	const card = resolved?.el;
	const frozenCard = resolved ? frozen?.cards[resolved.index] : undefined;
	const footer = card?.querySelector<HTMLElement>("[data-card-footer]");
	const photo = card?.querySelector<HTMLElement>("[data-canvas-photo]");
	// During a drag the photo (flex-1) and the bar resize as items move
	// between them — live ITEM rects would shift the photo↔bar boundary
	// under the held pointer and oscillate the target, which is why those
	// stay frozen. The divider itself is a different story: the footer bar
	// reserves its own `min-h-10` the INSTANT it mounts (dragging start),
	// even with zero items — which shrinks the photo out from under the
	// frozen-at-drag-start photo bottom right away. Comparing the pointer
	// against that now-stale bottom leaves a dead zone between where the
	// footer visually starts and where the frozen divider still thinks the
	// photo ends — on a card with an empty footer that dead zone can eat
	// the entire reachable footer strip, making it land only via
	// pixel-exact placement, never a normal mouse drag (real user report).
	// The footer CONTAINER's own position is stable through the drag (only
	// its CONTENTS reflow) — so once it exists, its live top edge is a safe,
	// accurate divider; only fall back to the frozen photo bottom for the
	// first instant of the drag, before the bar has mounted at all.
	if (frozenCard?.photo) {
		const liveFooterRect = footer?.getBoundingClientRect() ?? null;
		const divider = liveFooterRect?.top ?? frozenCard.photo.bottom;
		if (y < divider) {
			return { rect: frozenCard.photo, target: "card_photo" };
		}
		return {
			rect: liveFooterRect ?? frozenCard.footer ?? frozenCard.photo,
			target: "card_footer",
		};
	}
	const hit = [footer, photo].find((el) => {
		if (!el) return false;
		const r = el.getBoundingClientRect();
		return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
	});
	if (hit) {
		return {
			rect: hit.getBoundingClientRect(),
			target: hit === footer ? "card_footer" : "card_photo",
		};
	}
	const rect = (photo ?? footer ?? card)?.getBoundingClientRect();
	return rect ? { rect, target: "card_photo" } : null;
}

/**
 * Card-interior drop-index resolution — verbatim extraction of `dropIndex`'s
 * former `zone === "product_card"` branch (see plan doc Fase 2). Logic is
 * byte-for-byte unchanged; `dropIndex` below still delegates to this for
 * `zone === "product_card"` (the only zone interior items ever have now),
 * kept as its own function so the interior math is easy to audit in
 * isolation from the (now practically dead, see `zoneAtPoint`'s doc
 * comment) header/footer branch.
 */
export function cardInteriorDropIndex(
	root: HTMLElement | null,
	layout: TemplateElementLayout,
	frozen: FrozenCards | null,
	start: { x: number; y: number } | null,
	x: number,
	y: number,
	draggedId: LayoutItemId,
): { index: number; cardTopCount: number | undefined; aimsRight?: boolean } {
	// Beside-right placement requires HORIZONTAL intent: a mostly-vertical
	// drag means "above/below" (its column choice is the pointer's column),
	// while a sideways sweep past a wide sibling means "same row, beside".
	const horizontalIntent = start
		? Math.abs(x - start.x) > Math.abs(y - start.y)
		: false;
	{
		const cardIds = itemsInZone(layout, "product_card")
			.filter((item) => !item.hidden && !item.unplaced)
			.map((item) => item.id);
		const topCount = resolveCardTopCount(cardIds, layout);
		const fromIndex = cardIds.indexOf(draggedId);
		const wasInTop = fromIndex !== -1 && fromIndex < topCount;
		const remaining = cardIds.filter((id) => id !== draggedId);
		const remainingTop = wasInTop
			? topCount - 1
			: Math.min(topCount, remaining.length);
		// Scope = the card under the pointer (multi-card templates).
		const resolved = resolveCard(root, x, y);
		const scope = resolved?.el ?? null;
		const seen = new Set<string>();
		let passedPhoto = false;
		// Frozen photo rect of THE HOVERED CARD (see placeHitAtPoint).
		const frozenPhoto = resolved
			? (frozen?.cards[resolved.index]?.photo ?? null)
			: null;
		// Same staleness fix as placeHitAtPoint: the footer bar reserves its
		// own `min-h-10` the instant it mounts (even with zero items), which
		// shrinks the photo out from under the frozen-at-drag-start bottom —
		// comparing against that stale value here (the actual COMMIT path,
		// not just the visual highlight) is what silently kept an empty
		// footer un-droppable even once placeHitAtPoint's target label was
		// fixed. Prefer the live footer's top once it exists.
		const liveFooterTop =
			scope
				?.querySelector<HTMLElement>("[data-card-footer]")
				?.getBoundingClientRect().top ?? null;
		for (const el of Array.from(
			scope?.querySelectorAll<HTMLElement>(
				"[data-canvas-item], [data-canvas-photo]",
			) ?? [],
		)) {
			if (el.hasAttribute("data-canvas-photo")) {
				const divider =
					liveFooterTop ??
					frozenPhoto?.bottom ??
					el.getBoundingClientRect().bottom;
				// Divider = the photo's BOTTOM edge (the visual photo↔bar
				// boundary), not its midpoint — with a tall photo the midpoint
				// made overlay items feel stuck ("won't move down").
				if (y < divider) {
					return { index: remainingTop, cardTopCount: remainingTop + 1 };
				}
				passedPhoto = true;
				continue;
			}
			const id = el.dataset.canvasItem;
			if (!id || id === draggedId || seen.has(id)) continue;
			seen.add(id);
			const rect = frozenRect(root, frozen, el, id);
			if (y < rect.top + rect.height / 2) {
				const index = remaining.indexOf(id);
				// Aiming at the item's top-RIGHT region (its last
				// RIGHT_AIM_ZONE_RATIO of width) means "beside it, same row":
				// insert after it and flag the placement override. Without
				// this, sliding right above a wide sibling keeps landing on
				// top of it instead of beside it.
				const aimsRight =
					horizontalIntent &&
					x > rect.right - rect.width * RIGHT_AIM_ZONE_RATIO;
				return {
					index:
						aimsRight || index === -1
							? index === -1
								? remaining.length
								: index + 1
							: index,
					cardTopCount: passedPhoto ? remainingTop : remainingTop + 1,
					aimsRight,
				};
			}
		}
		return { index: remaining.length, cardTopCount: remainingTop };
	}
}

export function dropIndex(
	root: HTMLElement | null,
	layout: TemplateElementLayout,
	frozen: FrozenCards | null,
	start: { x: number; y: number } | null,
	zone: CanvasZone,
	x: number,
	y: number,
	draggedId: LayoutItemId,
): { index: number; cardTopCount: number | undefined; aimsRight?: boolean } {
	if (zone === "product_card") {
		return cardInteriorDropIndex(root, layout, frozen, start, x, y, draggedId);
	}
	const all = itemsInZone(layout, zone).filter((item) => item.id !== draggedId);
	// Beside-right placement requires HORIZONTAL intent: a mostly-vertical
	// drag means "above/below" (its column choice is the pointer's column),
	// while a sideways sweep past a wide sibling means "same row, beside".
	const horizontalIntent = start
		? Math.abs(x - start.x) > Math.abs(y - start.y)
		: false;
	const scope = root?.querySelector(`[data-canvas-zone="${zone}"]`);
	const indexById = new Map(all.map((item, i) => [item.id, i]));
	const seen = new Set<string>();
	for (const el of Array.from(
		scope?.querySelectorAll<HTMLElement>("[data-canvas-item]") ?? [],
	)) {
		const id = el.dataset.canvasItem;
		if (!id || id === draggedId || seen.has(id)) continue;
		seen.add(id);
		const rect = frozenRect(root, frozen, el, id);
		if (y < rect.top + rect.height / 2) {
			const index = indexById.get(id);
			// Aiming at the item's top-RIGHT region = same row: insert after
			// it and flag the placement override (mirrors product_card).
			const aimsRight =
				horizontalIntent && x > rect.right - rect.width * RIGHT_AIM_ZONE_RATIO;
			const insertAt =
				aimsRight || index === undefined
					? index === undefined
						? all.length
						: index + 1
					: index;
			return {
				index: insertAt,
				cardTopCount: cardTopCountAfterMove(layout, draggedId, zone, insertAt),
				aimsRight,
			};
		}
	}
	return {
		index: all.length,
		cardTopCount: cardTopCountAfterMove(layout, draggedId, zone, all.length),
	};
}
