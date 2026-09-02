import { Image as ImageIcon, Square, TextT } from "@phosphor-icons/react";
import { LAYOUT_ZONES } from "./layout-helpers";
import { itemsInZone } from "./templates-engine/layout-items";
import type {
	CanvasZone,
	CopyItemId,
	LayoutItemId,
	LayoutNodeKind,
	TemplateElementLayout,
} from "./templates-engine/types";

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
	const zoneLabelH = 24;
	const zoneGap = 6;
	const lastZonePadding = 8;
	const lastZoneExtra = 8;
	const lastIndex = LAYOUT_ZONES.length - 1;
	const zonesH =
		LAYOUT_ZONES.reduce(
			(sum: number, zone: { id: CanvasZone; label: string }, index: number) =>
				sum +
				Math.max(
					itemsInZone(layoutConfig, zone.id).length * rowH +
						(index === lastIndex ? lastZonePadding : 0),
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

export function kindIcon(kind: LayoutNodeKind) {
	if (kind === "title" || kind === "text") return TextT;
	if (kind === "image" || kind === "logo") return ImageIcon;
	return Square;
}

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
			? "product_headline"
			: openExtraId === "clipart_badge"
				? "clipart_badge"
				: openExtraId === "logo"
					? "logo"
					: selectedId)
	);
}
