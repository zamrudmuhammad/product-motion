import type { PointerEvent as ReactPointerEvent } from "react";
import { useLayoutEffect, useRef, useState } from "react";
import type { ProductItemData } from "../templates-engine";

/**
 * View 2 (productClipOnly): product clips as a plain reorderable list —
 * deliberately NOT time-mapped. No durations, no transitions, no hold drag.
 * Order edits call onReorderProducts (same channel as the left Produk list).
 *
 * Drag is pointer-based (NOT native HTML5 DnD) so there is no floating
 * ghost: the dragged card sticks to the pointer while siblings FLIP-slide
 * into their new slots in realtime.
 */
export function TimelineProductList({
	products,
	onReorderProducts,
}: {
	products: ProductItemData[];
	onReorderProducts: (products: ProductItemData[]) => void;
}) {
	const listRef = useRef<HTMLDivElement>(null);
	const dragRef = useRef<{
		id: string;
		grabOffset: number;
		lastX: number | null;
		dx: number;
		x: number;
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
		// Lock slot widths for the whole session: flex-1 widths would
		// otherwise shift as cards change slots (the main shake source).
		const list = listRef.current;
		if (list) {
			for (const card of Array.from(
				list.querySelectorAll<HTMLElement>("[data-product-row]"),
			)) {
				card.style.width = `${card.offsetWidth}px`;
				card.style.flex = "none";
			}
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

	const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
		const drag = dragRef.current;
		const list = listRef.current;
		if (drag && list) {
			list
				.querySelector<HTMLElement>(`[data-product-row="${drag.id}"]`)
				?.style.setProperty("transform", "");
			// Release the locked slot widths.
			for (const card of Array.from(
				list.querySelectorAll<HTMLElement>("[data-product-row]"),
			)) {
				card.style.width = "";
				card.style.flex = "";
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
			{products.map((product) => {
				const name = (
					product.description ||
					product.headline ||
					"Produk"
				).trim();
				const dragging = draggedId === product.id;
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
							className={`flex min-w-0 flex-1 touch-none items-center gap-1.5 overflow-hidden rounded-md border border-border/60 bg-white px-2 select-none ${
								dragging
									? "relative z-10 cursor-grabbing shadow-md"
									: "cursor-move"
							}`}
							title={`Pindah ${name}`}
						>
							{product.image ? (
								<img
									src={product.image}
									alt=""
									draggable={false}
									className="pointer-events-none size-5 shrink-0 rounded-sm object-cover"
								/>
							) : (
								<span className="pointer-events-none size-5 shrink-0 rounded-sm bg-border" />
							)}
							<span className="pointer-events-none min-w-0 truncate text-[11px] font-medium leading-none text-foreground/90">
								{name}
							</span>
						</div>
					</>
				);
			})}
		</div>
	);
}
