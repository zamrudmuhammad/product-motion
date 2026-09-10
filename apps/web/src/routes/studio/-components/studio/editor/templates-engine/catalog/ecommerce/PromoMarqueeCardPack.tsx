import { useEffect, useRef, useState } from "react";
import { CardPackChrome, type MediaItemContext } from "../../canvas-elements";
import { useCanvasLayoutDrag } from "../../canvas-engine";
import { SAMPLE_PRODUCTS } from "../../data/sample-products";
import {
	shouldShowBrandLogo,
	visibleFreeItems,
} from "../../layout/layout-items";
import { resolveEasing } from "../../timeline/motion";
import { productSlotAt } from "../../timeline/product-timing";
import type {
	ProductItemData,
	TemplateElementLayout,
	TemplateProps,
} from "../../types";

const DEFAULT_PRODUCTS = SAMPLE_PRODUCTS.slice(0, 3);

/**
 * This template's identity: headline+discount and the active product's name
 * both live in `header` (see `product_info: "header"` below) so the hero
 * text block reads as one group, ABOVE the looping photo belt. `cta` and
 * `clipart_badge` default into `footer` alongside the logo instead of
 * `product_card`, since the belt cards are photo-only (no overlay copy) —
 * see template-plans/promo-marquee.md decision 2/3.
 */
const DEFAULT_LAYOUT: TemplateElementLayout = {
	slots: {
		title: "header",
		product_info: "header",
		logo: "footer",
		cta: "header",
		clipart_badge: "footer",
	},
	clipartBadge: "none",
	// One field for the whole hero block (template-plans/promo-marquee.md
	// decision 1) — no forced line break, so the default reads as a single
	// wrapping headline rather than assuming two distinct sizes.
	customTitleText: "50%\nOFF",
	customBrandText: "COMPLEX",
	ctaText: "Shop Now",
	brandMarkMode: "text",
	cardPreset: "full_gap",
	// Promo Marquee's photo belt benefits from a larger footprint and a
	// slightly lower anchor, leaving more breathing room beneath the hero
	// headline while keeping the belt centered on the canvas.
	cardRect: { xPct: 15, yPct: 64, widthPct: 70, heightPct: 30 },
	// "spread" (not the compact default) pins header to the top and footer
	// to the bottom instead of centering all three zones as one stack — the
	// simplest existing knob that lets the header claim real vertical room
	// without a new zone-height-ratio field (engine doesn't have one; see
	// template-plans/promo-marquee.md's "Zone allocation" section).
	zoneSpacing: "spread",
	copyStyles: {
		// Signature: bigger/bolder/uppercase than every other template's title
		// default (48/700/none) — a per-template STYLE default, not a new
		// font family (template-plans/promo-marquee.md decision 1).
		title: {
			fontSize: 96,
			fontWeight: 800,
			lineHeight: 1,
			textCase: "uppercase",
		},
		// product_headline is the placement id for the `product_info` node
		// (see placementStyleId in grid-pack.ts). Centered under the headline,
		// full width so it doesn't default to a half-width column.
		product_headline: {
			align: "center",
			placement: "center",
			colSpan: 3,
			fontSize: 14,
			fontWeight: 600,
			textCase: "none",
		},
	},
};

/** Belt: exactly 3 photo slots on screen, center slightly larger than the
 *  two flanking ones (template-plans/promo-marquee.md decision 2). Height
 *  fallback only — the belt wrapper has zero intrinsic height on its own
 *  (every card is absolutely positioned), so its real height is measured
 *  off the centered card's own aspect-ratio-driven size (see
 *  `centerBeltRef` below); this constant only covers the first paint
 *  before that measurement lands. */
const BELT_HEIGHT_PX = 240;
const CARD_WIDTH_PCT = 32;
/** Horizontal distance between adjacent slot centers, in % of belt width —
 *  deliberately leaves a generous gap between the three cards. */
