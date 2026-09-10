import type { FreeRect } from "../types";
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

/**
 * ═══════════════════════════════════════════════════════════════════════
 * FREE-POSITION MAIN-CANVAS GEOMETRY — deliberately separate from the
 * 3-column card-interior math above (`colFromX`/`rangedFromStart`/etc,
 * still used verbatim by the card's own drag engine). Kept in this same
 * file per the migration plan, but never shares a helper with the functions
 * above — the two systems entangling was the exact bug class the previous
 * zone/free-position rewrite fell into; see plan doc
 * (~/.claude/plans/zazzy-waddling-summit.md) "Guiding Constraints".
 * ═══════════════════════════════════════════════════════════════════════
 */

/** How many snap columns the main canvas's free-position grid guide has. */
export const FREE_GRID_COLS = 4;
/**
 * Safe-area margin kept clear on all FOUR edges of the canvas, in percent of
 * the relevant axis (canvas width for X, canvas height for Y) — the grid's
 * usable area is inset by this much on each side instead of running
 * edge-to-edge, so a snapped item never sits flush against the canvas
 * border. Drives both the actual snap math (`snapToGridX`/`snapWidthToGrid`)
 * and `GridSnapGuide`'s visual inset — kept as ONE constant so the visible
 * cells and where items actually snap can never drift apart.
 */
export const FREE_GRID_MARGIN_PCT = 6;

/**
 * Cosmetic gap between adjacent grid cells, in percent of canvas width — a
 * cell's actual box (both the visual `GridSnapGuide` AND where a snapped
 * item's edge actually lands) is inset by half of this from each of its two
 * boundary lines (`colIndexToXPct`). ONE constant shared by both, same
 * reasoning as `FREE_GRID_MARGIN_PCT`'s doc comment: a value that only
 * existed on the visual side previously caused a real bug — the guide showed
 * gapped cells while snapped items still landed flush on the raw grid
 * lines, so the selection box never lined up with the cell it was "in".
 */
export const CELL_GAP_PCT = 1.5;

/**
 * How close (in percent of the axis) a value must be to a grid line before
 * it snaps to it. The grid is a helper, not a magnet that always wins — a
 * pointer far from any line reports its own raw position untouched, and
 * only locks on once it's within this distance of a line.
 */
const SNAP_THRESHOLD_PCT = 0.6;

/**
 * One axis's usable (non-margin) span, in percent, split into `count` equal
 * steps — shared math for the column (X) axis; kept axis-agnostic since the
 * Y axis used it too before Y-snapping was reverted (rejected: a dense
 * multi-row grid covering the whole canvas), so this stays generic in case
 * a future axis needs it again.
 */
function axisStepPct(
	count: number,
	marginPct: number = FREE_GRID_MARGIN_PCT,
): number {
	return (100 - marginPct * 2) / count;
}

/** Axis-agnostic index↔pct conversion and snap — see `axisStepPct`'s doc comment for why X and Y share this. */
function axisIndexToPct(
	index: number,
	count: number,
	marginPct: number = FREE_GRID_MARGIN_PCT,
): number {
	return marginPct + index * axisStepPct(count, marginPct);
}

/**
 * Snaps `valuePct` to the nearest grid line ONLY when it's within
 * `SNAP_THRESHOLD_PCT` of one — otherwise the raw value passes through
 * untouched. This is what makes the grid a snap HELPER instead of a magnet
 * that forces every position onto a line: an item resting between two lines
 * stays exactly where it was dropped, and only locks on when dragged close
 * to a line.
 *
 * Index is NOT clamped to [0, count] — the grid is a snap reference, not a
 * hard boundary. An item dragged/resized past the grid's own margin still
 * snaps to the same step spacing beyond it; the canvas edges (0-100%) are
 * the only real limit, enforced separately by `clampRectToCanvas`. When the
 * value isn't close enough to snap, `index` is `null` (nothing to highlight).
 */
function snapAxisPct(
	valuePct: number,
	count: number,
	marginPct: number = FREE_GRID_MARGIN_PCT,
): { pct: number; index: number | null } {
	const stepPct = axisStepPct(count, marginPct);
	const relativePct = valuePct - marginPct;
	const index = Math.round(relativePct / stepPct);
	const linePct = axisIndexToPct(index, count, marginPct);
	if (Math.abs(valuePct - linePct) > SNAP_THRESHOLD_PCT) {
		return { pct: valuePct, index: null };
	}
	return { pct: linePct, index };
}

/** The usable (non-margin) width, in percent of canvas width, split into `cols` equal steps. */
function gridStepPct(
	cols: number = FREE_GRID_COLS,
	marginPct: number = FREE_GRID_MARGIN_PCT,
): number {
	return axisStepPct(cols, marginPct);
}

