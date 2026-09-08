import type { PointerEvent as ReactPointerEvent } from "react";
import { useLayoutEffect, useRef, useState } from "react";
import type { ProductItemData } from "../templates-engine";

/**
 * View 2 (productClipOnly): product clips as a reorderable list —
 * deliberately NOT time-mapped for drag purposes (no hold drag, order edits
 * call onReorderProducts, same channel as the left Produk list). Each card
 * DOES show its total on-screen seconds (hold + its transition-out) as
 * read-only info, computed upstream from templates-engine's
 * holdSecs/xfadeSecs — NOT the transition-only duration.
 *
 * The vertical bar on the right edge of each card is a duration handle:
 * dragging it left/right adjusts that product's `holdWeight`, which
 * reweights templates-engine's holdSecs() pool (see product-timing.ts) —
 * it does NOT time-map this list itself, so reorder-drag math above is
 * untouched.
 *
 * Drag (reorder) is pointer-based (NOT native HTML5 DnD) so there is no
 * floating ghost: the dragged card sticks to the pointer while siblings
 * FLIP-slide into their new slots in realtime.
 */
const MIN_HOLD_WEIGHT = 0.2;
const MAX_HOLD_WEIGHT = 5;

export function TimelineProductList({
	products,
	onReorderProducts,
	onUpdateProduct,
	holdSecs,
	xfadeSecs,
}: {
	products: ProductItemData[];
	onReorderProducts: (products: ProductItemData[]) => void;
	onUpdateProduct?: (id: string, patch: Partial<ProductItemData>) => void;
	/** Per-product on-screen seconds, index-aligned with `products`. */
	holdSecs?: number[];
	/** Per-product transition-into-next seconds, index-aligned with `products`. */
	xfadeSecs?: number[];
}) {
	const listRef = useRef<HTMLDivElement>(null);
	const dragRef = useRef<{
		id: string;
		grabOffset: number;
		lastX: number | null;
		dx: number;
		x: number;
	} | null>(null);
	const holdDragRef = useRef<{
		id: string;
		startX: number;
		/** Card's own on-screen width (px) at drag start. */
		startWidthPx: number;
		/** List's total available width (px), snapshotted at drag start. */
		listWidthPx: number;
		/** Sum of every OTHER card's current total (hold+xfade) seconds. */
		sumOtherTotalSec: number;
		/** Sum of every OTHER product's holdWeight (defaulting to 1). */
		otherWeightsSum: number;
		/** Shared hold pool (sum of all holdSecs) — constant during the drag. */
		pool: number;
		/** This product's own xfade-out seconds — held fixed during the drag. */
		xfadeOwn: number;
	} | null>(null);
	// Pre-reorder left edges for the FLIP slide of siblings.
	const firstRef = useRef<Map<string, number> | null>(null);
	const [draggedId, setDraggedId] = useState<string | null>(null);

	// After every reorder render: slide siblings from their old slots and
	// re-glue the dragged card to the pointer. Runs only when the product
	// order actually changes — never on unrelated renders.
	// biome-ignore lint/correctness/useExhaustiveDependencies: products identity is the reorder-commit signal (effect reads refs only); re-running on unrelated renders would mis-consume it.
	useLayoutEffect(() => {
		const list = listRef.current;
		const drag = dragRef.current;
		const first = firstRef.current;
		firstRef.current = null;
		if (!list) return;
		const cards = Array.from(
			list.querySelectorAll<HTMLElement>("[data-product-row]"),
		);
		if (first) {
			for (const el of cards) {
				const id = el.dataset.productRow as string;
				if (id === drag?.id) continue;
				const prev = first.get(id);
				if (prev == null) continue;
				const dx = prev - el.getBoundingClientRect().left;
				if (Math.abs(dx) > 1) {
					el.animate(
						[
							{ transform: `translateX(${dx}px)` },
							{ transform: "translateX(0)" },
						],
						{ duration: 160, easing: "cubic-bezier(0.2,0,0,1)" },
					);
				}
			}
		}
		if (drag) {
			const el = list.querySelector<HTMLElement>(
				`[data-product-row="${drag.id}"]`,
			);
			if (el) {
				// getBoundingClientRect includes the current transform — back
				// it out to get the true layout slot, then re-glue.
				const layoutLeft = el.getBoundingClientRect().left - drag.dx;
				const nextDx = drag.x - drag.grabOffset - layoutLeft;
				drag.dx = nextDx;
				el.style.transform = `translateX(${nextDx}px)`;
			}
		}
	}, [products]);

	const handlePointerDown = (
		event: ReactPointerEvent<HTMLDivElement>,
		id: string,
	) => {
		if (event.button !== 0) return;
		event.preventDefault();
		const el = event.currentTarget;
		const rect = el.getBoundingClientRect();
		dragRef.current = {
			id,
			grabOffset: event.clientX - rect.left,
			lastX: event.clientX,
			dx: 0,
			x: event.clientX,
		};
		// Lock slot widths for the whole session: duration-proportional
		// flex-grow would otherwise shift as cards change slots (the main
		// shake source). Set flex-grow/shrink/basis individually (NOT the
		// `flex` shorthand) so releasing them below can restore React's
		// own flexGrow/flexBasis values without desyncing from what React
		// still thinks is on the DOM (see endDrag).
		//
		// Read every card's offsetWidth in one pass BEFORE writing any
		// style — locking card[0] first would free up its flex-grow share,
		// so the browser reflows and every later card's offsetWidth read
		// would already be inflated by that freed space (layout
		// thrashing), locking in the wrong widths.
		const list = listRef.current;
		if (list) {
			const cards = Array.from(
				list.querySelectorAll<HTMLElement>("[data-product-row]"),
			);
			const widths = cards.map((card) => card.offsetWidth);
			cards.forEach((card, i) => {
				card.style.flexBasis = `${widths[i]}px`;
				card.style.flexGrow = "0";
				card.style.flexShrink = "0";
			});
		}
		listRef.current?.setPointerCapture(event.pointerId);
		setDraggedId(id);
	};

	const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
		const drag = dragRef.current;
		const list = listRef.current;
		if (!drag || !list) return;
		const dir = event.clientX >= (drag.lastX ?? event.clientX) ? 1 : -1;
		drag.lastX = event.clientX;
		drag.x = event.clientX;
		const el = list.querySelector<HTMLElement>(
			`[data-product-row="${drag.id}"]`,
		);
		if (el) {
			// Absolute per-event positioning (never accumulate movementX —
			// coalesced/rounded deltas fight the post-render re-glue).
			const layoutLeft = el.getBoundingClientRect().left - drag.dx;
			drag.dx = event.clientX - drag.grabOffset - layoutLeft;
			el.style.transform = `translateX(${drag.dx}px)`;
		}
		// Target slot from transform-independent layout offsets. Compute
		// against the order WITHOUT the dragged card (insert-before
		// semantics): pointer left of all → front, right of all → end,
		// hovering the dragged slot → unchanged. The old version indexed
		// into the full order while skipping the dragged card, which moved
		// it the wrong way and oscillated (the shake).
		const listLeft = list.getBoundingClientRect().left;
		const pointerInList = event.clientX - listLeft;
		const order = products.map((p) => p.id);
		const cards = Array.from(
			list.querySelectorAll<HTMLElement>("[data-product-row]"),
		);
		const rest = cards.filter((card) => card.dataset.productRow !== drag.id);
		let insertAt = rest.length;
		for (let i = 0; i < rest.length; i++) {
			const card = rest[i];
			// 10px hysteresis against travel direction: the pointer must
			// clearly pass a midpoint before the slot flips (no flip-flop
			// when hovering on a boundary).
			if (pointerInList < card.offsetLeft + card.offsetWidth / 2 + 10 * dir) {
				insertAt = i;
				break;
			}
		}
		const without = order.filter((id) => id !== drag.id);
		const next = [
			...without.slice(0, insertAt),
			drag.id,
			...without.slice(insertAt),
		];
		if (next.every((id, i) => id === order[i])) return;
		// Cancel in-flight slides so the snapshot reads clean layout
		// positions instead of mid-animation ones.
		for (const card of cards) {
			for (const anim of card.getAnimations()) anim.cancel();
		}
		firstRef.current = new Map(
			cards.map((card) => [
				card.dataset.productRow as string,
				card.getBoundingClientRect().left,
			]),
		);
		onReorderProducts(next.map((id) => products[order.indexOf(id)]));
	};

	const moveByKeyboard = (id: string, delta: -1 | 1) => {
		const from = products.findIndex((p) => p.id === id);
		const to = from + delta;
		if (from < 0 || to < 0 || to >= products.length) return;
		const updated = [...products];
		const [moved] = updated.splice(from, 1);
		updated.splice(to, 0, moved);
		onReorderProducts(updated);
	};

	const handleHoldHandlePointerDown = (
		event: ReactPointerEvent<HTMLButtonElement>,
		product: ProductItemData,
		index: number,
	) => {
		if (event.button !== 0 || !onUpdateProduct) return;
		event.preventDefault();
		event.stopPropagation();
		const cardEl =
			event.currentTarget.closest<HTMLElement>("[data-product-row]");
		const pool = (holdSecs ?? []).reduce((a, b) => a + b, 0);
		let sumOtherTotalSec = 0;
		let otherWeightsSum = 0;
		for (let i = 0; i < products.length; i++) {
			if (i === index) continue;
			sumOtherTotalSec += Math.max(
				0.15,
				(holdSecs?.[i] ?? 0) + (xfadeSecs?.[i] ?? 0),
			);
			const w = products[i].holdWeight;
			otherWeightsSum += Number.isFinite(w) && w && w > 0 ? w : 1;
		}
		holdDragRef.current = {
			id: product.id,
			startX: event.clientX,
			startWidthPx: cardEl?.getBoundingClientRect().width ?? 0,
			listWidthPx: listRef.current?.getBoundingClientRect().width ?? 0,
			sumOtherTotalSec,
			otherWeightsSum,
			pool,
			xfadeOwn: xfadeSecs?.[index] ?? 0,
		};
		event.currentTarget.setPointerCapture(event.pointerId);
	};

	const handleHoldHandlePointerMove = (
		event: ReactPointerEvent<HTMLButtonElement>,
	) => {
		const drag = holdDragRef.current;
		if (!drag || !onUpdateProduct) return;
		if (drag.listWidthPx <= 0 || drag.sumOtherTotalSec <= 0) return;
		const dx = event.clientX - drag.startX;
		// Drag the card's own right edge 1:1 with the pointer, then work
		// backwards through the flex-share → holdSecs pool → holdWeight
		// chain so the requested pixel width is what actually renders,
		// instead of an arbitrary px-per-weight-unit approximation.
		const targetWidthPx = Math.min(
			drag.listWidthPx - 24,
			Math.max(24, drag.startWidthPx + dx),
		);
		const targetShare = Math.min(
			0.95,
			Math.max(0.02, targetWidthPx / drag.listWidthPx),
		);
		const targetTotalSec =
			(targetShare * drag.sumOtherTotalSec) / (1 - targetShare);
		const targetHoldSec = Math.min(
			drag.pool - 0.01,
			Math.max(0.01, targetTotalSec - drag.xfadeOwn),
		);
		const nextWeight = Math.min(
			MAX_HOLD_WEIGHT,
			Math.max(
				MIN_HOLD_WEIGHT,
				(targetHoldSec * drag.otherWeightsSum) / (drag.pool - targetHoldSec),
			),
		);
		onUpdateProduct(drag.id, { holdWeight: nextWeight });
	};

	const endHoldDrag = (event: ReactPointerEvent<HTMLButtonElement>) => {
		if (event.currentTarget.hasPointerCapture(event.pointerId)) {
			event.currentTarget.releasePointerCapture(event.pointerId);
		}
		holdDragRef.current = null;
	};

	const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
		const drag = dragRef.current;
		const list = listRef.current;
		if (drag && list) {
			list
				.querySelector<HTMLElement>(`[data-product-row="${drag.id}"]`)
				?.style.setProperty("transform", "");
			// Release the locked slot widths, restoring each card's
			// duration-proportional flex-grow directly (not just clearing
			// the inline style) — React won't reapply a style value it
			// already believes is set, so it can't be trusted to undo this
			// imperative lock on its own.
			for (const card of Array.from(
				list.querySelectorAll<HTMLElement>("[data-product-row]"),
			)) {
				const id = card.dataset.productRow;
				const index = products.findIndex((p) => p.id === id);
				const total =
					index >= 0 ? (holdSecs?.[index] ?? 0) + (xfadeSecs?.[index] ?? 0) : 0;
				card.style.width = "";
				card.style.flexBasis = "0";
				card.style.flexGrow = String(Math.max(0.15, total || 1));
				card.style.flexShrink = "";
			}
			if (list.hasPointerCapture(event.pointerId)) {
				list.releasePointerCapture(event.pointerId);
			}
		}
		dragRef.current = null;
		firstRef.current = null;
		setDraggedId(null);
	};

	return (
		<div
			ref={listRef}
			onPointerMove={handlePointerMove}
			onPointerUp={endDrag}
			onPointerCancel={endDrag}
			onLostPointerCapture={endDrag}
			className="pointer-events-auto relative flex h-full min-w-0 items-stretch gap-1"
		>
			{products.map((product, index) => {
				const name = (
					product.description ||
					product.headline ||
					"Produk"
				).trim();
				const dragging = draggedId === product.id;
				const holdSec = holdSecs?.[index];
				const xfadeSec = xfadeSecs?.[index];
				const totalSec =
					holdSec != null || xfadeSec != null
						? (holdSec ?? 0) + (xfadeSec ?? 0)
						: null;
				return (
					<>
						{/* biome-ignore lint/a11y/useSemanticElements: draggable card —
					    needs div for pointer-drag + multi-line layout (a button
					    cannot host it); role/tabIndex/arrow-keys provided. */}
						<div
							key={product.id}
							data-product-row={product.id}
							role="button"
							tabIndex={0}
							aria-label={`Pindah ${name} (panah kiri/kanan untuk susun)`}
							onKeyDown={(event) => {
								if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
									event.preventDefault();
									moveByKeyboard(
										product.id,
										event.key === "ArrowLeft" ? -1 : 1,
									);
								}
							}}
							onPointerDown={(event) => handlePointerDown(event, product.id)}
							// No CSS transition: a card's own drag/resize already
							// provides frame-by-frame motion, and animating
							// flex-grow here would race the imperative width
							// locks in handlePointerDown/endDrag — that race
							// caused a visible "sudden widen" glitch on release.
							style={{
								flexGrow: Math.max(0.15, totalSec ?? 1),
								flexBasis: 0,
							}}
							className={`relative flex min-w-0 touch-none items-center gap-2.5 overflow-hidden rounded-md border bg-white p-1.5 pr-0 select-none ${
								dragging
									? "relative z-10 cursor-grabbing border-muted-foreground/35 shadow-md"
									: "cursor-move border-muted-foreground/20"
							}`}
							title={`Pindah ${name}`}
						>
							{product.image ? (
								<img
									src={product.image}
									alt=""
									draggable={false}
									className="pointer-events-none size-10 shrink-0 rounded-sm object-cover"
								/>
							) : (
								<span className="pointer-events-none size-10 shrink-0 rounded-sm bg-muted-foreground/30" />
							)}
							<span className="pointer-events-none flex min-w-0 flex-1 flex-col justify-center gap-0.5">
								<span className="truncate text-[11px] font-medium leading-tight text-foreground">
									{name}
								</span>
								{totalSec != null && (
									<span className="truncate text-[10px] leading-tight text-muted-foreground/70">
										{totalSec.toFixed(1)}s
									</span>
								)}
							</span>
							<button
								type="button"
								aria-label={`Atur durasi tampil ${name}`}
								title="Seret untuk atur durasi"
								onPointerDown={(event) =>
									handleHoldHandlePointerDown(event, product, index)
								}
								onPointerMove={handleHoldHandlePointerMove}
								onPointerUp={endHoldDrag}
								onPointerCancel={endHoldDrag}
								onLostPointerCapture={endHoldDrag}
								className="ml-auto flex h-full shrink-0 touch-none cursor-ew-resize items-center border-0 bg-transparent px-1.5 py-0"
							>
								<span className="h-6 w-0.5 rounded-full bg-muted-foreground/40" />
							</button>
						</div>
					</>
				);
			})}
		</div>
	);
}
