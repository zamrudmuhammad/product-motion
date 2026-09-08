import {
	type PointerEvent as ReactPointerEvent,
	useEffect,
	useRef,
	useState,
} from "react";
import {
	itemsInZone,
	moveLayoutItem,
	swapLayoutItems,
	zoneIndexFromVisibleInsert,
} from "../layout/layout-items";
import type { CanvasZone, LayoutItemId, TemplateElementLayout } from "../types";
import { colFromX, dragKind, rangedFromStart } from "./geometry";
import { itemTrack, placementStyleId } from "./grid-pack";
import {
	cardIndexOf,
	dropIndex,
	type FrozenCards,
	placeHitAtPoint,
	zoneAtPoint,
} from "./hit-testing";
import { verticalSlotAt, withPlacement } from "./placement";
import { swapCandidateAt } from "./swap-detection";
import type { CanvasDrag, PlaceSide, PlaceTarget } from "./types";

export function visibleZoneItems(
	layout: TemplateElementLayout,
	zone: "header" | "product_card" | "footer",
) {
	return itemsInZone(layout, zone).filter(
		(item) => !item.hidden && !item.unplaced,
	);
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
 *
 * The actual hit-testing/geometry math, placement math, and swap-candidate
 * detection are pure functions in ./hit-testing, ./placement, and
 * ./swap-detection — this hook only owns the mutable drag session state
 * (refs/state) and wires DOM queries into those pure functions.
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
	const frozenRef = useRef<FrozenCards | null>(null);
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

	const layoutFromPointer = (
		draggedId: LayoutItemId,
		x: number,
		y: number,
	): TemplateElementLayout | null => {
		const base = layoutRef.current;
		const zone = zoneAtPoint(rootRef.current, x, y);
		const hit = placeHitAtPoint(rootRef.current, frozenRef.current, zone, x, y);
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
				rootRef.current,
				layoutRef.current,
				frozenRef.current,
				startRef.current,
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
					const cardIdx = cardIndexOf(rootRef.current, el, cardEls);
					items.set(`${cardIdx}:${id}`, el.getBoundingClientRect());
				}
				const cards: FrozenCards["cards"] = [];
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
		const zone = zoneAtPoint(rootRef.current, event.clientX, event.clientY);
		setHotZone(zone);
		const hit = placeHitAtPoint(
			rootRef.current,
			frozenRef.current,
			zone,
			event.clientX,
			event.clientY,
		);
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
		const candidate = swapCandidateAt(
			rootRef.current,
			baseRef.current,
			startRef.current,
			draggedId,
			event.clientX,
			event.clientY,
		);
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
			start.mode === "move"
				? verticalSlotAt(
						rootRef.current,
						frozenRef.current,
						draggingRef.current,
						event.clientX,
						event.clientY,
					)
				: "";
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