/** Clamp a `FreeRect` so it never reports a position/size outside the canvas — a raw pointer position dragged past an edge is clamped, not rejected, so the drag never "gets stuck" at a boundary. */
export function clampRectToCanvas(rect: FreeRect): FreeRect {
	const widthPct = Math.min(100, Math.max(1, rect.widthPct));
	const xPct = Math.min(100 - widthPct, Math.max(0, rect.xPct));
	const yPct = Math.max(0, rect.yPct);
	const heightPct =
		rect.heightPct === undefined
			? undefined
			: Math.max(1, Math.min(100, rect.heightPct));
	return { xPct, yPct, widthPct, heightPct };
}

/** Column boundary `colIndex` (0..cols) → its xPct, inset by `FREE_GRID_MARGIN_PCT` on each side — the single place this conversion happens, so every caller (snap math AND the visual guide) agrees on where a column actually sits. */
export function colIndexToXPct(
	colIndex: number,
	cols: number = FREE_GRID_COLS,
	marginPct: number = FREE_GRID_MARGIN_PCT,
): number {
	return axisIndexToPct(colIndex, cols, marginPct);
}

/**
 * Snaps `xPct` to the nearest of `FREE_GRID_COLS` evenly-spaced column
 * boundaries, extrapolated past the safe area if needed (see `snapAxisPct`'s
 * doc comment — the grid is a snap reference, not a hard boundary), and
 * reports which column index that is, for `GridSnapGuide` to highlight
 * during a drag.
 */
export function snapToGridX(
	xPct: number,
	cols: number = FREE_GRID_COLS,
	marginPct: number = FREE_GRID_MARGIN_PCT,
): { xPct: number; colIndex: number | null } {
	const { pct, index } = snapAxisPct(xPct, cols, marginPct);
	return { xPct: pct, colIndex: index };
}

/**
 * Snaps a free item's WIDTH to fill a whole number of grid columns (1..cols)
 * within the safe area (`FREE_GRID_MARGIN_PCT`) — but ONLY when the width is
 * already close (`SNAP_THRESHOLD_PCT`) to a whole-column multiple; otherwise
 * the item keeps its own natural/dragged width untouched, same "helper, not
 * a magnet" rule as `snapToGridX`. Used two ways: on MOVE, `widthPct` is the
 * item's own natural width at drag start (there's no explicit span choice,
 * so span is inferred from size); on RESIZE (`onFreeRootPointerMove`'s
 * resize branch), the moved edge's own snapped position determines the
 * width directly instead. Only for free MAIN-CANVAS items (title, logo,
 * custom nodes) — the Card addon keeps its own size when dragged, see
 * `onFreeRootPointerMove`'s doc comment.
 */
export function snapWidthToGrid(
	widthPct: number,
	cols: number = FREE_GRID_COLS,
	marginPct: number = FREE_GRID_MARGIN_PCT,
): { widthPct: number; spanCount: number | null } {
	const stepPct = gridStepPct(cols, marginPct);
	const spanCount = Math.min(cols, Math.max(1, Math.round(widthPct / stepPct)));
	const snappedWidthPct = spanCount * stepPct - CELL_GAP_PCT;
	if (Math.abs(widthPct - snappedWidthPct) > SNAP_THRESHOLD_PCT) {
		return { widthPct, spanCount: null };
	}
	return { widthPct: snappedWidthPct, spanCount };
}

/** A snapped column's actual LEFT edge once inset by half of `CELL_GAP_PCT` from the grid line — where a snapped item's edge should really land so it matches the gapped cell `GridSnapGuide` draws, not the raw line `colIndexToXPct` reports. */
export function colCellLeftXPct(
	colIndex: number,
	cols: number = FREE_GRID_COLS,
	marginPct: number = FREE_GRID_MARGIN_PCT,
): number {
	return colIndexToXPct(colIndex, cols, marginPct) + CELL_GAP_PCT / 2;
}

/**
 * Snaps an item's HORIZONTAL CENTER to the canvas's own horizontal center
 * (50%) when it's dragged close to it — same "helper, not a magnet" rule as
 * `snapToGridX`/`snapWidthToGrid` (only snaps within `SNAP_THRESHOLD_PCT`,
 * otherwise the position passes through untouched). Independent of the
 * 4-col grid: an item can be centered on the canvas without landing on any
 * grid line (e.g. an odd-numbered column count would never produce an exact
 * center column). Used by both free items and the Card's own move.
 */
export function snapToCenterX(
	xPct: number,
	widthPct: number,
): { xPct: number; snapped: boolean } {
	const centerPct = xPct + widthPct / 2;
	if (Math.abs(centerPct - 50) > SNAP_THRESHOLD_PCT) {
		return { xPct, snapped: false };
	}
	return { xPct: 50 - widthPct / 2, snapped: true };
}
