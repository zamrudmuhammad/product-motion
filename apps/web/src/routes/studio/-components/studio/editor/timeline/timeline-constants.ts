import { LAYOUT_ZONES } from "../layout-helpers";
import type { CanvasZone, TemplateElementLayout } from "../templates-engine";
import { itemsInZone } from "../templates-engine";

export const PREVIEW_FPS_OPTIONS = [60, 30] as const;
export type PreviewFps = (typeof PREVIEW_FPS_OPTIONS)[number];

export const MIN_DURATION_SEC = 6;
export const MAX_DURATION_SEC = 60;
export const DURATION_PRESETS_SEC = [6, 10, 15, 20, 30, 60] as const;

export function clampDurationSec(value: number): number {
	if (!Number.isFinite(value)) return MIN_DURATION_SEC;
	return Math.min(
		MAX_DURATION_SEC,
		Math.max(MIN_DURATION_SEC, Math.round(value)),
	);
}

const TIMELINE_H_MIN = 140;
const TIMELINE_H_MAX = 520;
const TIMELINE_H_DEFAULT = 220;
const TIMELINE_H_KEY = "studio.timelineHeight.v2";
const TIMELINE_COLLAPSED_KEY = "studio.timelineCollapsed.v1";

export function clampTimelineHeight(
	value: number,
	fallback = TIMELINE_H_DEFAULT,
) {
	if (!Number.isFinite(value)) return fallback;
	return Math.min(TIMELINE_H_MAX, Math.max(TIMELINE_H_MIN, Math.round(value)));
}

export function readTimelineHeight(fallback = TIMELINE_H_DEFAULT) {
	try {
		const raw = localStorage.getItem(TIMELINE_H_KEY);
		if (raw == null || raw === "") return fallback;
		return clampTimelineHeight(Math.max(Number(raw), fallback), fallback);
	} catch {
		return fallback;
	}
}

export function writeTimelineHeight(value: number) {
	try {
		localStorage.setItem(TIMELINE_H_KEY, String(value));
	} catch {
		/* ignore */
	}
}

export function getTimelineDefaultHeight(
	layoutConfig: TemplateElementLayout,
	productClipOnly: boolean,
) {
	const topH = 36;
	const productTrackH = productClipOnly ? 0 : 38;
	const rowH = 20;
	const zoneLabelH = 20;
	const zoneGap = 6;
	const lastZoneExtra = 8;
	const lastIndex = LAYOUT_ZONES.length - 1;
	const zonesH =
		LAYOUT_ZONES.reduce(
			(sum: number, zone: { id: CanvasZone; label: string }) =>
				sum +
				Math.max(
					itemsInZone(layoutConfig, zone.id).filter((item) => !item.unplaced)
						.length * rowH,
					zoneLabelH,
				),
			0,
		) + Math.max(0, lastIndex * zoneGap + lastZoneExtra);
	return clampTimelineHeight(topH + productTrackH + zonesH + 8);
}

export function readTimelineCollapsed() {
	try {
		return localStorage.getItem(TIMELINE_COLLAPSED_KEY) === "true";
	} catch {
		return false;
	}
}

export function writeTimelineCollapsed(value: boolean) {
	try {
		localStorage.setItem(TIMELINE_COLLAPSED_KEY, String(value));
	} catch {
		/* ignore */
	}
}

// Shared with right-panel/properties/layers — lives in layout-helpers.
// Shared with right-panel/properties/layers — lives in layout-helpers.
export { kindIcon, resolveHighlightId } from "../layout-helpers";
