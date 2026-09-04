import { resolveCopyStyle } from "../styling/copy-style";
import type { LayoutItemId, TemplateElementLayout } from "../types";
import type { PlaceSide } from "./types";

export function placementStyleId(id: LayoutItemId) {
	return id === "product_info" ? "product_headline" : id;
}

export function stackRowOf(id: LayoutItemId, layout?: TemplateElementLayout) {
	const n = layout?.copyStyles?.[placementStyleId(id)]?.stackRow;
	return typeof n === "number" && n > 0 ? Math.floor(n) : 0;
}

export function colStart(place: PlaceSide, span: 1 | 2 | 3) {
	if (span === 3) return 1;
	if (place === "left") return 1;
	if (place === "right") return span === 2 ? 2 : 3;
	return span === 2 ? 1 : 2;
}

export function itemTrack(id: LayoutItemId, layout?: TemplateElementLayout) {
	const style = resolveCopyStyle(placementStyleId(id), layout);
	const place: PlaceSide =
		style.placement === "right" || style.placement === "center"
			? style.placement
			: "left";
	const span: 1 | 2 | 3 =
		style.colSpan === 1 || style.colSpan === 3 ? style.colSpan : 2;
	return {
		place,
		span,
		start: colStart(place, span),
		prefer: stackRowOf(id, layout),
	};
}

export function packRows(
	ids: LayoutItemId[],
	layout?: TemplateElementLayout,
	exclude?: string | null,
) {
	const used: boolean[][] = [];
	const rowOf = new Map<LayoutItemId, number>();
	for (const id of ids) {
		if (id === exclude) continue;
		const { start, span, prefer } = itemTrack(id, layout);
		let row = prefer;
		while (true) {
			if (!used[row]) used[row] = [false, false, false];
			const cells = used[row];
			let blocked = false;
			for (let col = start; col < start + span; col++) {
				if (cells[col - 1]) blocked = true;
			}
			if (!blocked) break;
			row += 1;
		}
		if (!used[row]) used[row] = [false, false, false];
		const cells = used[row];
		for (let col = start; col < start + span; col++) cells[col - 1] = true;
		rowOf.set(id, row);
	}
	return rowOf;
}

export function occupiedStackRows(
	ids: LayoutItemId[],
	layout?: TemplateElementLayout,
	exclude?: string | null,
) {
	const packed = packRows(ids, layout, exclude);
	let max = 0;
	for (const row of packed.values()) max = Math.max(max, row);
	return packed.size ? max + 1 : 1;
}

export function gridTrack(place: PlaceSide, span: 1 | 2 | 3) {
	if (span === 3) return "1 / 4";
	if (place === "left") return span === 2 ? "1 / 3" : "1 / 2";
	if (place === "right") return span === 2 ? "2 / 4" : "3 / 4";
	return span === 2 ? "1 / 3" : "2 / 3";
}
