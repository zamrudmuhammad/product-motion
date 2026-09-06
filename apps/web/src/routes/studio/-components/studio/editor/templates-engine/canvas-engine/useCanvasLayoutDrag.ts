import {
	type PointerEvent as ReactPointerEvent,
	useEffect,
	useRef,
	useState,
} from "react";
import {
	cardTopCountAfterMove,
	itemsInZone,
	moveLayoutItem,
	resolveCardTopCount,
	swapLayoutItems,
	zoneIndexFromVisibleInsert,
} from "../layout/layout-items";
import type { CanvasZone, LayoutItemId, TemplateElementLayout } from "../types";
import { colFromX, dragKind, rangedFromStart } from "./geometry";
import { itemTrack, placementStyleId } from "./grid-pack";
import type { CanvasDrag, PlaceSide, PlaceTarget } from "./types";

export function visibleZoneItems(
	layout: TemplateElementLayout,
	zone: "header" | "product_card" | "footer",
) {
	return itemsInZone(layout, zone).filter((item) => !item.hidden);
}

/**
 * Drag/resize/placement engine for a TemplateElementLayout. It hit-tests the
 * DOM via the data-canvas-* attribute contract to figure out which zone,
 * column, and (inside product_card) photo-vs-footer region the pointer is
 * over, then writes back a new layout through onUpdateLayout. Required
 * attributes on the rendered tree: data-canvas-zone="header"|"footer"|
 * "product_card" on each zone container, data-canvas-item on every draggable
 * item, data-resize="left"|"right" on its resize handles, and — inside the
 * active product_card — data-canvas-center on the card wrapper plus
 * data-canvas-photo / data-card-footer on its photo and footer regions.
 * Purely mechanical: zero visual opinion, works for any template that
 * renders through CanvasItem/PlaceColumns with this contract.
 */
