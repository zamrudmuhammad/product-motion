import { DEFAULT_XFADE_SEC } from "../product-timing";
import type { EasingId } from "./easings";
import { resolveEasing } from "./easings";

/**
 * Card transition presets (Fase 1) — curated xfadeSecs + easing pairs used
 * as starting points in the Motion panel. Plain data: adding a preset =
 * adding one object; the UI chip list and the resolver read this array.
 *
 * Durations deliberately mirror the timeline Transisi menu scale
 * (XFADE_PRESETS_SEC, capped at 2s) so the Motion panel and the timeline
 * speak the same language; each duration also carries its own character.
 */
export const CARD_TRANSITION_PRESETS = [
	{ id: "quick-cut", label: "Quick Cut", xfadeSecs: 0.2, easing: "ease-out" },
	{ id: "snappy", label: "Snappy", xfadeSecs: 0.4, easing: "ease-out" },
	{ id: "smooth", label: "Smooth", xfadeSecs: 0.6, easing: "ease-in-out" },
	{ id: "bouncy", label: "Bouncy", xfadeSecs: 1.0, easing: "back" },
	{ id: "slow-fade", label: "Slow Fade", xfadeSecs: 1.5, easing: "linear" },
	{
		id: "cinematic",
		label: "Cinematic",
		xfadeSecs: 2.0,
		easing: "ease-in-out-quint",
	},
] as const satisfies readonly {
	id: string;
	label: string;
	xfadeSecs: number;
	easing: EasingId;
}[];

export type CardTransitionPreset = (typeof CARD_TRANSITION_PRESETS)[number];

/**
 * Which preset chip should read as "active" for a persisted cardTransition
 * config — the SINGLE resolver for this (Motion panel chips, timeline
 * header label) so both surfaces always agree. Prefers the stored preset id
 * (a config may share an easing with a sibling preset at a different
 * duration, which would otherwise mismatch); falls back to an easing+
 * duration match for configs saved before preset ids existed. `undefined`
 * means "no preset set" (project default).
 */
export function resolveActiveCardPresetId(config?: {
	preset?: string;
	xfadeSecs?: number;
	easing?: string;
}): CardTransitionPreset["id"] | undefined {
	const stored = config?.preset
		? CARD_TRANSITION_PRESETS.find((p) => p.id === config.preset)
		: undefined;
	if (stored && stored.easing === (config?.easing ?? stored.easing)) {
		return stored.id;
	}
	const easing = config?.easing;
	if (!easing) return undefined;
	const sameEasing = CARD_TRANSITION_PRESETS.filter((p) => p.easing === easing);
	return (
		sameEasing.find(
			(p) => Math.abs(p.xfadeSecs - (config?.xfadeSecs ?? p.xfadeSecs)) < 0.001,
		)?.id ?? sameEasing[0]?.id
	);
}

/**
 * Resolves the effective (xfadeSecs, easing fn) from a persisted
 * cardTransition config. Explicit values win; otherwise the preset's; else
 * the app's real default (DEFAULT_XFADE_SEC = 0.4s, ease-in-out) — old
 * documents unchanged. NEVER hardcode a different default here: the UI
 * "active preset" highlight and the engine fallback must agree.
 */
export function resolveCardTransition(config?: {
	preset?: string;
	xfadeSecs?: number;
	easing?: string;
}): { xfadeSecs: number; easing: (t: number) => number } {
	const preset = CARD_TRANSITION_PRESETS.find(
		(candidate) => candidate.id === config?.preset,
	);
	return {
		xfadeSecs: config?.xfadeSecs ?? preset?.xfadeSecs ?? DEFAULT_XFADE_SEC,
		easing: resolveEasing(config?.easing ?? preset?.easing),
	};
}
