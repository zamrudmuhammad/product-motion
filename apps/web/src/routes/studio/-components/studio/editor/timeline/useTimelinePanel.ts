import type { PointerEvent as ReactPointerEvent } from "react";
import {
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import {
	animateLayoutFlip,
	LAYOUT_ZONES,
	snapshotLayoutRows,
	zoneElementAtPoint,
} from "../layout-helpers";
import type {
	CanvasZone,
	CopyItemId,
	LayoutItemId,
	ProductItemData,
	TemplateElementLayout,
} from "../templates-engine";
import {
	addLayoutNode,
	cardTopCountAfterMove,
	clearXfadeSec,
	defaultFreeRectFor,
	defaultLayoutPlacement,
	defaultStyleConfig,
	defaultTextContent,
	getItemZone,
	itemsInZone,
	moveHoldBoundary,
	moveLayoutItem,
	removeLayoutNode,
	resolveNodes,
	setXfadeSec,
	timelineTrack,
	toggleLayoutItemHidden,
	zoneIndexFromRowInsert,
} from "../templates-engine";
import { TEMPLATE_REGISTRY } from "../templates-engine/registry";
import {
	clampTimelineHeight,
	getTimelineDefaultHeight,
	readTimelineCollapsed,
	readTimelineHeight,
	resolveHighlightId,
	writeTimelineCollapsed,
	writeTimelineHeight,
} from "./timeline-constants";

export interface UseTimelinePanelProps {
	currentTimeSec: number;
	durationSec: number;
	layoutConfig: TemplateElementLayout;
	activeTemplateId?: string;
	onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void;
	products: ProductItemData[];
	onReplaceProducts: (products: ProductItemData[]) => void;
	onSeek: (timeSec: number) => void;
	onHoldDragStart?: () => void;
	onHighlightCopy?: (id: CopyItemId | null) => void;
}

export function useTimelinePanel({
	currentTimeSec,
	durationSec,
	layoutConfig,
	activeTemplateId,
	onUpdateLayout,
	products,
	onReplaceProducts,
	onSeek,
	onHoldDragStart,
	onHighlightCopy,
}: UseTimelinePanelProps) {
	const progressPercent = Math.min(
		100,
		Math.max(0, (currentTimeSec / durationSec) * 100),
	);

	const [addOpen, setAddOpen] = useState(false);
	const [selectedId, setSelectedId] = useState<LayoutItemId | null>(null);
	const [draggedLayoutItem, setDraggedLayoutItem] =
		useState<LayoutItemId | null>(null);
	const [openCopyId, setOpenCopyId] = useState<CopyItemId | null>(null);
	const [focusedCopyId, setFocusedCopyId] = useState<CopyItemId | null>(null);
	const [openExtraId, setOpenExtraId] = useState<
		"logo" | "product_info" | "clipart_badge" | null
	>(null);
	const [productClipOnly, setProductClipOnly] = useState(true);
	// SSR-safe default only; localStorage is synced in on client after mount below
	// (reading it here would make the client's first render diverge from the
	// server-rendered HTML and trigger a hydration mismatch).
	const [panelHeight, setPanelHeight] = useState(() =>
		getTimelineDefaultHeight(layoutConfig, productClipOnly),
	);
	const [productClipRect, setProductClipRect] = useState<{
		top: number;
		height: number;
	} | null>(null);
	const heightKey =
		LAYOUT_ZONES.map(
			(zone) =>
				itemsInZone(layoutConfig, zone.id).filter((item) => !item.unplaced)
					.length,
		).join("-") + (productClipOnly ? "p" : "i");
	// biome-ignore lint/correctness/useExhaustiveDependencies: heightKey drives re-measurement when zone content changes
	useLayoutEffect(() => {
		if (!footerRef.current) return;
		if (productClipOnly) {
			// No zone rows are mounted in this mode — the floating clip
			// strip (h-14 = 56px, two rows: image/name + hold/xfade seconds)
			// is the only track, so fit the panel to it instead of
			// inheriting the normal-mode height (dead space). Panel floor is
			// TIMELINE_H_MIN (140): toolbar 32 + ruler 28 + scroll 80,
			// biased to the top (6px) so the strip sits close under the
			// ruler instead of visually floating.
			setProductClipRect({ top: 6, height: 64 });
			setPanelHeight(clampTimelineHeight(32 + 28 + 64));
			return;
		}
		const footerZone = footerRef.current.querySelector(
			'[data-layout-zone="footer"]',
		) as HTMLElement | null;
		if (footerZone) {
			const footerRect = footerRef.current.getBoundingClientRect();
			const zoneRect = footerZone.getBoundingClientRect();
			const footerBottom = zoneRect.bottom - footerRect.top + 8;
			const next = clampTimelineHeight(footerBottom);
			setPanelHeight((prev) => (next > prev + 4 ? next : prev));
		}

		if (frameRef.current) {
			const footerZone = frameRef.current.querySelector(
				'[data-layout-zone="footer"]',
			) as HTMLElement | null;
			if (footerZone) {
				const frameRect = frameRef.current.getBoundingClientRect();
				const footerZoneRect = footerZone.getBoundingClientRect();
				setProductClipRect({
					top: 0,
					height: footerZoneRect.bottom - frameRect.top,
				});
			}
		}
	}, [heightKey]);
	// SSR-safe default; synced from localStorage on client after mount below.
	const [isCollapsed, setIsCollapsed] = useState(false);
	const [xfadeMenuIndex, setXfadeMenuIndex] = useState<number | null>(null);

	const addMenuRef = useRef<HTMLDivElement>(null);
	const frameRef = useRef<HTMLDivElement>(null);
	const clipRangeRef = useRef<HTMLDivElement>(null);
	const resizeDragRef = useRef<{ bottom: number } | null>(null);
	const holdDragRef = useRef<{
		boundary: number;
		mode: "start" | "end";
	} | null>(null);
	const footerRef = useRef<HTMLElement>(null);
	const scrubbingRef = useRef(false);
	const durationSecRef = useRef(durationSec);
	const panelHeightRef = useRef(panelHeight);
	const draggedLayoutItemRef = useRef<LayoutItemId | null>(null);
	const productsRef = useRef(products);
	const onReplaceProductsRef = useRef(onReplaceProducts);
	const layoutConfigRef = useRef(layoutConfig);

	useEffect(() => {
		panelHeightRef.current = panelHeight;
	}, [panelHeight]);

	useEffect(() => {
		durationSecRef.current = durationSec;
	}, [durationSec]);

	useEffect(() => {
		productsRef.current = products;
	}, [products]);

	useEffect(() => {
		onReplaceProductsRef.current = onReplaceProducts;
	}, [onReplaceProducts]);

	useEffect(() => {
		if (!draggedLayoutItem) layoutConfigRef.current = layoutConfig;
	}, [draggedLayoutItem, layoutConfig]);

	const flipFirstRef = useRef<Map<string, { x: number; y: number }> | null>(
		null,
	);

	const focusedCopyIdRef = useRef<CopyItemId | null>(focusedCopyId);
	useEffect(() => {
		focusedCopyIdRef.current = focusedCopyId;
	}, [focusedCopyId]);

	const onHighlightCopyRef = useRef(onHighlightCopy);
	useEffect(() => {
		onHighlightCopyRef.current = onHighlightCopy;
	}, [onHighlightCopy]);
	useEffect(() => () => onHighlightCopyRef.current?.(null), []);

	useEffect(() => {
		if (!addOpen) return;
		const onPointer = (event: PointerEvent) => {
			if (addMenuRef.current?.contains(event.target as Node)) return;
			setAddOpen(false);
		};
		const onKey = (event: KeyboardEvent) => {
			if (event.key === "Escape") setAddOpen(false);
		};
		document.addEventListener("pointerdown", onPointer);
		document.addEventListener("keydown", onKey);
		return () => {
			document.removeEventListener("pointerdown", onPointer);
			document.removeEventListener("keydown", onKey);
		};
	}, [addOpen]);

	useEffect(() => {
		writeTimelineCollapsed(isCollapsed);
	}, [isCollapsed]);

	useEffect(() => {
		setIsCollapsed(readTimelineCollapsed());
		setPanelHeight((prev) => readTimelineHeight(prev));
	}, []);

	useEffect(() => {
		const onMove = (event: PointerEvent) => {
			const drag = resizeDragRef.current;
			if (!drag) return;
			event.preventDefault();
			setPanelHeight(clampTimelineHeight(drag.bottom - event.clientY));
		};
		const onUp = () => {
			if (!resizeDragRef.current) return;
			resizeDragRef.current = null;
			writeTimelineHeight(panelHeightRef.current);
		};
		window.addEventListener("pointermove", onMove);
		window.addEventListener("pointerup", onUp);
		window.addEventListener("pointercancel", onUp);
		return () => {
			window.removeEventListener("pointermove", onMove);
			window.removeEventListener("pointerup", onUp);
			window.removeEventListener("pointercancel", onUp);
		};
	}, []);

	useEffect(() => {
		const timeFromClientX = (clientX: number) => {
			const el = clipRangeRef.current;
			if (!el) return null;
			const rect = el.getBoundingClientRect();
			if (rect.width <= 0) return null;
			const percent = Math.max(
				0,
				Math.min(1, (clientX - rect.left) / rect.width),
			);
			return percent * durationSecRef.current;
		};
		const onMove = (event: PointerEvent) => {
			const drag = holdDragRef.current;
			if (drag == null) return;
			event.preventDefault();
			const time = timeFromClientX(event.clientX);
			if (time == null) return;
			const n = productsRef.current.length;
			const track = timelineTrack(productsRef.current, durationSecRef.current, {
				defaultXfadeSecs: layoutConfigRef.current?.cardTransition?.xfadeSecs,
			});
			const xSpan =
				drag.mode === "start" && drag.boundary > 0
					? track.xfadeRanges[drag.boundary - 1].spanSec
					: 0;
			const targetBoundary =
				drag.mode === "start" ? drag.boundary - 1 : drag.boundary;
			if (targetBoundary < 0 || targetBoundary >= n - 1) return;
			onReplaceProductsRef.current(
				moveHoldBoundary(
					productsRef.current,
					durationSecRef.current,
					targetBoundary,
					time - xSpan,
					{
						defaultXfadeSecs:
							layoutConfigRef.current?.cardTransition?.xfadeSecs,
					},
				),
			);
		};
		const onUp = () => {
			holdDragRef.current = null;
		};
		window.addEventListener("pointermove", onMove, { passive: false });
		window.addEventListener("pointerup", onUp);
		window.addEventListener("pointercancel", onUp);
		return () => {
			window.removeEventListener("pointermove", onMove, {
				passive: false,
			} as EventListenerOptions);
			window.removeEventListener("pointerup", onUp);
			window.removeEventListener("pointercancel", onUp);
		};
	}, []);

	useEffect(() => {
		const seekFromClientX = (clientX: number) => {
			const el = clipRangeRef.current;
			if (!el) return;
			const rect = el.getBoundingClientRect();
			if (rect.width <= 0) return;
			const percent = Math.max(
				0,
				Math.min(1, (clientX - rect.left) / rect.width),
			);
			onSeek(percent * durationSecRef.current);
		};
		const onMove = (event: PointerEvent) => {
			if (!scrubbingRef.current) return;
			seekFromClientX(event.clientX);
		};
		const onUp = () => {
			scrubbingRef.current = false;
		};
		window.addEventListener("pointermove", onMove);
		window.addEventListener("pointerup", onUp);
		window.addEventListener("pointercancel", onUp);
		return () => {
			window.removeEventListener("pointermove", onMove);
			window.removeEventListener("pointerup", onUp);
			window.removeEventListener("pointercancel", onUp);
		};
	}, [onSeek]);

	useLayoutEffect(() => {
		const first = flipFirstRef.current;
		if (!first) return;
		animateLayoutFlip(frameRef.current, first, draggedLayoutItemRef.current);
		flipFirstRef.current = null;
	}, []);

	const handleFocusCopy: (
		value: CopyItemId | null | ((prev: CopyItemId | null) => CopyItemId | null),
	) => void = useCallback(
		(value) => {
			const next =
				typeof value === "function" ? value(focusedCopyIdRef.current) : value;
			setFocusedCopyId(next);
			onHighlightCopy?.(
				resolveHighlightId(openCopyId, next, openExtraId, selectedId),
			);
		},
		[openCopyId, openExtraId, selectedId, onHighlightCopy],
	);

	const selectTimelineItem = useCallback(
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

	const hideLayoutItem = (itemId: LayoutItemId) => {
		const layout = layoutConfigRef.current;
		const next = toggleLayoutItemHidden(layout, itemId);
		layoutConfigRef.current = { ...layout, ...next };
		onUpdateLayout(next);
	};

	const addItem = (kind: "text" | "image") => {
		const layout = layoutConfigRef.current;
		const next = addLayoutNode(layout, kind, "product_card");
		layoutConfigRef.current = { ...layout, ...next };
		flipFirstRef.current = snapshotLayoutRows(frameRef.current);
		onUpdateLayout(next);
		setAddOpen(false);
	};

	const deleteItem = (itemId: LayoutItemId) => {
		const layout = layoutConfigRef.current;
		const next = removeLayoutNode(layout, itemId);
		layoutConfigRef.current = { ...layout, ...next };
		flipFirstRef.current = snapshotLayoutRows(frameRef.current);
		onUpdateLayout(next);
	};

	const moveLayoutItemToPoint = (clientX: number, clientY: number) => {
		const itemId = draggedLayoutItemRef.current;
		if (!itemId) return;
		const zoneEl = zoneElementAtPoint(frameRef.current, clientX, clientY);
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
		flipFirstRef.current = snapshotLayoutRows(frameRef.current);
		onUpdateLayout(next);
	};

	const handleLayoutPointerDown = (
		event: ReactPointerEvent<HTMLButtonElement>,
		itemId: LayoutItemId,
	) => {
		if (event.button !== 0) return;
		event.preventDefault();
		frameRef.current?.setPointerCapture(event.pointerId);
		draggedLayoutItemRef.current = itemId;
		setDraggedLayoutItem(itemId);
		selectTimelineItem(itemId);
	};

	const handleLayoutPointerMove = (
		event: ReactPointerEvent<HTMLDivElement>,
	) => {
		if (!draggedLayoutItemRef.current) return;
		moveLayoutItemToPoint(event.clientX, event.clientY);
	};

	const handleLayoutPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
		if (frameRef.current?.hasPointerCapture(event.pointerId)) {
			frameRef.current.releasePointerCapture(event.pointerId);
		}
		draggedLayoutItemRef.current = null;
		setDraggedLayoutItem(null);
	};

	const seekFromClientX = (clientX: number) => {
		const el = clipRangeRef.current;
		if (!el) return;
		const rect = el.getBoundingClientRect();
		if (rect.width <= 0) return;
		const percent = Math.max(
			0,
			Math.min(1, (clientX - rect.left) / rect.width),
		);
		onSeek(percent * durationSec);
	};

	const handleScrubPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
		if (event.button !== 0) return;
		if (holdDragRef.current != null) return;
		event.preventDefault();
		event.stopPropagation();
		scrubbingRef.current = true;
		seekFromClientX(event.clientX);
		try {
			event.currentTarget.setPointerCapture(event.pointerId);
		} catch {
			/* ignore */
		}
	};

	const handleHoldPointerDown = (
		event: ReactPointerEvent<HTMLButtonElement>,
		boundaryIndex: number,
		mode: "start" | "end",
	) => {
		if (event.button !== 0) return;
		event.preventDefault();
		event.stopPropagation();
		onHoldDragStart?.();
		holdDragRef.current = { boundary: boundaryIndex, mode };
		try {
			event.currentTarget.setPointerCapture(event.pointerId);
		} catch {
			/* ignore */
		}
	};

	// Resize handler hanya mengubah panelHeight (tinggi footer TimelinePanel).
	// Tidak langsung menyentuh div content atau TimelineControls.
	const handleResizePointerDown = (
		event: ReactPointerEvent<HTMLButtonElement>,
	) => {
		if (event.button !== 0) return;
		event.preventDefault();
		event.stopPropagation();
		const footer = footerRef.current;
		if (!footer) return;
		resizeDragRef.current = { bottom: footer.getBoundingClientRect().bottom };
	};

	const applyGlobalXfade = (index: number) => {
		onHoldDragStart?.();
		onReplaceProducts(clearXfadeSec(products, index));
		setXfadeMenuIndex(null);
	};

	const applyXfadeSec = (index: number, seconds: number) => {
		onHoldDragStart?.();
		onReplaceProducts(setXfadeSec(products, index, seconds));
		setXfadeMenuIndex(null);
	};

	const handleResetLayout = () => {
		flipFirstRef.current = snapshotLayoutRows(frameRef.current);
		const templateDefaults = activeTemplateId
			? TEMPLATE_REGISTRY[activeTemplateId]?.defaultLook
			: undefined;
		const templateMeta = activeTemplateId
			? TEMPLATE_REGISTRY[activeTemplateId]
			: undefined;
		const placement = defaultLayoutPlacement();
		const nodes = templateMeta?.defaultSlots
			? resolveNodes({ ...layoutConfig, ...placement }).map((node) => ({
					...node,
					zone:
						templateMeta.defaultSlots?.[
							node.id as keyof typeof templateMeta.defaultSlots
						] ?? node.zone,
					rect:
						node.rect ??
						defaultFreeRectFor(
							templateMeta.defaultSlots?.[
								node.id as keyof typeof templateMeta.defaultSlots
							] ?? node.zone,
							node.id,
						),
				}))
			: (placement.nodes ?? []);
		onUpdateLayout({
			...placement,
			...templateDefaults,
			nodes,
			slots: Object.fromEntries(nodes.map((node) => [node.id, node.zone])),
		});
	};

	// Canvas background/shader is deliberately untouched — see AGENTS.md
	// "Studio timeline & editor-state gotchas" #3.
	const handleResetStyle = () => {
		onUpdateLayout(defaultStyleConfig());
	};

	// brandMarkMode/brandLogoImage untouched — see AGENTS.md "Studio
	// timeline & editor-state gotchas" #3.
	const handleResetText = () => {
		const templateDefault = activeTemplateId
			? TEMPLATE_REGISTRY[activeTemplateId]?.defaultContent
			: undefined;
		const contentOrigins = {
			...layoutConfig.contentOrigins,
			title: templateDefault?.title ? "template-placeholder" : undefined,
			brand: templateDefault?.brand ? "template-placeholder" : undefined,
			cta: templateDefault?.cta ? "template-placeholder" : undefined,
		} as const;
		onUpdateLayout({ ...defaultTextContent(), contentOrigins });
	};

	// Clears per-product timing overrides only (holdWeight from the clip
	// duration handle, transitionSec from the per-clip Transisi menu) —
	// item content/position/style/text are untouched.
	const handleResetClipDuration = () => {
		onReplaceProducts(
			products.map((product) => ({
				...product,
				holdWeight: undefined,
				transitionSec: undefined,
			})),
		);
	};

	return {
		progressPercent,
		addOpen,
		setAddOpen,
		selectedId,
		draggedLayoutItem,
		openCopyId,
		openExtraId,
		focusedCopyId,
		productClipOnly,
		setProductClipOnly,
		panelHeight,
		productClipRect,
		isCollapsed,
		setIsCollapsed,
		xfadeMenuIndex,
		setXfadeMenuIndex,
		addMenuRef,
		frameRef,
		clipRangeRef,
		footerRef,
		handleFocusCopy,
		selectTimelineItem,
		toggleCopy,
		toggleExtra,
		hideLayoutItem,
		addItem,
		deleteItem,
		handleLayoutPointerDown,
		handleLayoutPointerMove,
		handleLayoutPointerUp,
		handleScrubPointerDown,
		handleHoldPointerDown,
		handleResizePointerDown,
		applyXfadeSec,
		applyGlobalXfade,
		handleResetLayout,
		handleResetStyle,
		handleResetText,
		handleResetClipDuration,
	};
}
