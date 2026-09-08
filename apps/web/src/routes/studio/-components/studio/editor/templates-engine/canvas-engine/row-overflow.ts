/**
 * Row-overlay fallback — see docs/roadmap/progress/2026-09-08-zone-item-overlay-fallback.md
 * and TEMPLATE_ENGINE.md gotcha #14 for the decision history.
 *
 * `packRows` (grid-pack.ts) always avoids column collisions by pushing a
 * blocked item to a new row — pure logic, no idea how many pixels that new
 * row will actually need. When a zone's available height is a fixed
 * budget (see ZONE_OVERLAY_BUDGET_PCT), a new row can make the zone need
 * more room than it has. Per an explicit user decision, this must NEVER
 * resize anything automatically — instead, once adding a row would exceed
 * the budget, every item from that row onward is rerouted to render at
 * the LAST row that still fits, stacked on top of what's already there
 * (z-index), producing a real visual overlay rather than a reflow/push or
 * a silent crop. This is a deliberate fallback: as long as there's room
 * for a new row, normal non-overlapping packing is unchanged.
 */

const ROW_GAP_PX = 4; // matches PlaceColumns' `gap-1` (0.25rem)

/**
 * Fixed height budget per zone, as a fraction of the canvas's total
 * height. A per-zone REAL budget (based on siblings' actual current
 * rendered height) was considered and explicitly rejected as too complex/
 * risky for a first version — see the plan doc above.
 */
export const ZONE_OVERLAY_BUDGET_PCT: Record<"header" | "footer", number> = {
	header: 0.3,
	footer: 0.2,
};

/**
 * Given each row's measured height (indexed by row number, in packed-row
 * order) and a pixel budget, returns the 0-based index of the FIRST row
 * that doesn't fit — every row at or after this index should be rerouted
 * onto the last fitting row instead of getting its own track. Returns
 * `null` if everything fits (no reroute needed) or `budgetPx` isn't a
 * usable positive number (feature disabled for this call).
 */
export function rowOverlayCutoff(
	rowHeights: ReadonlyMap<number, number>,
	budgetPx: number | null | undefined,
): number | null {
	if (!budgetPx || budgetPx <= 0) return null;
	const orderedRows = [...rowHeights.keys()].sort((a, b) => a - b);
	let total = 0;
	for (const row of orderedRows) {
		const h = rowHeights.get(row) ?? 0;
		const next = total + (total > 0 ? ROW_GAP_PX : 0) + h;
		if (next > budgetPx) return row;
		total = next;
	}
	return null;
}
