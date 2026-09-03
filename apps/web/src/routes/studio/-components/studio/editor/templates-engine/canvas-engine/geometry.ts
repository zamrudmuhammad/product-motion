import type { PlaceSide } from "./types";

export function colFromX(
	band: { left: number; width: number },
	x: number,
	hold?: 0 | 1 | 2 | null,
): 0 | 1 | 2 {
	const t = (x - band.left) / Math.max(1, band.width);
	const pad = 0.08;
	if (hold === 0) return t < 1 / 3 + pad ? 0 : t < 2 / 3 ? 1 : 2;
	if (hold === 1) {
		if (t < 1 / 3 - pad) return 0;
		if (t > 2 / 3 + pad) return 2;
		return 1;
	}
	if (hold === 2) return t > 2 / 3 - pad ? 2 : t > 1 / 3 ? 1 : 0;
	if (t < 1 / 3) return 0;
	if (t < 2 / 3) return 1;
	return 2;
}

export function dragKind(
	el: HTMLElement,
	x: number,
	target?: EventTarget | null,
): "move" | "left" | "right" {
	const hit =
		target instanceof HTMLElement ? target.closest("[data-resize]") : null;
	if (hit?.getAttribute("data-resize") === "left") return "left";
	if (hit?.getAttribute("data-resize") === "right") return "right";
	const box = el.querySelector<HTMLElement>("[data-canvas-hit]") ?? el;
	const r = box.getBoundingClientRect();
	const edge = Math.min(16, Math.max(8, r.width * 0.18));
	const onLeft = x - r.left <= edge;
	const onRight = r.right - x <= edge;
	if (onLeft && !onRight) return "left";
	if (onRight && !onLeft) return "right";
	if (onLeft && onRight) {
		const t = (x - r.left) / Math.max(1, r.width);
		if (t > 0.33 && t < 0.67) return "move";
		return t < 0.5 ? "left" : "right";
	}
	return "move";
}

export function spanFromRange(
	lo: 0 | 1 | 2,
	hi: 0 | 1 | 2,
): { place: PlaceSide; span: 1 | 2 | 3; cols: PlaceSide[] } {
	const span = (hi - lo + 1) as 1 | 2 | 3;
	const cols: PlaceSide[] = (["left", "center", "right"] as const).slice(
		lo,
		hi + 1,
	);
	if (span === 3) return { place: "left", span: 3, cols };
	if (span === 1) {
		const place: PlaceSide = lo === 0 ? "left" : lo === 2 ? "right" : "center";
		return { place, span: 1, cols };
	}
	return { place: lo === 0 ? "left" : "right", span: 2, cols };
}

export function placeForMove(hover: 0 | 1 | 2, span: 1 | 2 | 3) {
	if (span === 3) return spanFromRange(0, 2);
	if (span === 1) return spanFromRange(hover, hover);
	if (hover === 2) return spanFromRange(1, 2);
	return spanFromRange(0, 1);
}

export function spanFromResize(
	edge: "left" | "right",
	lo0: 0 | 1 | 2,
	hi0: 0 | 1 | 2,
	hover: 0 | 1 | 2,
): { place: PlaceSide; span: 1 | 2 | 3; cols: PlaceSide[] } {
	if (edge === "right") {
		const hi = (hover < lo0 ? lo0 : hover) as 0 | 1 | 2;
		return spanFromRange(lo0, hi);
	}
	const lo = (hover > hi0 ? hi0 : hover) as 0 | 1 | 2;
	return spanFromRange(lo, hi0);
}

export function rangedFromStart(
	start: {
		mode: "move" | "resize";
		edge: "left" | "right";
		lo: 0 | 1 | 2;
		hi: 0 | 1 | 2;
		span: 1 | 2 | 3;
	} | null,
	hover: 0 | 1 | 2,
) {
	if (!start || start.mode === "move")
		return placeForMove(hover, start?.span ?? 1);
	return spanFromResize(start.edge, start.lo, start.hi, hover);
}
