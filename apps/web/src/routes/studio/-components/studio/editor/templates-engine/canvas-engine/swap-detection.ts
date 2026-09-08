import { itemsInZone } from "../layout/layout-items";
import type { LayoutItemId, TemplateElementLayout } from "../types";
import { resolveCard, zoneAtPoint } from "./hit-testing";

/**
 * Vertical-swap candidate detection (backlog/swap-vertical-drag.md): the
 * topmost item in the CURRENT band whose column overlaps the dragged
 * item's column and whose rect is within half its own height of the
 * pointer. Returns the candidate and the direction the target should
 * bump away from the dragged item.
 */
export function swapCandidateAt(
	root: HTMLElement | null,
	base: TemplateElementLayout | null,
	start: { mode: "move" | "resize"; x: number; y: number } | null,
	draggedId: LayoutItemId,
	x: number,
	y: number,
): { id: LayoutItemId; dir: "up" | "down" } | null {
	if (!start || start.mode !== "move" || !base) return null;
	// Vertical intent only: dragging sideways means "reposition into
	// another column", never "swap" — without this, sweeping right past
	// a wide sibling's vertical reach would hijack the move into a swap.
	if (Math.abs(y - start.y) < Math.abs(x - start.x)) return null;
	const zone = zoneAtPoint(root, x, y);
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
			? (resolveCard(root, x, y)?.el ?? null)
			: root?.querySelector<HTMLElement>(`[data-canvas-zone="${zone}"]`);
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
}
