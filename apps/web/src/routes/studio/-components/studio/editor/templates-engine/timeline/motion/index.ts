// Barrel with named exports only (gotcha #12) — new exports must be added
// here explicitly so the public surface stays deliberate.

export type { CardTransitionPreset } from "./card-transition-presets";
export {
	CARD_TRANSITION_PRESETS,
	resolveActiveCardPresetId,
	resolveCardTransition,
} from "./card-transition-presets";
export type { EasingId } from "./easings";
export {
	back,
	DEFAULT_EASING_ID,
	EASING_IDS,
	easeInOutCubic,
	easeOut,
	linear,
	resolveEasing,
} from "./easings";