const SLOT_STEP_PCT = 40;
// Keep all three cards at the same visual size; the center card is no longer
// enlarged relative to the side cards.
const CENTER_SCALE = 1;
const SIDE_SCALE = 1;

export function PromoMarqueeCardPack({
	products = DEFAULT_PRODUCTS,
	layoutConfig = DEFAULT_LAYOUT,
	currentTimeSec = 0,
	durationSec = 8,
	highlightedCopyId = null,
	onUpdateLayout,
	onUpdateProduct,
	onSelect,
}: TemplateProps) {
	const activeProducts =
		products && products.length > 0 ? products : DEFAULT_PRODUCTS;
	const total = activeProducts.length;
	// Apply Promo Marquee's designed card position when older/saved layouts do
	// not carry a template-specific cardRect yet.
	const savedCardRect = layoutConfig?.cardRect;
	const promoCardRect =
		!savedCardRect || savedCardRect.yPct === 38
			? DEFAULT_LAYOUT.cardRect
			: savedCardRect;
	const committed = {
		...DEFAULT_LAYOUT,
		...(layoutConfig ?? {}),
		// Full Reset clears copyStyles; re-apply Promo Marquee's own headline
		// defaults so it does not fall back to the global 48px style.
		copyStyles: {
			...DEFAULT_LAYOUT.copyStyles,
			...(layoutConfig?.copyStyles ?? {}),
			title: {
				...DEFAULT_LAYOUT.copyStyles?.title,
				...(layoutConfig?.copyStyles?.title ?? {}),
			},
		},
		cardRect: promoCardRect,
	};
	const canvas = useCanvasLayoutDrag(committed, onUpdateLayout, onSelect);
	const layout = canvas.liveLayout ?? committed;

	const slot = productSlotAt(activeProducts, durationSec || 8, currentTimeSec, {
		defaultXfadeSecs: layoutConfig?.cardTransition?.xfadeSecs,
	});
	const currentStep = slot.index;
	const easing = resolveEasing(layoutConfig?.cardTransition?.easing);
	const stepOffset = slot.phase === "xfade" ? easing(slot.localT) : 0;
	// Continuous right-to-left progress: as this increases every card's
	// `diff` below decreases, so every card visibly drifts leftward and
	// wraps via the shortest-path modulo below — no clone-at-boundary
	// trick needed (unlike Filmstrip's single-photo slide) because the
	// wraparound here is the same shortest-distance math ShuffleOneCardPack
	// already uses for its stack, just projected onto one axis.
	const smoothProgress = (currentStep + stepOffset) % total;

	const savedTitleText = layoutConfig?.customTitleText?.trim();
	const titleText =
		!savedTitleText ||
		savedTitleText === "Headline" ||
		savedTitleText === "CLEARANCE SALE — UP TO 15% OFF"
			? (DEFAULT_LAYOUT.customTitleText ?? "50%\nOFF")
			: (layoutConfig?.customTitleText ?? "Headline");
	const brandText = layoutConfig?.customBrandText || "COMPLEX";
	const ctaText = layoutConfig?.ctaText ?? "Shop Now";
	const brandLogoImage = layoutConfig?.brandLogoImage;
	const showBrandLogo = layoutConfig
		? shouldShowBrandLogo(layoutConfig)
		: false;
	const freeItems = visibleFreeItems(layout);

	const currentProduct = activeProducts[currentStep % total];
	const mediaCtx: MediaItemContext = {
		titleText,
		brandText,
		ctaText,
		brandLogoImage,
		showBrandLogo,
		product: currentProduct,
		layout,
	};

	// The belt's cards are plain <img>, not ProductCardShell, so they don't
	// carry the [data-canvas-center] contract (useFanStageHeight relies on
	// it) — measure the centered card's own aspect-ratio-driven height
	// directly instead, same offsetHeight reasoning as fan-stage.ts.
	const centerBeltRef = useRef<HTMLDivElement>(null);
	const [beltHeight, setBeltHeight] = useState(0);
	useEffect(() => {
		const el = centerBeltRef.current;
		if (!el) return;
		const update = () => setBeltHeight(el.offsetHeight);
		update();
		const observer = new ResizeObserver(update);
		observer.observe(el);
		return () => observer.disconnect();
	});

	return (
		<CardPackChrome
			canvas={canvas}
			layout={layout}
			products={activeProducts}
			mediaCtx={mediaCtx}
			freeItemIds={freeItems.map((item) => item.id)}
			onUpdateLayout={onUpdateLayout}
			onUpdateProduct={onUpdateProduct}
			onSelect={onSelect}
			highlightedCopyId={highlightedCopyId}
		>
			{/*
				The belt has zero copy items placed in it by default (see
				DEFAULT_LAYOUT above) — it is deliberately non-interactive/
				photo-only, so it renders plain <img> tags directly instead of
				ProductCardShell. Confirmed safe: useCanvasLayoutDrag's hit-testing
				no-ops cleanly on an empty product_card zone (null-propagation
				throughout resolveCard/placeHitAtPoint/dropIndex).
			*/}
			<div
				className="relative w-full"
				style={{ height: beltHeight || BELT_HEIGHT_PX }}
			>
				{activeProducts.map((item: ProductItemData, idx) => {
					let diff = (idx - smoothProgress) % total;
					if (diff < -total / 2) diff += total;
					if (diff > total / 2) diff -= total;

					const abs = Math.abs(diff);
					if (abs > 1.5) return null;
					const isCenter = abs < 0.5;

					// `left` is a percentage of the BELT container (the containing
					// block for this absolutely-positioned card) — unlike a
					// percentage inside `transform`, which resolves against the
					// element's OWN box. Using transform for the slot offset (as
					// ShuffleOneCardPack does, by design, for its overlapping
					// stack) was the actual bug here: it scaled with each card's
					// own width instead of the belt's width, so adjacent slots
					// collapsed into an overlapping deck no matter how the step
					// constant was tuned — it wasn't a tuning problem, it was
					// ShuffleOne's stacking algorithm still running underneath.
					// `translateX(-50%)` below is the standalone, allowed use of
					// own-box centering — it only recenters this card on its
					// `left` point, it carries no slot-spacing math.
					const leftPercent = 50 + diff * SLOT_STEP_PCT;
					const scale =
						CENTER_SCALE - Math.min(1, abs) * (CENTER_SCALE - SIDE_SCALE);
					const opacity = abs > 1 ? Math.max(0, 1 - (abs - 1) * 2) : 1;
					const zIndex = Math.round(20 - abs * 10);

					return (
						<div
							key={item.id}
							ref={isCenter ? centerBeltRef : undefined}
							// NOTE: no `-translate-y-1/2` class here — an inline
							// `style.transform` fully replaces the CSS `transform`
							// property, so a separate Tailwind transform utility
							// would be silently discarded. Both translate axes are
							// folded into the one inline transform below instead.
							className="absolute top-1/2 overflow-hidden rounded-xl will-change-transform"
							style={{
								width: `${CARD_WIDTH_PCT}%`,
								aspectRatio: "1 / 1",
								left: `${leftPercent}%`,
								transform: `translate(-50%, -50%) scale(${scale})`,
								opacity,
								zIndex,
								boxShadow: "0 10px 25px rgba(0,0,0,0.25)",
							}}
						>
							{item.image ? (
								<img
									src={item.image}
									alt={item.description}
									className="size-full object-cover"
								/>
							) : (
								<div className="flex size-full items-center justify-center bg-neutral-100 text-neutral-400">
									<span className="text-xs font-semibold">No Image</span>
								</div>
							)}
						</div>
					);
				})}
			</div>
		</CardPackChrome>
	);
}

export default PromoMarqueeCardPack;
