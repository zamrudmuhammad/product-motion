import type { ProductItemData } from "../types";

export const DEFAULT_XFADE_SEC = 0.4;
export const MIN_XFADE_SEC = 0.15;
export const MAX_XFADE_SEC = 2;
/** Menu options for the timeline Transisi picker — must cover the Motion
 *  slider range (MIN–MAX_XFADE_SEC) so the two controls stay in sync. */
export const XFADE_PRESETS_SEC = [0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.5, 2] as const;

export function holdWeight(product: ProductItemData) {
	const w = product.holdWeight;
	return Number.isFinite(w) && w && w > 0 ? w : 1;
}

export function clampXfadeSec(value: number) {
	if (!Number.isFinite(value)) return DEFAULT_XFADE_SEC;
	return Math.min(
		MAX_XFADE_SEC,
		Math.max(MIN_XFADE_SEC, Math.round(value * 20) / 20),
	);
}

function rawXfadeSec(product: ProductItemData, defaultXfadeSecs?: number) {
	const v = product.transitionSec;
	if (Number.isFinite(v) && v && v > 0) return clampXfadeSec(v);
	if (
		Number.isFinite(defaultXfadeSecs) &&
		defaultXfadeSecs &&
		defaultXfadeSecs > 0
	)
		return clampXfadeSec(defaultXfadeSecs);
	return DEFAULT_XFADE_SEC;
}

function minHoldSec(count: number, availableSec: number) {
	if (count <= 1) return Math.max(0.08, availableSec / 3);
	return Math.max(0.08, availableSec / (count * 3));
}

/** Optional timing overrides threaded from the project-level cardTransition. */
export type TimingOverrides = { defaultXfadeSecs?: number };

/**
 * The largest xfade span the current timeline can actually fit per product
 * (xfades share the timeline with the per-product minimum holds). Use this
 * to cap user-facing controls so what they ask for equals what renders.
 */
export function maxEffectiveXfadeSec(
	products: ProductItemData[],
	durationSec: number,
): number {
	const n = products.length;
	const dur = durationSec > 0 ? durationSec : 1;
	if (n <= 1) return DEFAULT_XFADE_SEC;
	const minH = minHoldSec(n, dur);
	return clampXfadeSec(Math.max(0, dur - minH * n) / n);
}

export function xfadeSecs(
	products: ProductItemData[],
	durationSec: number,
	overrides?: TimingOverrides,
) {
	const n = products.length;
	const dur = durationSec > 0 ? durationSec : 1;
	if (n <= 1) return products.map(() => 0);
	const minH = minHoldSec(n, dur);
	const maxTotal = Math.max(0, dur - minH * n);
	const raw = products.map((product) =>
		rawXfadeSec(product, overrides?.defaultXfadeSecs),
	);
	const sum = raw.reduce((a, b) => a + b, 0);
	if (sum <= maxTotal) return raw;
	const scale = sum > 0 ? maxTotal / sum : 0;
	return raw.map((x) => x * scale);
}

export function holdSecs(
	products: ProductItemData[],
	durationSec: number,
	overrides?: TimingOverrides,
) {
	const dur = durationSec > 0 ? durationSec : 1;
	const xfades = xfadeSecs(products, dur, overrides);
	const pool = Math.max(0, dur - xfades.reduce((a, b) => a + b, 0));
	const weights = products.map(holdWeight);
	const sum = weights.reduce((a, b) => a + b, 0) || 1;
	return weights.map((w) => (w / sum) * pool);
}

export function timelineTrack(
	products: ProductItemData[],
	durationSec: number,
	overrides?: TimingOverrides,
) {
	const holds = holdSecs(products, durationSec, overrides);
	const xfades = xfadeSecs(products, durationSec, overrides);
	const holdRanges = [] as {
		index: number;
		startSec: number;
		endSec: number;
		spanSec: number;
	}[];
	const xfadeRanges = [] as {
		index: number;
		startSec: number;
		endSec: number;
		spanSec: number;
	}[];
	let acc = 0;
	for (let i = 0; i < products.length; i++) {
		const holdStart = acc;
		acc += holds[i];
		holdRanges.push({
			index: i,
			startSec: holdStart,
			endSec: acc,
			spanSec: holds[i],
		});
		const xStart = acc;
		acc += xfades[i];
		xfadeRanges.push({
			index: i,
			startSec: xStart,
			endSec: acc,
			spanSec: xfades[i],
		});
	}
	return { holdRanges, xfadeRanges };
}

