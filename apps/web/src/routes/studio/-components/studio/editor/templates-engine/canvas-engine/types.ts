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
	/**
	 * Vertical-swap affordance: while dragging, the item the pointer hovers
	 * in the SAME column. The target bumps away from the dragged item
	 * (swapDir) and dropping swaps their order. Null = no candidate.
	 */
	swapTarget: string | null;
	swapDir: "up" | "down" | null;
	onItemPointerDown: (event: ReactPointerEvent, id: LayoutItemId) => void;
};

export function zoneTone(dragging: boolean, hot: boolean) {
	if (!dragging) return "";
	return hot
		? "outline outline-2 outline-sky-400 outline-offset-[-2px] bg-sky-400/15"
		: "outline outline-2 outline-dashed outline-white/35 outline-offset-[-2px] bg-white/5";
}
