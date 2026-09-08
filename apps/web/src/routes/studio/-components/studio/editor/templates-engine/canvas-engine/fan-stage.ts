import { useEffect, useRef, useState } from "react";

/**
 * Auto-sizes a "fan card stage" wrapper — a stack of absolutely-positioned
 * cards (arc fan, shuffle deck, etc), which structurally has ZERO intrinsic
 * height on its own since none of its children sit in normal flow. Every
 * template that renders one of these used to hardcode a guessed fixed px
 * height (`h-[380px]`, `BELT_HEIGHT_PX`, ...) that silently drifted from
 * whatever card size/font/preset/zoom was actually on screen, leaving dead
 * space around the card — see docs/roadmap for the incident history.
 *
 * This hook measures the ACTIVE card's real rendered height instead, off
 * the `[data-canvas-center]` attribute every product_card template is
 * already required to set on its active card (useCanvasLayoutDrag's
 * hit-testing depends on it — see that file's docblock). So any template
 * that already follows that existing contract gets correct auto-sizing
 * for free: attach `stageRef` to the stack's outer wrapper div and use
 * `height` for that wrapper's own height. No per-card ref wiring needed —
 * it re-measures automatically whenever the marked card's own size changes
 * OR the marker moves to a different card (product rotation), via
 * ResizeObserver + MutationObserver respectively.
 *
 * Uses `offsetHeight` (layout height, unaffected by CSS `transform`) rather
 * than `getBoundingClientRect()` — the stage sits inside the same
 * `zoneScaleStyle` transform as everything else in its zone, and feeding a
 * post-transform screen size back into a local CSS `height` would compound
 * that scale every render instead of just sizing to content.
 */
export function useFanStageHeight(fallbackPx: number): {
	stageRef: React.RefObject<HTMLDivElement | null>;
	height: number;
} {
	const stageRef = useRef<HTMLDivElement>(null);
	const [height, setHeight] = useState(0);

	useEffect(() => {
		const stage = stageRef.current;
		if (!stage) return;
		let resizeObserver: ResizeObserver | null = null;
		const attach = () => {
			const center = stage.querySelector<HTMLElement>("[data-canvas-center]");
			resizeObserver?.disconnect();
			resizeObserver = null;
			if (!center) return;
			resizeObserver = new ResizeObserver(() => setHeight(center.offsetHeight));
			resizeObserver.observe(center);
			setHeight(center.offsetHeight);
		};
		attach();
		const mutationObserver = new MutationObserver(attach);
		mutationObserver.observe(stage, {
			attributes: true,
			attributeFilter: ["data-canvas-center"],
			subtree: true,
			childList: true,
		});
		return () => {
			resizeObserver?.disconnect();
			mutationObserver.disconnect();
		};
	}, []);

	return { stageRef, height: height || fallbackPx };
}
