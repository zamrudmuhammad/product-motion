import type { PointerEvent as ReactPointerEvent } from "react";
import type { CanvasZone, LayoutItemId } from "../types";

export type PlaceSide = "left" | "center" | "right";
export type PlaceTarget = "header" | "footer" | "card_photo" | "card_footer";

export const PLACE_SIDES: PlaceSide[] = ["left", "center", "right"];

export type CanvasDrag = {
	enabled: boolean;
	draggingId: string | null;
	resizing: boolean;
	hotZone: CanvasZone | null;
	hotCols: PlaceSide[];
	hotPlaceTarget: PlaceTarget | null;
	onItemPointerDown: (event: ReactPointerEvent, id: LayoutItemId) => void;
};

export function zoneTone(dragging: boolean, hot: boolean) {
	if (!dragging) return "";
	return hot
		? "outline outline-2 outline-sky-400 outline-offset-[-2px] bg-sky-400/15"
		: "outline outline-2 outline-dashed outline-white/35 outline-offset-[-2px] bg-white/5";
}
