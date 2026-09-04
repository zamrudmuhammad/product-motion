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
		const card = root.querySelector<HTMLElement>("[data-canvas-center]");
		const footer = card?.querySelector<HTMLElement>("[data-card-footer]");
		const photo = card?.querySelector<HTMLElement>("[data-canvas-photo]");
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

	const dropIndex = (zone: CanvasZone, y: number, draggedId: LayoutItemId) => {
		const root = rootRef.current;
		const layout = layoutRef.current;
		const all = itemsInZone(layout, zone).filter(
			(item) => item.id !== draggedId,
		);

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
			const scope = root?.querySelector("[data-canvas-center]");
			const seen = new Set<string>();
			let passedPhoto = false;
			for (const el of Array.from(
				scope?.querySelectorAll<HTMLElement>(
					"[data-canvas-item], [data-canvas-photo]",
				) ?? [],
			)) {
				if (el.hasAttribute("data-canvas-photo")) {
					const rect = el.getBoundingClientRect();
					if (y < rect.top + rect.height / 2) {
						return { index: remainingTop, cardTopCount: remainingTop + 1 };
					}
					passedPhoto = true;
					continue;
				}
				const id = el.dataset.canvasItem;
				if (!id || id === draggedId || seen.has(id)) continue;
				seen.add(id);
				const rect = el.getBoundingClientRect();
				if (y < rect.top + rect.height / 2) {
					const index = remaining.indexOf(id);
					const insertAt = index === -1 ? remaining.length : index;
					return {
						index: insertAt,
						cardTopCount: passedPhoto ? remainingTop : remainingTop + 1,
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
			const rect = el.getBoundingClientRect();
			if (y < rect.top + rect.height / 2) {
				const index = indexById.get(id);
				const insertAt = index === undefined ? all.length : index;
				return {
					index: insertAt,
					cardTopCount: cardTopCountAfterMove(
						layout,
						draggedId,
						zone,
						insertAt,
					),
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
		const hoverCol = colFromX(band, x, hoverColRef.current);
		hoverColRef.current = hoverCol;
		if (start) {
			if (start.target !== hit.target) start.target = hit.target;
		}
		const ranged = rangedFromStart(start, hoverCol);
		const placement = ranged.place;
		const colSpan = ranged.span;
		const styleId = placementStyleId(draggedId);
		const copyStyles = {
			...base.copyStyles,
			[styleId]: {
				...base.copyStyles?.[styleId],
				...(placement ? { placement } : {}),
				...(colSpan ? { colSpan } : {}),
			},
		};
		const targetChanged = hit.target !== appliedTargetRef.current;
		if (appliedTargetRef.current == null) {
			appliedTargetRef.current = hit.target;
			return { ...base, copyStyles };
		}
		if (zone && targetChanged) {
			appliedTargetRef.current = hit.target;
			const { index, cardTopCount } = dropIndex(zone, y, draggedId);
			const zoneIndex =
				zone === "product_card"
					? zoneIndexFromVisibleInsert(base, zone, draggedId, index)
					: index;
			return {
				...base,
				...moveLayoutItem(base, draggedId, zone, zoneIndex),
				cardTopCount,
				copyStyles,
			};
		}
		return { ...base, copyStyles };
	};

	const dragSig = (x: number, y: number) => {
		const hit = placeHitAtPoint(x, y);
		if (!hit) return "";
		const band = lockBand(hit);
		const hoverCol = colFromX(band, x, hoverColRef.current);
		const start = startRef.current;
		const ranged = rangedFromStart(start, hoverCol);
		return `${hit.target}:${start?.mode ?? ""}:${ranged.place}:${ranged.span}`;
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
			bandRef.current = null;
			hoverColRef.current = null;
			appliedTargetRef.current = null;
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
		const hoverCol = colFromX(band, event.clientX, hoverColRef.current);
		hoverColRef.current = hoverCol;
		const ranged = rangedFromStart(start, hoverCol);
		setHotCols(ranged.cols);
		setHotPlaceTarget(hit.target);
		const draggedId = draggingRef.current;
		if (!draggedId || !onUpdateLayout) return;
		const sig = dragSig(event.clientX, event.clientY);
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
		startRef.current = null;
		draggingRef.current = null;
		liveRef.current = null;
		bandRef.current = null;
		hoverColRef.current = null;
		appliedTargetRef.current = null;
		dragSigRef.current = "";
		setLiveLayout(null);
		setDraggingId(null);
		setResizing(false);
		setHotZone(null);
		setHotCols([]);
		setHotPlaceTarget(null);
	};

	return {
		rootRef,
		draggingId,
		liveLayout,
		hotZone,
		drag: {
			enabled: Boolean(onUpdateLayout),
			draggingId,
			resizing,
			hotZone,
			hotCols,
			hotPlaceTarget,
			onItemPointerDown,
		} satisfies CanvasDrag,
		onRootPointerMove,
		endDrag,
	};
}