// Kept as engine API — no consumer yet; see gotcha #12 before removing.
export function productRanges(
	products: ProductItemData[],
	durationSec: number,
) {
	return timelineTrack(products, durationSec).holdRanges;
}

export function productSlotAt(
	products: ProductItemData[],
	durationSec: number,
	timeSec: number,
	overrides?: TimingOverrides,
) {
	const n = products.length;
	const dur = durationSec > 0 ? durationSec : 1;
	if (n === 0)
		return {
			index: 0,
			phase: "hold" as const,
			localT: 0,
			startSec: 0,
			endSec: dur,
		};
	const t = ((timeSec % dur) + dur) % dur;
	const { holdRanges, xfadeRanges } = timelineTrack(products, dur, overrides);
	for (let i = 0; i < n; i++) {
		const hold = holdRanges[i];
		if (t < hold.startSec) {
			// gap before this product (lead-in on first product, or a rare gap between xfade and hold)
			break;
		}
		if (t < hold.endSec) {
			return {
				index: i,
				phase: "hold" as const,
				localT: hold.spanSec > 0 ? (t - hold.startSec) / hold.spanSec : 0,
				startSec: hold.startSec,
				endSec: hold.endSec,
			};
		}
		const xfade = xfadeRanges[i];
		if (t < xfade.endSec || i === n - 1) {
			return {
				index: i,
				phase: "xfade" as const,
				localT:
					xfade.spanSec > 0
						? Math.min(1, Math.max(0, (t - xfade.startSec) / xfade.spanSec))
						: 1,
				startSec: xfade.startSec,
				endSec: xfade.endSec,
			};
		}
	}
	const last = holdRanges[n - 1];
	return {
		index: n - 1,
		phase: "hold" as const,
		localT: 1,
		startSec: last.startSec,
		endSec: last.endSec,
	};
}

/** Move xfade `boundaryIndex` (start of transition). Hold A/B change; xfade length stays. */
export function moveHoldBoundary(
	products: ProductItemData[],
	durationSec: number,
	boundaryIndex: number,
	timeSec: number,
	overrides?: TimingOverrides,
) {
	const n = products.length;
	if (n < 2 || boundaryIndex < 0 || boundaryIndex >= n - 1) return products;
	const { holdRanges, xfadeRanges } = timelineTrack(
		products,
		durationSec,
		overrides,
	);
	const left = holdRanges[boundaryIndex];
	const right = holdRanges[boundaryIndex + 1];
	const xSpan = xfadeRanges[boundaryIndex].spanSec;
	const blockStart = left.startSec;
	const blockEnd = right.endSec;
	const total = Math.max(0, blockEnd - blockStart - xSpan);
	const min = minHoldSec(2, total);
	let cut: number;
	if (total < min * 2) {
		cut = blockStart + total / 2;
	} else {
		const maxLeft = total - min;
		cut = Math.min(blockStart + maxLeft, Math.max(blockStart + min, timeSec));
	}
	const nextHolds = holdSecs(products, durationSec, overrides);
	nextHolds[boundaryIndex] = cut - blockStart;
	nextHolds[boundaryIndex + 1] = blockEnd - cut - xSpan;
	return products.map((product, i) => ({
		...product,
		holdWeight: nextHolds[i],
	}));
}

export function setXfadeSec(
	products: ProductItemData[],
	index: number,
	seconds: number,
): ProductItemData[] {
	if (index < 0 || index >= products.length) return products;
	const next = clampXfadeSec(seconds);
	return products.map((product, i) =>
		i === index ? { ...product, transitionSec: next } : product,
	);
}

/** Removes the per-product override — falls back to cardTransition → DEFAULT_XFADE_SEC. */
export function clearXfadeSec(
	products: ProductItemData[],
	index: number,
): ProductItemData[] {
	if (index < 0 || index >= products.length) return products;
	return products.map((product, i) =>
		i === index ? { ...product, transitionSec: undefined } : product,
	);
}
