export function easeInOutCubic(t: number): number {
	return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

/** Constant speed — no acceleration. */
export function linear(t: number): number {
	return t;
}

/** Fast start, gentle stop (easeOutCubic). */
export function easeOut(t: number): number {
	return 1 - (1 - t) ** 3;
}

/** Very slow start, fast middle, very slow stop — cinematic S-curve. */
export function easeInOutQuint(t: number): number {
	return t < 0.5 ? 16 * t ** 5 : 1 - (-2 * t + 2) ** 5 / 2;
}

/** Overshoots slightly past the target near the end, then settles (easeOutBack). */
export function back(t: number): number {
	const c1 = 1.70158;
	const c3 = c1 + 1;
	return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
}

/** Stable ids persisted in layout config (see gotcha #12 — id, not function). */
export const EASING_IDS = [
	"linear",
	"ease-in-out",
	"ease-out",
	"back",
	"ease-in-out-quint",
] as const;

export type EasingId = (typeof EASING_IDS)[number];

export const DEFAULT_EASING_ID: EasingId = "ease-in-out";

/** Single resolver id → easing function. Unknown/missing id = the default. */
export function resolveEasing(id?: string): (t: number) => number {
	switch (id) {
		case "linear":
			return linear;
		case "ease-out":
			return easeOut;
		case "back":
			return back;
		case "ease-in-out-quint":
			return easeInOutQuint;
		default:
			return easeInOutCubic;
	}
}
