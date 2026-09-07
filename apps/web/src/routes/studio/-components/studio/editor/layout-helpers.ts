import { Image as ImageIcon, Square, TextT } from "@phosphor-icons/react";
import type {
	CanvasZone,
	CopyItemId,
	LayoutItemId,
	LayoutNodeKind,
} from "./templates-engine";
import { LAYOUT_ZONE_ORDER } from "./templates-engine";

export function zoneElementAtPoint(
	frame: HTMLElement | null,
	x: number,
	y: number,
) {
	if (!frame) return null;
	const frameRect = frame.getBoundingClientRect();
	if (x < frameRect.left - 12 || x > frameRect.right + 12) return null;

	const zones = Array.from(
		frame.querySelectorAll<HTMLElement>("[data-layout-zone]"),
	).filter((zone) =>
		LAYOUT_ZONE_ORDER.includes(zone.dataset.layoutZone as CanvasZone),
	);
	if (zones.length === 0) return null;

	const containing = [...zones].reverse().find((zone) => {
		const rect = zone.getBoundingClientRect();
		return y >= rect.top && y <= rect.bottom;
	});
	if (containing) return containing;

	if (y < frameRect.top - 28 || y > frameRect.bottom + 28) return null;

	let nearest = zones[0];
	let nearestDist = Infinity;
	for (const zone of zones) {
		const rect = zone.getBoundingClientRect();
		const dist =
			y < rect.top ? rect.top - y : y > rect.bottom ? y - rect.bottom : 0;
		if (dist < nearestDist) {
			nearestDist = dist;
			nearest = zone;
		}
	}
	return nearest;
}

export function snapshotLayoutRows(root: HTMLElement | null) {
	if (!root) return new Map<string, { x: number; y: number }>();
	const origin = root.getBoundingClientRect();
	return new Map(
		Array.from(root.querySelectorAll<HTMLElement>("[data-layout-row]")).map(
			(el) => {
				const rect = el.getBoundingClientRect();
				return [
					el.dataset.layoutRow ?? "",
					{ x: rect.left - origin.left, y: rect.top - origin.top },
				];
			},
		),
	);
}

export function animateLayoutFlip(
	root: HTMLElement | null,
	first: Map<string, { x: number; y: number }>,
	draggedId: string | null,
) {
	if (!root || first.size === 0) return;
	const origin = root.getBoundingClientRect();
	for (const el of root.querySelectorAll<HTMLElement>("[data-layout-row]")) {
		const id = el.dataset.layoutRow;
		if (!id) continue;
		const prev = first.get(id);
		if (!prev) continue;
		const next = el.getBoundingClientRect();
		const dx = prev.x - (next.left - origin.left);
		const dy = prev.y - (next.top - origin.top);
		if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;
		el.getAnimations().forEach((animation) => {
			animation.cancel();
		});
		el.animate(
			[
				{ transform: `translate(${dx}px, ${dy}px)` },
				{ transform: "translate(0, 0)" },
			],
			{
				duration: id === draggedId ? 140 : 200,
				easing: "cubic-bezier(0.22, 1, 0.36, 1)",
			},
		);
	}
}

export const LAYOUT_ZONES: { id: CanvasZone; label: string }[] = [
	{ id: "header", label: "Header" },
	{ id: "product_card", label: "Card" },
	{ id: "footer", label: "Footer" },
];

/** Which id the canvas should highlight for a given layer-list UI state. */
export function resolveHighlightId(
	openCopyId: CopyItemId | null,
	focusedCopyId: CopyItemId | null,
	openExtraId: "logo" | "product_info" | "clipart_badge" | null,
	selectedId: LayoutItemId | null,
): CopyItemId | LayoutItemId | null {
	return (
		openCopyId ??
		focusedCopyId ??
		(openExtraId === "product_info"
			? "product_info"
			: openExtraId === "clipart_badge"
				? "clipart_badge"
				: openExtraId === "logo"
					? "logo"
					: selectedId)
	);
}

/** Icon per layout-node kind (used by timeline rows and Properties layers). */
export function kindIcon(kind: LayoutNodeKind) {
	if (kind === "title" || kind === "text") return TextT;
	if (kind === "image" || kind === "logo") return ImageIcon;
	return Square;
}