export function useCanvasLayoutDrag(
	layout: TemplateElementLayout,
	onUpdateLayout?: (patch: Partial<TemplateElementLayout>) => void,
	onSelect?: (id: LayoutItemId) => void,
) {
	const rootRef = useRef<HTMLDivElement>(null);
	const layoutRef = useRef(layout);
	const startRef = useRef<{
		id: LayoutItemId;
		x: number;
		y: number;
		col: 0 | 1 | 2 | null;
		target: PlaceTarget | null;
		mode: "move" | "resize";
		edge: "left" | "right";
		lo: 0 | 1 | 2;
		hi: 0 | 1 | 2;
		span: 1 | 2 | 3;
	} | null>(null);
	const draggingRef = useRef<LayoutItemId | null>(null);
	const liveRef = useRef<TemplateElementLayout | null>(null);
	const bandRef = useRef<{
		target: PlaceTarget;
		left: number;
		width: number;
		top: number;
		height: number;
	} | null>(null);
	const hoverColRef = useRef<0 | 1 | 2 | null>(null);
	const appliedTargetRef = useRef<PlaceTarget | null>(null);
	const dragSigRef = useRef("");
	/** Pre-drag layout — swap commits are computed from this, not the live one. */
	const baseRef = useRef<TemplateElementLayout | null>(null);
	const swapRef = useRef<{ id: LayoutItemId; dir: "up" | "down" } | null>(null);
	/**
	 * Item rects frozen at drag start (the resting layout WITHOUT the dragged
	 * item). Insert/slot decisions must be measured against these — the live
	 * DOM shifts every time the dragged item is inserted, which would move
	 * the geometry under the held pointer and make decisions flip-flop.
	 */
	const frozenRef = useRef<{
		items: Map<string, DOMRect>;
		/** Per-CARD frozen rects, DOM order. Multi-card templates (Shuffle/Arc) render one [data-canvas-center] per product — global single-card rects would hit-test against a transformed side card. */
		cards: {
			center: DOMRect;
			photo: DOMRect | null;
			footer: DOMRect | null;
		}[];
	} | null>(null);
	/** True once a live insert happened during this drag — swaps only fire for pure micro-gestures (no insert). */
	const insertedRef = useRef(false);
	const [liveLayout, setLiveLayout] = useState<TemplateElementLayout | null>(
		null,
	);
	const [draggingId, setDraggingId] = useState<LayoutItemId | null>(null);
	const [resizing, setResizing] = useState(false);
	const [hotZone, setHotZone] = useState<CanvasZone | null>(null);
	const [hotCols, setHotCols] = useState<PlaceSide[]>([]);
	const [hotPlaceTarget, setHotPlaceTarget] = useState<PlaceTarget | null>(
		null,
	);
	const [swap, setSwap] = useState<{
		id: LayoutItemId;
		dir: "up" | "down";
	} | null>(null);
	useEffect(() => {
		layoutRef.current = liveLayout ?? layout;
	}, [liveLayout, layout]);

	const zoneAtPoint = (x: number, y: number): CanvasZone | null => {
		const zones = Array.from(
			rootRef.current?.querySelectorAll<HTMLElement>("[data-canvas-zone]") ??
				[],
		);
		const hit = [...zones].reverse().find((zone) => {
			const rect = zone.getBoundingClientRect();
			return (
				x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom
			);
		});
		return (hit?.dataset.canvasZone as CanvasZone) || null;
	};

	const placeHitAtPoint = (
		x: number,
		y: number,
	): { rect: DOMRect; target: PlaceTarget } | null => {
		const root = rootRef.current;
		const zone = zoneAtPoint(x, y);
		if (!root || !zone) return null;
		if (zone === "header" || zone === "footer") {
			const el = root.querySelector<HTMLElement>(
				`[data-canvas-zone="${zone}"]`,
			);
			const rect = el?.getBoundingClientRect();
			return rect ? { rect, target: zone } : null;
		}
		// Multi-card templates (Shuffle/Arc) render one card per product, each
		// transformed — hit-testing must use the CARD UNDER THE POINTER, not
		// the first card in the DOM (a translated side card). Single resolver
		// for this (see resolveCard below) — do not re-derive it here.
		const resolved = resolveCard(x, y);
		const card = resolved?.el;
		const frozenCard = resolved
			? frozenRef.current?.cards[resolved.index]
			: undefined;
		const footer = card?.querySelector<HTMLElement>("[data-card-footer]");
		const photo = card?.querySelector<HTMLElement>("[data-canvas-photo]");
		// During a drag the photo (flex-1) and the bar resize as items move
		// between them — live rects would shift the photo↔bar boundary under
		// the held pointer and oscillate the target. Use the frozen photo
		// bottom of THIS card as the divider (same rect dropIndex measures).
		if (frozenCard?.photo) {
			const frozenBottom = frozenCard.photo.bottom;
			if (y < frozenBottom) {
				return { rect: frozenCard.photo, target: "card_photo" };
			}
			return {
				rect: frozenCard.footer ?? frozenCard.photo,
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
	};

	const lockBand = (hit: { rect: DOMRect; target: PlaceTarget }) => {
		const prev = bandRef.current;
		if (prev && prev.target === hit.target) return prev;
		const next = {
			target: hit.target,
			left: hit.rect.left,
			width: hit.rect.width,
			top: hit.rect.top,
			height: hit.rect.height,
		};
		bandRef.current = next;
		hoverColRef.current = null;
		return next;
	};

	const dropIndex = (
		zone: CanvasZone,
		x: number,
		y: number,
		draggedId: LayoutItemId,
	) => {
		const root = rootRef.current;
		const layout = layoutRef.current;
		const all = itemsInZone(layout, zone).filter(
			(item) => item.id !== draggedId,
		);
		// Beside-right placement requires HORIZONTAL intent: a mostly-vertical
		// drag means "above/below" (its column choice is the pointer's column),
		// while a sideways sweep past a wide sibling means "same row, beside".
		const start = startRef.current;
		const horizontalIntent = start
			? Math.abs(x - start.x) > Math.abs(y - start.y)
			: false;

		if (zone === "product_card") {
			const cardIds = visibleZoneItems(layout, "product_card").map(
				(item) => item.id,
			);
			const topCount = resolveCardTopCount(cardIds, layout);
			const fromIndex = cardIds.indexOf(draggedId);
			const wasInTop = fromIndex !== -1 && fromIndex < topCount;
			const remaining = cardIds.filter((id) => id !== draggedId);
			const remainingTop = wasInTop
				? topCount - 1
				: Math.min(topCount, remaining.length);
			// Scope = the card under the pointer (multi-card templates).
			const resolved = resolveCard(x, y);
			const scope = resolved?.el ?? null;
			const seen = new Set<string>();
			let passedPhoto = false;
			// Frozen photo rect of THE HOVERED CARD (see placeHitAtPoint).
			const frozenPhoto = resolved
				? (frozenRef.current?.cards[resolved.index]?.photo ?? null)
				: null;
			for (const el of Array.from(
				scope?.querySelectorAll<HTMLElement>(
					"[data-canvas-item], [data-canvas-photo]",
				) ?? [],
			)) {
				if (el.hasAttribute("data-canvas-photo")) {
					const rect = frozenPhoto ?? el.getBoundingClientRect();
					// Divider = the photo's BOTTOM edge (the visual photo↔bar
					// boundary), not its midpoint — with a tall photo the midpoint
					// made overlay items feel stuck ("won't move down").
					if (y < rect.bottom) {
						return { index: remainingTop, cardTopCount: remainingTop + 1 };
					}
					passedPhoto = true;
					continue;
				}
				const id = el.dataset.canvasItem;
				if (!id || id === draggedId || seen.has(id)) continue;
				seen.add(id);
				const rect = frozenRect(el, id);
				if (y < rect.top + rect.height / 2) {
					const index = remaining.indexOf(id);
					// Aiming at the item's top-RIGHT region (its last 30% of width)
					// means "beside it, same row": insert after it and flag the
					// placement override. Without this, sliding right above a wide
					// sibling keeps landing on top of it instead of beside it.
					const aimsRight =
						horizontalIntent && x > rect.right - rect.width * 0.3;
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

		const scope = root?.querySelector(`[data-canvas-zone="${zone}"]`);
		const indexById = new Map(all.map((item, i) => [item.id, i]));
		const seen = new Set<string>();
		for (const el of Array.from(
			scope?.querySelectorAll<HTMLElement>("[data-canvas-item]") ?? [],
		)) {
			const id = el.dataset.canvasItem;
			if (!id || id === draggedId || seen.has(id)) continue;
			seen.add(id);
			const rect = frozenRect(el, id);
			if (y < rect.top + rect.height / 2) {
				const index = indexById.get(id);
				// Aiming at the item's top-RIGHT region = same row: insert after
				// it and flag the placement override (mirrors product_card).
				const aimsRight = horizontalIntent && x > rect.right - rect.width * 0.3;
				const insertAt =
					aimsRight || index === undefined
						? index === undefined
							? all.length
							: index + 1
						: index;
				return {
					index: insertAt,
					cardTopCount: cardTopCountAfterMove(
						layout,
						draggedId,
						zone,
						insertAt,
					),
					aimsRight,
				};
			}
		}
		return {
			index: all.length,
			cardTopCount: cardTopCountAfterMove(layout, draggedId, zone, all.length),
		};
	};

	const layoutFromPointer = (
		draggedId: LayoutItemId,
		x: number,
		y: number,
	): TemplateElementLayout | null => {
		const base = layoutRef.current;
		const zone = zoneAtPoint(x, y);
		const hit = placeHitAtPoint(x, y);
		const start = startRef.current;
		if (!hit) {
			if (!zone) return null;
			return base;
		}
		const band = lockBand(hit);
		const hoverCol = colFromX(
			band,
			x,
			// Mirror the pointer-move path: hold bypass for MOVE only.
			hit.target === "card_photo" && start?.mode === "move"
				? null
				: hoverColRef.current,
		);
		hoverColRef.current = hoverCol;
		if (start) {
			if (start.target !== hit.target) start.target = hit.target;
		}
		const ranged = rangedFromStart(start, hoverCol);
		const styleId = placementStyleId(draggedId);
		const targetChanged = hit.target !== appliedTargetRef.current;
		if (appliedTargetRef.current == null) {
			appliedTargetRef.current = hit.target;
			return {
				...base,
				copyStyles: withPlacement(base, styleId, ranged.place, ranged.span),
			};
		}
		if (zone) {
			if (targetChanged) appliedTargetRef.current = hit.target;
			// Recompute on every signature change (target/place/span/slot), not
			// only on target change — otherwise vertical drags inside the card
			// never move items between rows, unlike the header/footer zones.
			const { index, cardTopCount, aimsRight } = dropIndex(
				zone,
				x,
				y,
				draggedId,
			);
			const zoneIndex =
				zone === "product_card"
					? zoneIndexFromVisibleInsert(base, zone, draggedId, index)
					: index;
			// Aims-right inserts beside a wide sibling: the pointer's own column
			// may still be under the sibling, so nudge a 1-col item into the
			// free column right of it (otherwise packRows pushes it below).
			const placement =
				aimsRight && (start?.span ?? 1) === 1 ? "right" : ranged.place;
			insertedRef.current = true;
			return {
				...base,
				...moveLayoutItem(base, draggedId, zone, zoneIndex),
				cardTopCount,
				copyStyles: withPlacement(base, styleId, placement, ranged.span),
			};
		}
		return {
			...base,
			copyStyles: withPlacement(base, styleId, ranged.place, ranged.span),
		};
	};

	/**
	 * Merges the drag's placement/colSpan for one style id into a copy of the
	 * base copyStyles (same shape the old inline spread produced).
	 */
	const withPlacement = (
		base: TemplateElementLayout,
		styleId: string,
		placement: PlaceSide,
		colSpan: 1 | 2 | 3,
	) => ({
		...base.copyStyles,
		[styleId]: {
			...base.copyStyles?.[styleId],
			placement,
			colSpan,
		},
	});

	/**
	 * Vertical slot signature: how many item midpoints the pointer has passed
	 * in the current scope (plus the photo-boundary half for product_card).
	 * Including this in the drag signature makes vertical drags update the
	 * layout live, matching the horizontal behavior driven by place/span.
	 */
	const verticalSlotAt = (x: number, y: number): number => {
		const zone = zoneAtPoint(x, y);
		const draggedId = draggingRef.current;
		if (!zone) return 0;
		const resolved = zone === "product_card" ? resolveCard(x, y) : null;
		const scope =
			zone === "product_card"
				? (resolved?.el ?? null)
				: rootRef.current?.querySelector<HTMLElement>(
						`[data-canvas-zone="${zone}"]`,
					);
		let count = 0;
		for (const el of Array.from(
			scope?.querySelectorAll<HTMLElement>("[data-canvas-item]") ?? [],
		)) {
			const id = el.dataset.canvasItem;
			// Exclude the dragged item — its own rect must not drive the slot
			// signature (it moves with every insert, which would flip the sig).
			if (!id || id === draggedId) continue;
			const rect = frozenRect(el, id);
			if (y > rect.top + rect.height / 2) count += 1;
		}
		if (zone === "product_card" && resolved) {
			const photo = scope?.querySelector<HTMLElement>("[data-canvas-photo]");
			const rect = photo
				? (frozenRef.current?.cards[resolved.index]?.photo ??
					photo.getBoundingClientRect())
				: null;
			if (rect && y > rect.bottom) count += 0.5;
		}
		return count;
	};

	/**
	 * Vertical-swap candidate detection (backlog/swap-vertical-drag.md): the
	 * topmost item in the CURRENT band whose column overlaps the dragged
	 * item's column and whose rect is within half its own height of the
	 * pointer. Returns the candidate and the direction the target should
	 * bump away from the dragged item.
	 */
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
	const resolveCard = (
		x: number,
		y: number,
	): { el: HTMLElement; index: number } | null => {
		const cards = Array.from(
			rootRef.current?.querySelectorAll<HTMLElement>("[data-canvas-center]") ??
				[],
		);
		if (!cards.length) return null;
		const index = cards.findIndex((card) => {
			const r = card.getBoundingClientRect();
			return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
		});
		return index >= 0
			? { el: cards[index], index }
			: { el: cards[0], index: 0 };
	};

	/**
	 * Index of the card CONTAINING `el` — the reverse direction of
	 * `resolveCard` (element → card index, used when freezing/looking up an
	 * item's rect rather than hit-testing a pointer). Pass a pre-queried
	 * `cardEls` when calling this per-item in a loop to avoid re-querying
	 * the DOM for every item.
	 */
	const cardIndexOf = (el: HTMLElement, cardEls?: HTMLElement[]): number => {
		const cards =
			cardEls ??
			Array.from(
				rootRef.current?.querySelectorAll<HTMLElement>(
					"[data-canvas-center]",
				) ?? [],
			);
		const idx = cards.indexOf(
			el.closest<HTMLElement>("[data-canvas-center]") as HTMLElement,
		);
		return idx < 0 ? 0 : idx;
	};

	/** Frozen rect for an item — keyed by the CARD the element renders in. */
	const frozenRect = (el: HTMLElement, id: string): DOMRect =>
		frozenRef.current?.items.get(`${cardIndexOf(el)}:${id}`) ??
		el.getBoundingClientRect();

	const swapCandidateAt = (
		draggedId: LayoutItemId,
		x: number,
		y: number,
	): { id: LayoutItemId; dir: "up" | "down" } | null => {
		const start = startRef.current;
		const base = baseRef.current;
		if (!start || start.mode !== "move" || !base) return null;
		// Vertical intent only: dragging sideways means "reposition into
		// another column", never "swap" — without this, sweeping right past
		// a wide sibling's vertical reach would hijack the move into a swap.
		if (Math.abs(y - start.y) < Math.abs(x - start.x)) return null;
		const zone = zoneAtPoint(x, y);
		if (!zone) return null;
		// Same-zone only: swapping only makes sense between stacked items of
		// one zone; a cross-zone hover must keep the normal insert behavior.
		const zoneIds = new Set(
			itemsInZone(base, zone).map((item) => item.id as string),
		);
		if (!zoneIds.has(draggedId as string)) return null;
		// The dragged item renders in EVERY card of multi-card templates —
		// use the instance inside the card under the pointer.
		const scope =
			zone === "product_card"
				? (resolveCard(x, y)?.el ?? null)
				: rootRef.current?.querySelector<HTMLElement>(
						`[data-canvas-zone="${zone}"]`,
					);
		const dragged = scope?.querySelector<HTMLElement>(
			`[data-canvas-item="${draggedId}"]`,
		);
		const draggedRect = dragged?.getBoundingClientRect();
		if (!draggedRect) return null;
		for (const el of Array.from(
			scope?.querySelectorAll<HTMLElement>("[data-canvas-item]") ?? [],
		)) {
			const id = el.dataset.canvasItem;
			if (!id || id === draggedId || !zoneIds.has(id)) continue;
			const rect = el.getBoundingClientRect();
			const overlapsColumn =
				rect.left < draggedRect.right && draggedRect.left < rect.right;
			if (!overlapsColumn) continue;
			const reach = rect.height * 0.5;
			if (y < rect.top - reach || y > rect.bottom + reach) continue;
			const dir: "up" | "down" = y > rect.top + rect.height / 2 ? "up" : "down";
			return { id: id as LayoutItemId, dir };
		}
		return null;
	};

	const onItemPointerDown = (event: ReactPointerEvent, id: LayoutItemId) => {
		if (!onUpdateLayout || event.button !== 0) return;
		if (
			(event.target as HTMLElement).closest("button, input, textarea, select")
		)
			return;
		onSelect?.(id);
		event.preventDefault();
		const track = itemTrack(id, layoutRef.current);
		const left = (track.start - 1) as 0 | 1 | 2;
		const right = Math.min(2, left + track.span - 1) as 0 | 1 | 2;
		const kind = dragKind(
			event.currentTarget as HTMLElement,
			event.clientX,
			event.target,
		);
		startRef.current = {
			id,
			x: event.clientX,
			y: event.clientY,
			col: null,
			target: null,
			mode: kind === "move" ? "move" : "resize",
			edge: kind === "left" ? "left" : "right",
			lo: left,
			hi: right,
			span: track.span,
		};
		rootRef.current?.setPointerCapture(event.pointerId);
	};

	const onRootPointerMove = (event: ReactPointerEvent) => {
		const start = startRef.current;
		if (!start) return;
		if (!draggingRef.current) {
			if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < 6)
				return;
			draggingRef.current = start.id;
			setDraggingId(start.id);
			setResizing(start.mode === "resize");
			liveRef.current = layoutRef.current;
			baseRef.current = layoutRef.current;
			{
				const items = new Map<string, DOMRect>();
				// Item rects are keyed per CARD (multi-card templates render the
				// same item id inside every card — a flat id map would keep only
				// one card's rect and hit-test with the wrong geometry).
				const cardEls = Array.from(
					rootRef.current?.querySelectorAll<HTMLElement>(
						"[data-canvas-center]",
					) ?? [],
				);
				for (const el of Array.from(
					rootRef.current?.querySelectorAll<HTMLElement>(
						"[data-canvas-item]",
					) ?? [],
				)) {
					const id = el.dataset.canvasItem;
					if (!id) continue;
					const cardIdx = cardIndexOf(el, cardEls);
					items.set(`${cardIdx}:${id}`, el.getBoundingClientRect());
				}
				const cards: {
					center: DOMRect;
					photo: DOMRect | null;
					footer: DOMRect | null;
				}[] = [];
				for (const card of cardEls) {
					cards.push({
						center: card.getBoundingClientRect(),
						photo:
							card
								.querySelector<HTMLElement>("[data-canvas-photo]")
								?.getBoundingClientRect() ?? null,
						footer:
							card
								.querySelector<HTMLElement>("[data-card-footer]")
								?.getBoundingClientRect() ?? null,
					});
				}
				frozenRef.current = { items, cards };
			}
			bandRef.current = null;
			hoverColRef.current = null;
			appliedTargetRef.current = null;
			swapRef.current = null;
			insertedRef.current = false;
			setSwap(null);
			setLiveLayout(layoutRef.current);
			dragSigRef.current = "";
		}
		setHotZone(zoneAtPoint(event.clientX, event.clientY));
		const hit = placeHitAtPoint(event.clientX, event.clientY);
		if (!hit) {
			setHotCols([]);
			setHotPlaceTarget(null);
			return;
		}
		const band = lockBand(hit);
		if (start.target !== hit.target) {
			start.target = hit.target;
			hoverColRef.current = null;
		}
		const hoverCol = colFromX(
			band,
			event.clientX,
			// Hold bypass is for MOVE only: repositioning must track the
			// pointer. RESIZE needs the hysteresis — each column flip changes
			// the span, so without it stretching jumps at every boundary.
			hit.target === "card_photo" && start.mode === "move"
				? null
				: hoverColRef.current,
		);
		hoverColRef.current = hoverCol;
		const ranged = rangedFromStart(start, hoverCol);
		setHotCols(ranged.cols);
		setHotPlaceTarget(hit.target);
		const draggedId = draggingRef.current;
		if (!draggedId || !onUpdateLayout) return;
		const candidate = swapCandidateAt(draggedId, event.clientX, event.clientY);
		if (
			candidate?.id !== swapRef.current?.id ||
			candidate?.dir !== swapRef.current?.dir
		) {
			swapRef.current = candidate;
			setSwap(candidate);
		}
		// Signature built from the SAME hoverCol the lanes use (hold already
		// bypassed over the photo) — computing it separately with the hold made
		// the recompute trigger lag one column behind the lanes on the overlay.
		const slot =
			start.mode === "move" ? verticalSlotAt(event.clientX, event.clientY) : "";
		const sig = `${hit.target}:${start.mode}:${ranged.place}:${ranged.span}:${slot}`;
		if (sig === dragSigRef.current) return;
		const next = layoutFromPointer(draggedId, event.clientX, event.clientY);
		if (!next) return;
		dragSigRef.current = sig;
		liveRef.current = next;
		layoutRef.current = next;
		setLiveLayout(next);
	};

	const endDrag = (event: ReactPointerEvent) => {
		const draggedId = draggingRef.current;
		if (rootRef.current?.hasPointerCapture(event.pointerId)) {
			rootRef.current.releasePointerCapture(event.pointerId);
		}
		if (draggedId && onUpdateLayout) {
			const swapWith = swapRef.current;
			// Swap only wins for PURE micro-gestures: if any live insert fired
			// during the drag, the insert already expressed the intent (column-
			// aware, beside-aware) and committing the pre-drag layout instead
			// would silently discard it (the card-zone "bandel" bug).
			if (swapWith && swapWith.id !== draggedId && !insertedRef.current) {
				onUpdateLayout(
					swapLayoutItems(
						baseRef.current ?? layoutRef.current,
						draggedId,
						swapWith.id,
					),
				);
			} else {
				const next = liveRef.current;
				if (next) {
					onUpdateLayout({
						nodes: next.nodes,
						slots: next.slots,
						layoutOrder: next.layoutOrder,
						cardTopCount: next.cardTopCount,
						copyStyles: next.copyStyles,
					});
				}
			}
		}
		startRef.current = null;
		draggingRef.current = null;
		liveRef.current = null;
		baseRef.current = null;
		frozenRef.current = null;
		bandRef.current = null;
		hoverColRef.current = null;
		appliedTargetRef.current = null;
		dragSigRef.current = "";
		swapRef.current = null;
		insertedRef.current = false;
		setLiveLayout(null);
		setDraggingId(null);
		setResizing(false);
		setHotZone(null);
		setHotCols([]);
		setHotPlaceTarget(null);
		setSwap(null);
	};

	return {
		rootRef,
		draggingId,
		liveLayout,
		hotZone,
		swap,
		drag: {
			enabled: Boolean(onUpdateLayout),
			draggingId,
			resizing,
			hotZone,
			hotCols,
			hotPlaceTarget,
			swapTarget: swap?.id ?? null,
			swapDir: swap?.dir ?? null,
			onItemPointerDown,
		} satisfies CanvasDrag,
		onRootPointerMove,
		endDrag,
	};
}
