import { type RefObject, useEffect, useState } from "react";

/**
 * Live pixel height of a DOM element via ResizeObserver — used to feed
 * `PlaceColumns`'s `budgetPx` (see row-overflow.ts) with the canvas root's
 * or a card's actual rendered height, so the overlay fallback reacts to
 * real layout changes (aspect ratio switch, zoom, card preset), not just
 * a one-time read.
 */
export function useElementHeight(ref: RefObject<HTMLElement | null>): number {
	const [height, setHeight] = useState(0);

	useEffect(() => {
		const el = ref.current;
		if (!el) return;
		const update = () => setHeight(el.getBoundingClientRect().height);
		update();
		const observer = new ResizeObserver(update);
		observer.observe(el);
		return () => observer.disconnect();
	}, [ref]);

	return height;
}
