import type { CSSProperties } from "react";

/**
 * Visual scale for one canvas zone's content (`TemplateElementLayout.zoneScale`).
 * Uses transform (not layout) so the zone's hit rect — read via
 * getBoundingClientRect by the drag engine — stays consistent with what the
 * user sees. Unset/1 returns empty style.
 */
export function zoneScaleStyle(scale?: number): CSSProperties {
	const s = scale ?? 1;
	return s === 1
		? {}
		: { transform: `scale(${s})`, transformOrigin: "center center" };
}
