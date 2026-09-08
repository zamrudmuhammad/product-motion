import type { PointerEvent as ReactPointerEvent, RefObject } from "react";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import {
	animateLayoutFlip,
	resolveHighlightId,
	snapshotLayoutRows,
	zoneElementAtPoint,
} from "../../../layout-helpers";
import type {
	CanvasZone,
	CopyItemId,
	LayoutItemId,
	TemplateElementLayout,
} from "../../../templates-engine";
import {
	cardTopCountAfterMove,
	getItemZone,
	itemsInZone,
	moveLayoutItem,
	removeLayoutNode,
	toggleLayoutItemHidden,
	zoneIndexFromRowInsert,
} from "../../../templates-engine";

/**
 * Local layer-list state for the Properties Layers section. Deliberately
 * SELF-CONTAINED (see plan 2026-09-06-layers-to-properties.md): the timeline
 * keeps its own equivalent logic in useTimelinePanel — the only shared
 * channel is selection via onHighlightCopy. Reorder reuses the same pure
 * helpers and pointer-capture pattern, hit-testing the Properties list
 * container instead of the timeline frame.
 */
export function useLayersPanel({
	layoutConfig,
	onUpdateLayout,
	onHighlightCopy,
	listRef,
}: {
	layoutConfig: TemplateElementLayout;
	onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void;
	onHighlightCopy?: (id: CopyItemId | null) => void;
	listRef: RefObject<HTMLDivElement | null>;
}) {
	const [selectedId, setSelectedId] = useState<LayoutItemId | null>(null);
	const [openCopyId, setOpenCopyId] = useState<CopyItemId | null>(null);
	const [openExtraId, setOpenExtraId] = useState<
		"logo" | "product_info" | "clipart_badge" | null
	>(null);
	const [focusedCopyId, setFocusedCopyId] = useState<CopyItemId | null>(null);
	const [draggedId, setDraggedId] = useState<LayoutItemId | null>(null);

	const draggedIdRef = useRef<LayoutItemId | null>(null);
	const flipFirstRef = useRef<Map<string, { x: number; y: number }> | null>(
		null,
	);
	const layoutConfigRef = useRef(layoutConfig);
	if (!draggedId) layoutConfigRef.current = layoutConfig;

	// One-shot FLIP animation after a reorder pointer session ends.
	// biome-ignore lint/correctness/useExhaustiveDependencies: consumes flipFirstRef once per reorder commit; refs are stable and re-running on unrelated renders must not clear it.
	useLayoutEffect(() => {
		const first = flipFirstRef.current;
		if (!first) return;
		animateLayoutFlip(listRef.current, first, draggedIdRef.current);
		flipFirstRef.current = null;
	}, []);

	const selectItem = useCallback(
		(id: LayoutItemId) => {
			setOpenCopyId(null);
			setOpenExtraId(null);
			setFocusedCopyId(null);
			setSelectedId(id);
			onHighlightCopy?.(resolveHighlightId(null, null, null, id));
		},
		[onHighlightCopy],
	);

	const toggleCopy = useCallback(
		(id: CopyItemId) => {
			setOpenExtraId(null);
			setSelectedId(id);
			const next = openCopyId === id ? null : id;
			setOpenCopyId(next);
			onHighlightCopy?.(resolveHighlightId(next, null, null, id));
		},
		[openCopyId, onHighlightCopy],
	);

	const toggleExtra = useCallback(
		(id: "logo" | "product_info" | "clipart_badge") => {
			setOpenCopyId(null);
			setSelectedId(id);
			const next = openExtraId === id ? null : id;
			setOpenExtraId(next);
			onHighlightCopy?.(resolveHighlightId(null, null, next, id));
		},
		[openExtraId, onHighlightCopy],
	);

	const onFocusCopy: (
		value: CopyItemId | null | ((prev: CopyItemId | null) => CopyItemId | null),
	) => void = useCallback(
		(value) => {
			const next = typeof value === "function" ? value(focusedCopyId) : value;
			setFocusedCopyId(next);
			onHighlightCopy?.(
				resolveHighlightId(openCopyId, next, openExtraId, selectedId),
			);
		},
		[focusedCopyId, openCopyId, openExtraId, selectedId, onHighlightCopy],
	);

	const hideLayoutItem = (itemId: LayoutItemId) => {
		const layout = layoutConfigRef.current;
		const next = toggleLayoutItemHidden(layout, itemId);
		layoutConfigRef.current = { ...layout, ...next };
		onUpdateLayout(next);
	};

	const deleteItem = (itemId: LayoutItemId) => {
		const layout = layoutConfigRef.current;
		const next = removeLayoutNode(layout, itemId);
		layoutConfigRef.current = { ...layout, ...next };
		onUpdateLayout(next);
	};

	const moveLayoutItemToPoint = (clientX: number, clientY: number) => {
		const itemId = draggedIdRef.current;
		if (!itemId) return;
		const zoneEl = zoneElementAtPoint(listRef.current, clientX, clientY);
		if (!zoneEl) return;
		const targetZone = zoneEl.dataset.layoutZone as CanvasZone;
		const list = zoneEl.querySelector("[data-layout-list]");
		const listRect = list?.getBoundingClientRect();
		const rows = list
			? Array.from(
					list.querySelectorAll<HTMLElement>("[data-layout-row]"),
				).filter((row) => row.dataset.layoutRow !== itemId)
			: [];
		let nextIndex = rows.length;
		if (listRect && clientY < listRect.top) {
			nextIndex = 0;
		} else {
			for (let i = 0; i < rows.length; i++) {
				const rect = rows[i].getBoundingClientRect();
				if (clientY < rect.top + rect.height / 2) {
					nextIndex = i;
					break;
				}
			}
		}
		const layout = layoutConfigRef.current;
		const fromIndex = itemsInZone(layout, targetZone)
			.filter((entry) => !entry.unplaced)
			.findIndex((entry) => entry.id === itemId);
		if (getItemZone(layout, itemId) === targetZone && fromIndex === nextIndex)
			return;
		const zoneIndex = zoneIndexFromRowInsert(
			layout,
			targetZone,
			itemId,
			nextIndex,
		);
		const next = {
			...moveLayoutItem(layout, itemId, targetZone, zoneIndex),
			cardTopCount: cardTopCountAfterMove(
				layout,
				itemId,
				targetZone,
				zoneIndex,
			),
		};
		layoutConfigRef.current = { ...layout, ...next };
		flipFirstRef.current = snapshotLayoutRows(listRef.current);
		onUpdateLayout(next);
	};

	const handlePointerDown = (
		event: ReactPointerEvent<HTMLButtonElement>,
		itemId: LayoutItemId,
	) => {
		if (event.button !== 0) return;
		event.preventDefault();
		listRef.current?.setPointerCapture(event.pointerId);
		draggedIdRef.current = itemId;
		setDraggedId(itemId);
		selectItem(itemId);
	};

	const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
		if (!draggedIdRef.current) return;
		moveLayoutItemToPoint(event.clientX, event.clientY);
	};

	const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
		if (listRef.current?.hasPointerCapture(event.pointerId)) {
			listRef.current.releasePointerCapture(event.pointerId);
		}
		draggedIdRef.current = null;
		setDraggedId(null);
	};

	return {
		selectedId,
		openCopyId,
		openExtraId,
		draggedId,
		selectItem,
		toggleCopy,
		toggleExtra,
		onFocusCopy,
		hideLayoutItem,
		deleteItem,
		handlePointerDown,
		handlePointerMove,
		handlePointerUp,
	};
}
