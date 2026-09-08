import type { ReactNode } from "react";
import { useLayoutEffect, useRef, useState } from "react";
import type { LayoutItemId, TemplateElementLayout } from "../types";
import { gridTrack, itemTrack, occupiedStackRows, packRows } from "./grid-pack";
import { rowOverlayCutoff } from "./row-overflow";

/**
 * Vertical nudge per overflow depth level, as a FRACTION of the underlying
 * row's own measured height (see the `overflowing` branch below) — never a
 * static pixel value, since the same offset would look mepet on a tall row
 * and huge on a short one. An overflowing item used to land at the EXACT
 * same grid cell as whatever it's overlaying — pixel-perfect same position,
 * which reads as unreadable text-on-text (real user report: "CONVERSE"
 * title and "SHOP NOW" button landed literally on top of each other).
 * Offsetting each overflow level by a small slice of that row's height
 * turns that into a legible cascade — still genuinely overlapping (the
 * user's explicit "tumpang tindih" requirement — see docs/roadmap/progress/
 * 2026-09-08-zone-item-overlay-fallback.md), just nudged enough ("sangat
 * mepet") that both items stay partially readable instead of one erasing
 * the other.
 */
const OVERFLOW_STAGGER_RATIO = 0.22;

export function PlaceColumns({
	ids,
	layout,
	render,
	className = "",
	/**
	 * Optional pixel height budget for this zone (see row-overflow.ts). When
	 * set and the packed rows would need more height than this, rows from
	 * the overflow point on are rerouted to render on top of the last row
	 * that still fits (z-index stacked) instead of getting their own track
	 * — a deliberate overlay fallback, never a resize. Omit/`null` to keep
	 * the previous unconditional row-per-collision behavior.
	 */
	budgetPx = null,
}: {
	ids: LayoutItemId[];
	layout?: TemplateElementLayout;
	render: (id: LayoutItemId) => ReactNode;
	className?: string;
	budgetPx?: number | null;
}) {
	const packed = packRows(ids, layout);
	const rows = Math.max(1, occupiedStackRows(ids, layout));
	const itemRefs = useRef(new Map<LayoutItemId, HTMLDivElement>());
	const [cutoffRow, setCutoffRow] = useState<number | null>(null);
	// A ref, not state: this is repopulated on every effect run (see below),
	// and putting it in state would mean handing React a brand-new Map
	// identity every render — an unconditional setState-on-every-render that
	// re-triggers this very effect, i.e. an infinite update loop. cutoffRow
	// (a primitive) is what actually needs to cause a re-render; the ref just
	// needs to hold the latest measurement by the time that re-render reads it.
	const rowHeightsRef = useRef<Map<number, number>>(new Map());

	useLayoutEffect(() => {
		if (!budgetPx || budgetPx <= 0) {
			setCutoffRow(null);
			return;
		}
		const measured = new Map<number, number>();
		for (const [id, el] of itemRefs.current) {
			const row = packed.get(id) ?? 0;
			// Measure each item at its NATURAL row (pre-reroute) — re-running
			// this after a reroute would measure the wrong (collapsed) row, so
			// deliberately re-measure from the un-rerouted `packed` map every
			// time, not from the currently-rendered (possibly rerouted) DOM.
			const h = el.getBoundingClientRect().height;
			measured.set(row, Math.max(measured.get(row) ?? 0, h));
		}
		rowHeightsRef.current = measured;
		setCutoffRow(rowOverlayCutoff(measured, budgetPx));
		// Deliberately re-measure on every render (ids/layout/budgetPx change,
		// or the container resized) rather than a narrow deps array — content
		// height depends on font/text/image changes we don't want to
		// individually enumerate here.
	});

	return (
		<div
			className={`relative z-[11] grid w-full grid-cols-3 items-center gap-1 ${className}`}
			style={{ gridTemplateRows: `repeat(${rows}, auto)` }}
		>
			{ids.map((id) => {
				const { place, span } = itemTrack(id, layout);
				const naturalRow = packed.get(id) ?? 0;
				const overflowing = cutoffRow != null && naturalRow >= cutoffRow;
				// Reroute onto the last row that still fits (0-based cutoffRow-1,
				// so 1-based track index === cutoffRow); stack deeper overflow
				// rows on top so the visual order stays deterministic.
				const row = overflowing ? cutoffRow : naturalRow + 1;
				const overflowDepth = overflowing
					? naturalRow - (cutoffRow ?? 0) + 1
					: 0;
				// Offset relative to the underlying row's own measured height
				// (not a static px value) so the nudge stays proportionally
				// "sangat mepet" regardless of how tall that row's content is.
				const underlyingRowHeight = overflowing
					? (rowHeightsRef.current.get((cutoffRow ?? 1) - 1) ?? 0)
					: 0;
				return (
					<div
						key={id}
						ref={(el) => {
							if (el) itemRefs.current.set(id, el);
							else itemRefs.current.delete(id);
						}}
						className="min-h-0 min-w-0"
						style={{
							gridColumn: gridTrack(place, span),
							gridRow: `${row} / ${row + 1}`,
							position: overflowing ? "relative" : undefined,
							zIndex: overflowing ? 20 + overflowDepth : undefined,
							transform: overflowing
								? `translateY(${overflowDepth * underlyingRowHeight * OVERFLOW_STAGGER_RATIO}px)`
								: undefined,
						}}
					>
						{render(id)}
					</div>
				);
			})}
		</div>
	);
}
