import {
	type PointerEvent as ReactPointerEvent,
	useEffect,
	useRef,
	useState,
} from "react";
import {
	itemsInZone,
	moveLayoutItem,
	resolveNodes,
	swapLayoutItems,
	zoneIndexFromVisibleInsert,
} from "../layout/layout-items";
import { resolveCopyStyle } from "../styling/copy-style";
import type {
	CanvasZone,
	FreeRect,
	LayoutItemId,
	TemplateElementLayout,
} from "../types";
import {
	CELL_GAP_PCT,
	clampRectToCanvas,
	colCellLeftXPct,
	colFromX,
	dragKind,
	FREE_GRID_COLS,
	rangedFromStart,
	snapToCenterX,
	snapToGridX,
	snapWidthToGrid,
} from "./geometry";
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

/** Sentinel `id` for a content-scale drag targeting the Card Pack as a whole (`cardScale`) rather than a real `LayoutNode` — the Card isn't a `nodes` entry, see `TemplateElementLayout.cardRect`'s doc comment. */
export const CARD_SCALE_ID = "__card__";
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
	/**
	 * ═══════════════════════════════════════════════════════════════════
	 * FREE-POSITION MAIN CANVAS drag state — deliberately separate from the
	 * interior (zone/column) state above, which stays untouched: card-
	 * interior items (badge/product_info/cta, always `zone: "product_card"`)
	 * keep going through `onItemPointerDown`/`startRef`/`dropIndex` exactly
	 * as before. A free item (title/logo, or the Card addon as a whole)
	 * enters through `onFreeItemPointerDown`/`onCardPointerDown` instead —
	 * two distinct entry points, not a runtime zone/DOM check, so a drag's
	 * mode is fixed by which handler started it, never by where the pointer
	 * wanders (there is no more "drag from header into the card" migration —
	 * free items and card-interior items are permanently different kinds of
	 * object, matching the plan's "hilangkan zona di canvas utama" while
	 * leaving the interior untouched).
	 * ═══════════════════════════════════════════════════════════════════
	 */
	const freeStartRef = useRef<{
		kind: "node" | "card";
		id: LayoutItemId | null;
		pointerX: number;
		pointerY: number;
		/** Item's own box at drag start, in percent of the canvas surface. */
		startRect: FreeRect;
		/**
		 * Where inside the item's own box (in percent-of-canvas units, same
		 * space as `startRect`) the pointer grabbed it, relative to the box's
		 * OWN top-left — not its center. MOVE uses this to keep that exact
		 * grabbed point under the pointer for the whole drag; without it, the
		 * item's CENTER always jumped to the pointer instead (via
		 * `freeRectFromPointer`), which teleported the item the instant you
		 * started dragging from anywhere but dead-center.
		 */
		grabOffsetXPct: number;
		grabOffsetYPct: number;
		/**
		 * `edge` says which side the pointer grabbed; the OPPOSITE edge stays
		 * fixed while resizing, same convention as the card-interior engine's
		 * own resize (`geometry.ts`'s `dragKind`/`spanFromResize`), just
		 * applied to a free x/width instead of a 3-column span. WIDTH only —
		 * for both `kind: "node"` and `kind: "card"` — height is always left
		 * to the item's/card's own content to determine (a "bottom" height
		 * handle was tried for the Card and reverted: every template's card
		 * content computes its OWN height from its width via an internal
		 * aspect-ratio, so an independent height resize fought that instead
		 * of complementing it, and needed a fragile content-measuring/
		 * scaling hack to have any visual effect at all).
		 */
		mode: "move" | "resize";
		edge: "left" | "right";
	} | null>(null);
	const freeDraggingRef = useRef<"node" | "card" | null>(null);
	/** True for the whole duration of a free-position drag (move OR resize) — drives whether `GridSnapGuide` renders at all, regardless of whether the pointer currently happens to be close enough to a line to snap. */
	const [isFreeDragging, setIsFreeDragging] = useState(false);
	/** Which 4-col grid line is currently lit — `null` whenever the pointer isn't close enough to a line to snap (see `geometry.ts`'s `SNAP_THRESHOLD_PCT`), even mid-drag. Consumed by `GridSnapGuide` to highlight the active cell. */
	const [activeGridCol, setActiveGridCol] = useState<number | null>(null);
	/** True while the dragged free item/Card is currently snapped to the canvas's horizontal center (`geometry.ts`'s `snapToCenterX`) — drives a centerline guide, independent of the 4-col grid. */
	const [centerSnappedX, setCenterSnappedX] = useState(false);
	/**
	 * ═══════════════════════════════════════════════════════════════════
	 * CONTENT-SCALE drag state — a free item's own CONTENT (font/image)
	 * growing/shrinking in place, entirely separate from `rect` (the box's
	 * position/width, handled by `freeStartRef`/`onFreeRootPointerMove`
	 * above). Dragging RIGHT grows it, dragging LEFT shrinks it — purely
	 * horizontal, regardless of where on the icon the drag started or how
	 * far up/down the pointer wanders (an earlier version measured distance
	 * FROM THE ITEM'S CENTER instead, which read as "reversing direction"
	 * once the pointer crossed the center, and even earlier than that, a
	 * pure Euclidean distance had the same reversal in both directions —
	 * neither matches the simple "right = bigger, left = smaller" mental
	 * model this is supposed to have). It gets its own ref/handler rather
	 * than reusing `freeStartRef`'s move/resize modes.
	 *
	 * TEXT and IMAGE items are scaled through TWO DIFFERENT mechanisms,
	 * chosen at drag-start (`startFontSize` set only for text) — NOT a
	 * uniform `transform: scale()` for both:
	 * - Image (`startFontSize` undefined): `LayoutNode.contentScale`, a
	 *   `transform: scale()` multiplier — fine for an image, which has no
	 *   concept of reflow.
	 * - Text (`startFontSize` set): the item's REAL `copyStyles[id].fontSize`
	 *   is patched directly instead. A `transform: scale()` was tried first
	 *   for text too and was wrong: transform is a paint-time visual effect
	 *   that happens AFTER layout, so the browser had already committed to
	 *   line-wrap positions computed at the ORIGINAL font size — shrinking
	 *   the text visually afterward couldn't un-wrap a line that only
	 *   wrapped because the pre-shrink font didn't fit. Changing the real
	 *   `fontSize` instead makes the browser re-run layout at the new size,
	 *   so a line that now fits DOES rejoin — the behavior a "shrink this
	 *   text" gesture actually implies.
	 * ═══════════════════════════════════════════════════════════════════
	 */
	const contentScaleStartRef = useRef<{
		id: LayoutItemId;
		/** True when this drag scales the Card Pack as a whole (`TemplateElementLayout.cardScale`) instead of a free item's own `LayoutNode.contentScale`/fontSize — see `onCardScalePointerDown`. */
		isCard?: boolean;
		/** Pointer's own clientX at drag-start — growth is measured as horizontal distance traveled FROM HERE, not from the item's center. */
		startPointerX: number;
		/** A fixed px reference (half the item's own on-screen width at drag-start) a full drag-right doubles the scale against — independent of exactly where on the icon the drag started. */
		referencePx: number;
		startScale: number;
		startFontSize?: number;
	} | null>(null);
	const contentScaleDraggingRef = useRef(false);
	const [scalingId, setScalingId] = useState<LayoutItemId | null>(null);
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

	/** Reads `el`'s current on-screen box as a `FreeRect` relative to the canvas surface — the drag-start snapshot for both free-item and card-addon dragging. */
	const freeRectOf = (el: HTMLElement): FreeRect | null => {
		const canvasRect = rootRef.current?.getBoundingClientRect();
		if (!canvasRect || canvasRect.width <= 0 || canvasRect.height <= 0)
			return null;
		const itemRect = el.getBoundingClientRect();
		return {
			xPct: ((itemRect.left - canvasRect.left) / canvasRect.width) * 100,
			yPct: ((itemRect.top - canvasRect.top) / canvasRect.height) * 100,
			widthPct: (itemRect.width / canvasRect.width) * 100,
			heightPct: (itemRect.height / canvasRect.height) * 100,
		};
	};

	/** Pointer-down entry for a FREE main-canvas item (title, logo, a custom node not inside the Card) — see the state doc comment above for why this is a separate entry point from `onItemPointerDown`. */
	const onFreeItemPointerDown = (
		event: ReactPointerEvent,
		id: LayoutItemId,
	) => {
		if (!onUpdateLayout || event.button !== 0) return;
		if (
			(event.target as HTMLElement).closest("button, input, textarea, select")
		)
			return;
		onSelect?.(id);
		event.preventDefault();
		const el = event.currentTarget as HTMLElement;
		const startRect = freeRectOf(el);
		if (!startRect) return;
		const kind = dragKind(el, event.clientX, event.target);
		const canvasRect = rootRef.current?.getBoundingClientRect();
		const grabOffsetXPct = canvasRect
			? ((event.clientX - canvasRect.left) / canvasRect.width) * 100 -
				startRect.xPct
			: 0;
		const grabOffsetYPct = canvasRect
			? ((event.clientY - canvasRect.top) / canvasRect.height) * 100 -
				startRect.yPct
			: 0;
		freeStartRef.current = {
			kind: "node",
			id,
			pointerX: event.clientX,
			pointerY: event.clientY,
			startRect,
			grabOffsetXPct,
			grabOffsetYPct,
			mode: kind === "move" ? "move" : "resize",
			edge: kind === "left" ? "left" : "right",
		};
		rootRef.current?.setPointerCapture(event.pointerId);
	};

	/**
	 * Pointer-down entry for a free item's CONTENT-SCALE handle — grows or
	 * shrinks the item's font/image in place (`LayoutNode.contentScale`),
	 * completely separate from `onFreeItemPointerDown`'s box move/resize.
	 * Takes the item's own rendered element explicitly (`itemEl`, matching
	 * `onCardPointerDown`'s "always measure the real element, never
	 * `event.currentTarget`" convention) to compute its CURRENT on-screen
	 * center — the anchor the drag scales around.
	 */
	const onContentScalePointerDown = (
		event: ReactPointerEvent,
		id: LayoutItemId,
		itemEl: HTMLElement | null,
	) => {
		if (!onUpdateLayout || event.button !== 0 || !itemEl) return;
		event.preventDefault();
		event.stopPropagation();
		const box = itemEl.getBoundingClientRect();
		const base = layoutRef.current;
		const node = resolveNodes(base).find((n) => n.id === id);
		// TEXT (title, or a custom node of kind "text") scales via real
		// fontSize (reflow-aware); anything else (logo, a custom image) via
		// `contentScale` (`transform: scale()`) — see this ref's doc comment.
		const isText = id === "title" || node?.kind === "text";
		contentScaleStartRef.current = {
			id,
			startPointerX: event.clientX,
			referencePx: Math.max(20, box.width / 2),
			startScale: node?.contentScale ?? 1,
			startFontSize: isText ? resolveCopyStyle(id, base).fontSize : undefined,
		};
		rootRef.current?.setPointerCapture(event.pointerId);
	};

	/**
	 * Pointer-down entry for the Card Pack's own resize icon — grows/shrinks
	 * the WHOLE card (photo, text, price, button) in place via `cardScale`,
	 * reusing the exact same distance-ratio drag math as a free item's
	 * content-scale (`onContentScalePointerDown`) instead of adjusting
	 * `cardRect.widthPct` (a box-resize was tried first and read as resizing
	 * a selection box, not the card itself — this is a deliberately different
	 * gesture). Takes the card's own element explicitly, same "always measure
	 * the real element" convention as `onCardPointerDown`.
	 */
	const onCardScalePointerDown = (
		event: ReactPointerEvent,
		cardEl: HTMLElement | null,
	) => {
		if (!onUpdateLayout || event.button !== 0 || !cardEl) return;
		event.preventDefault();
		event.stopPropagation();
		const box = cardEl.getBoundingClientRect();
		const base = layoutRef.current;
		contentScaleStartRef.current = {
			id: CARD_SCALE_ID,
			isCard: true,
			startPointerX: event.clientX,
			referencePx: Math.max(20, box.width / 2),
			startScale: base.cardScale ?? 1,
		};
		rootRef.current?.setPointerCapture(event.pointerId);
	};

	/** Sane bounds so a content-scale drag can't shrink an item to invisible or blow it up absurdly. */
	const MIN_CONTENT_SCALE = 0.3;
	const MAX_CONTENT_SCALE = 3;
	/** Sane bounds for the real-fontSize text-scale path (px) — same intent as `MIN_CONTENT_SCALE`/`MAX_CONTENT_SCALE`, different unit. */
	const MIN_FONT_SIZE_PX = 8;
	const MAX_FONT_SIZE_PX = 200;

	const onContentScaleRootPointerMove = (event: ReactPointerEvent) => {
		const start = contentScaleStartRef.current;
		if (!start) return;
		if (!contentScaleDraggingRef.current) {
			contentScaleDraggingRef.current = true;
			setScalingId(start.id);
			liveRef.current = layoutRef.current;
		}
		// Pure horizontal delta from the drag's own start point — right always
		// grows, left always shrinks, regardless of Y movement or where on the
		// icon the drag began (see `startPointerX`/`referencePx`'s doc comment
		// for why earlier distance-from-center approaches felt like they
		// "reversed" instead).
		const deltaX = event.clientX - start.startPointerX;
		const factor = Math.max(0.02, 1 + deltaX / start.referencePx);
		const base = layoutRef.current;
		const next: TemplateElementLayout =
			start.startFontSize != null
				? {
						...base,
						copyStyles: {
							...base.copyStyles,
							[start.id]: {
								...base.copyStyles?.[start.id],
								fontSize: Math.round(
									Math.min(
										MAX_FONT_SIZE_PX,
										Math.max(MIN_FONT_SIZE_PX, start.startFontSize * factor),
									),
								),
							},
						},
					}
				: start.isCard
					? {
							...base,
							cardScale: Math.min(
								MAX_CONTENT_SCALE,
								Math.max(MIN_CONTENT_SCALE, start.startScale * factor),
							),
						}
					: {
							...base,
							nodes: resolveNodes(base).map((node) =>
								node.id === start.id
									? {
											...node,
											contentScale: Math.min(
												MAX_CONTENT_SCALE,
												Math.max(MIN_CONTENT_SCALE, start.startScale * factor),
											),
										}
									: node,
							),
						};
		liveRef.current = next;
		layoutRef.current = next;
		setLiveLayout(next);
	};

	const endContentScaleDrag = () => {
		if (onUpdateLayout) {
			const next = liveRef.current;
			const start = contentScaleStartRef.current;
			if (next) {
				onUpdateLayout(
					start?.startFontSize != null
						? { copyStyles: next.copyStyles }
						: start?.isCard
							? { cardScale: next.cardScale }
							: { nodes: next.nodes },
				);
			}
		}
		contentScaleStartRef.current = null;
		contentScaleDraggingRef.current = false;
		liveRef.current = null;
		setScalingId(null);
		setLiveLayout(null);
	};

	/**
	 * Pointer-down entry for the Card Pack as a whole — dragging from
	 * anywhere on the card's own body (except an interior `data-canvas-item`
	 * or a control, filtered by the caller before this is invoked)
	 * repositions the WHOLE card as one free-position object; its interior
	 * (badge/product_info/cta) is untouched by this and keeps using
	 * `onItemPointerDown`. Takes the CARD's own wrapper element explicitly
	 * (not `event.currentTarget`) so the measured start size is always the
	 * card's real box regardless of which descendant the pointer landed on —
	 * a previous design routed this through a dedicated small move-handle
	 * button, and measuring THAT tiny element instead of the card's own was a
	 * real bug (the committed `cardRect.widthPct` ended up handle-sized,
	 * squishing the card to a sliver on the very first drag); the handle is
	 * gone now, but the explicit-element param stays for the same safety.
	 */
	const onCardPointerDown = (
		event: ReactPointerEvent,
		cardEl: HTMLElement | null,
	) => {
		if (!onUpdateLayout || event.button !== 0 || !cardEl) return;
		event.preventDefault();
		const startRect = freeRectOf(cardEl);
		if (!startRect) return;
		const canvasRect = rootRef.current?.getBoundingClientRect();
		const grabOffsetXPct = canvasRect
			? ((event.clientX - canvasRect.left) / canvasRect.width) * 100 -
				startRect.xPct
			: 0;
		const grabOffsetYPct = canvasRect
			? ((event.clientY - canvasRect.top) / canvasRect.height) * 100 -
				startRect.yPct
			: 0;
		freeStartRef.current = {
			kind: "card",
			id: null,
			pointerX: event.clientX,
			pointerY: event.clientY,
			startRect,
			grabOffsetXPct,
			grabOffsetYPct,
			mode: "move",
			edge: "right",
		};
		rootRef.current?.setPointerCapture(event.pointerId);
	};

	const onFreeRootPointerMove = (event: ReactPointerEvent) => {
		const start = freeStartRef.current;
		if (!start) return;
		if (!freeDraggingRef.current) {
			if (
				Math.hypot(
					event.clientX - start.pointerX,
					event.clientY - start.pointerY,
				) < 6
			)
				return;
			freeDraggingRef.current = start.kind;
			setIsFreeDragging(true);
			if (start.kind === "node" && start.id) setDraggingId(start.id);
			liveRef.current = layoutRef.current;
		}
		const canvasRect = rootRef.current?.getBoundingClientRect();
		if (!canvasRect) return;
		// Resize (width only, both free items AND the Card — see
		// `freeStartRef`'s `edge` doc comment for why the Card never resizes
		// height directly): drag one edge, the OPPOSITE edge stays put. The
		// moved edge only snaps to a grid boundary when dragged close to one
		// (`snapToGridX`'s threshold rule) — otherwise it follows the pointer
		// at an arbitrary width, so the grid stays a helper instead of forcing
		// every resize onto a whole-column width.
		if (start.mode === "resize") {
			const pointerXPct =
				((event.clientX - canvasRect.left) / canvasRect.width) * 100;
			const snappedEdge = snapToGridX(pointerXPct);
			// Inset half the cell gap AWAY from the line the edge snapped to, so
			// a resized item's edge lands on the same gapped cell boundary
			// `GridSnapGuide` draws instead of the raw grid line.
			const edgeXPct =
				snappedEdge.colIndex === null
					? pointerXPct
					: start.edge === "right"
						? snappedEdge.xPct - CELL_GAP_PCT / 2
						: snappedEdge.xPct + CELL_GAP_PCT / 2;
			/** Sane minimum width floor so a resize can't collapse an item to nothing — unrelated to the grid's column width. */
			const minWidthPct = 4;
			let nextRect: FreeRect;
			if (start.edge === "right") {
				nextRect = clampRectToCanvas({
					xPct: start.startRect.xPct,
					yPct: start.startRect.yPct,
					widthPct: Math.max(minWidthPct, edgeXPct - start.startRect.xPct),
					heightPct: start.startRect.heightPct,
				});
			} else {
				const rightEdge = start.startRect.xPct + start.startRect.widthPct;
				const nextXPct = Math.min(edgeXPct, rightEdge - minWidthPct);
				nextRect = clampRectToCanvas({
					xPct: nextXPct,
					yPct: start.startRect.yPct,
					widthPct: rightEdge - nextXPct,
					heightPct: start.startRect.heightPct,
				});
			}
			// `GridSnapGuide` highlights a CELL by its LEFT edge's line index, but
			// a right-edge resize snaps the item's edge to a line that is that
			// line's PREVIOUS cell's RIGHT edge — highlighting `colIndex` itself
			// pointed one cell too far right of where the edge actually landed.
			const activeCol =
				snappedEdge.colIndex === null
					? null
					: start.edge === "right"
						? snappedEdge.colIndex - 1
						: snappedEdge.colIndex;
			setActiveGridCol(activeCol !== null && activeCol < 0 ? null : activeCol);
			const base = layoutRef.current;
			const next: TemplateElementLayout =
				start.kind === "card"
					? { ...base, cardRect: nextRect }
					: {
							...base,
							nodes: resolveNodes(base).map((node) =>
								node.id === start.id ? { ...node, rect: nextRect } : node,
							),
						};
			liveRef.current = next;
			layoutRef.current = next;
			setLiveLayout(next);
			return;
		}
		// Keep the exact point the pointer grabbed (`grabOffsetXPct/YPct`)
		// under the pointer for the whole drag, instead of always centering
		// the item on the pointer — see `freeStartRef`'s doc comment for why
		// centering made the item jump the instant a drag started off-center.
		const pointerXPct =
			((event.clientX - canvasRect.left) / canvasRect.width) * 100;
		const pointerYPct =
			((event.clientY - canvasRect.top) / canvasRect.height) * 100;
		const raw = clampRectToCanvas({
			xPct: pointerXPct - start.grabOffsetXPct,
			yPct: pointerYPct - start.grabOffsetYPct,
			widthPct: start.startRect.widthPct,
			heightPct: start.startRect.heightPct,
		});
		// Free ITEMS (title/logo/custom nodes) snap their WIDTH to fill a whole
		// number of grid columns too — but only when already close to one (see
		// `snapWidthToGrid`'s threshold rule), so a freely-resized width isn't
		// forced back onto a column multiple just because the item moved. The
		// Card addon deliberately does NOT get this: its size comes from its
		// own aspect-ratio/preset, not from the 4-col grid, so only its
		// position snaps (`snapToGridX` alone, same as before).
		const widthSnap =
			start.kind === "node" ? snapWidthToGrid(start.startRect.widthPct) : null;
		const effectiveWidthPct =
			widthSnap?.spanCount != null ? widthSnap.widthPct : raw.widthPct;
		// Horizontal-CENTER snap wins over the grid-column snap when both are
		// in range — centering an item is a distinct, independent guide (the
		// canvas's true middle isn't necessarily a grid line: with
		// `FREE_GRID_COLS` even, it falls between two columns).
		const centerSnap = snapToCenterX(raw.xPct, effectiveWidthPct);
		let finalXPct: number;
		let colIndex: number | null;
		if (centerSnap.snapped) {
			finalXPct = centerSnap.xPct;
			colIndex = null;
		} else {
			const snapped = snapToGridX(raw.xPct);
			// Clamp the snapped column so a wide (multi-column) item's snapped
			// width never hangs off the canvas's right edge — only meaningful
			// when both the column AND the width actually snapped this move.
			colIndex =
				snapped.colIndex !== null && widthSnap?.spanCount != null
					? Math.min(snapped.colIndex, FREE_GRID_COLS - widthSnap.spanCount)
					: snapped.colIndex;
			finalXPct = colIndex !== null ? colCellLeftXPct(colIndex) : raw.xPct;
		}
		setActiveGridCol(colIndex);
		setCenterSnappedX(centerSnap.snapped);
		const nextRect = clampRectToCanvas({
			...raw,
			xPct: finalXPct,
			widthPct: effectiveWidthPct,
		});
		const base = layoutRef.current;
		const next: TemplateElementLayout =
			start.kind === "card"
				? { ...base, cardRect: nextRect }
				: {
						...base,
						nodes: resolveNodes(base).map((node) =>
							node.id === start.id ? { ...node, rect: nextRect } : node,
						),
					};
		liveRef.current = next;
		layoutRef.current = next;
		setLiveLayout(next);
	};

	const endFreeDrag = () => {
		if (onUpdateLayout) {
			const next = liveRef.current;
			if (next) {
				onUpdateLayout(
					freeDraggingRef.current === "card"
						? { cardRect: next.cardRect }
						: { nodes: next.nodes },
				);
			}
		}
		freeStartRef.current = null;
		freeDraggingRef.current = null;
		liveRef.current = null;
		setActiveGridCol(null);
		setCenterSnappedX(false);
		setIsFreeDragging(false);
		setLiveLayout(null);
		setDraggingId(null);
	};

	const onRootPointerMove = (event: ReactPointerEvent) => {
		if (contentScaleStartRef.current) {
			onContentScaleRootPointerMove(event);
			return;
		}
		if (freeStartRef.current) {
			onFreeRootPointerMove(event);
			return;
		}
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
		if (rootRef.current?.hasPointerCapture(event.pointerId)) {
			rootRef.current.releasePointerCapture(event.pointerId);
		}
		if (contentScaleStartRef.current) {
			endContentScaleDrag();
			return;
		}
		if (freeStartRef.current) {
			endFreeDrag();
			return;
		}
		const draggedId = draggingRef.current;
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
		/** True for the whole duration of a free-position drag — tells `GridSnapGuide` whether to render at all. */
		isFreeDragging,
		/** Which 4-col grid line is lit during a free-position drag — `null` whenever the pointer isn't close enough to a line to snap right now. Consumed by `GridSnapGuide`. */
		activeGridCol,
		/** True while the dragged item/Card is currently snapped to the canvas's horizontal center. Consumed by the centerline guide in `TemplateCardChrome`. */
		centerSnappedX,
		/** Which free item's CONTENT (font/image) is currently being scaled in place — `null` otherwise. Separate from `draggingId` (box move/resize). */
		scalingId,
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
		/** Pointer-down entry for a free main-canvas item (title, logo, a free custom node) — see this hook's free-position state doc comment. */
		onFreeItemPointerDown,
		/** Pointer-down entry for a free item's content-scale handle (grows/shrinks its font/image in place). */
		onContentScalePointerDown,
		/** Pointer-down entry for dragging the Card Pack as a whole. */
		onCardPointerDown,
		/** Pointer-down entry for the Card's own resize icon (scales the whole card's content in place via `cardScale`). */
		onCardScalePointerDown,
		onRootPointerMove,
		endDrag,
	};
}
