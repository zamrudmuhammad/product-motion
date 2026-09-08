import type { TemplateElementLayout } from "../types";
import type { FrozenCards } from "./hit-testing";
import { frozenRect, resolveCard, zoneAtPoint } from "./hit-testing";
import type { PlaceSide } from "./types";

/**
 * Merges the drag's placement/colSpan for one style id into a copy of the
 * base copyStyles (same shape the old inline spread produced).
 */
export function withPlacement(
	base: TemplateElementLayout,
	styleId: string,
	placement: PlaceSide,
	colSpan: 1 | 2 | 3,
) {
	return {
		...base.copyStyles,
		[styleId]: {
			...base.copyStyles?.[styleId],
			placement,
			colSpan,
		},
	};
}

/**
 * Vertical slot signature: how many item midpoints the pointer has passed
 * in the current scope (plus the photo-boundary half for product_card).
 * Including this in the drag signature makes vertical drags update the
 * layout live, matching the horizontal behavior driven by place/span.
 */
export function verticalSlotAt(
	root: HTMLElement | null,
	frozen: FrozenCards | null,
	draggedId: string | null,
	x: number,
	y: number,
): number {
	const zone = zoneAtPoint(root, x, y);
	if (!zone) return 0;
	const resolved = zone === "product_card" ? resolveCard(root, x, y) : null;
	const scope =
		zone === "product_card"
			? (resolved?.el ?? null)
			: root?.querySelector<HTMLElement>(`[data-canvas-zone="${zone}"]`);
	let count = 0;
	for (const el of Array.from(
		scope?.querySelectorAll<HTMLElement>("[data-canvas-item]") ?? [],
	)) {
		const id = el.dataset.canvasItem;
		// Exclude the dragged item — its own rect must not drive the slot
		// signature (it moves with every insert, which would flip the sig).
		if (!id || id === draggedId) continue;
		const rect = frozenRect(root, frozen, el, id);
		if (y > rect.top + rect.height / 2) count += 1;
	}
	if (zone === "product_card" && resolved) {
		const photo = scope?.querySelector<HTMLElement>("[data-canvas-photo]");
		const rect = photo
			? (frozen?.cards[resolved.index]?.photo ?? photo.getBoundingClientRect())
			: null;
		if (rect && y > rect.bottom) count += 0.5;
	}
	return count;
}
