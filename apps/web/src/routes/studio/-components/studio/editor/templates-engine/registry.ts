import { lazy } from "react";
import type { TemplateMetadata } from "./types";

export const TEMPLATE_REGISTRY: Record<string, TemplateMetadata> = {
	// 1. Shuffle One (E-Commerce)
	"shuffle-one": {
		id: "shuffle-one",
		name: "Shuffle One",
		category: "ecommerce",
		durationSec: 15,
		description: "Dynamic 3D card shuffle and staggered product reveal",
		aspectRatios: ["9:16", "16:9", "1:1", "4:5"],
		tags: ["popular", "shuffle", "cards"],
		Component: lazy(() => import("./catalog/ecommerce/ShuffleOneCardPack")),
		// Keep in sync with ShuffleOneCardPack.tsx's own DEFAULT_LAYOUT.slots.
		defaultSlots: {
			title: "header",
			logo: "footer",
			product_info: "product_card",
			clipart_badge: "product_card",
			cta: "product_card",
		},
		// Keep in sync with ShuffleOneCardPack.tsx's own DEFAULT_LAYOUT (minus slots).
		defaultLook: {
			clipartBadge: "none",
			cardPreset: "full_gap",
			cardRect: { xPct: 19, yPct: 32, widthPct: 62, heightPct: 56 },
			zoneSpacing: undefined,
			zoneScale: undefined,
			copyStyles: undefined,
		},
	},
	// 2. Arc Carousel (Cards)
	"arc-carousel": {
		id: "arc-carousel",
		name: "Arc Carousel",
		category: "cards",
		durationSec: 6,
		description: "Cards arranged in a curved arc, rotating carousel transition",
		aspectRatios: ["9:16", "1:1", "4:5", "16:9", "21:9"],
		tags: ["arc", "carousel", "cards"],
		Component: lazy(() => import("./catalog/cards/ArcCarouselCardPack")),
		// Keep in sync with ArcCarouselCardPack.tsx's own DEFAULT_LAYOUT.slots.
		defaultSlots: {
			title: "header",
			logo: "footer",
			product_info: "product_card",
			clipart_badge: "product_card",
			cta: "product_card",
		},
		// Keep in sync with ArcCarouselCardPack.tsx's own DEFAULT_LAYOUT (minus slots).
		defaultLook: {
			clipartBadge: "none",
			cardPreset: "full_gap",
			cardRect: { xPct: 19, yPct: 32, widthPct: 62, heightPct: 56 },
			zoneSpacing: undefined,
			zoneScale: undefined,
			copyStyles: undefined,
		},
	},
	// 3. Filmstrip (Cards)
	filmstrip: {
		id: "filmstrip",
		name: "Filmstrip",
		category: "cards",
		durationSec: 6,
		description:
			"Single hero card, product photos slide across the frame, next-up thumbnail rail",
		aspectRatios: ["9:16", "1:1", "4:5", "16:9", "21:9"],
		tags: ["slide", "hero", "cards"],
		Component: lazy(() => import("./catalog/cards/FilmstripCardPack")),
		// Keep in sync with FilmstripCardPack.tsx's own DEFAULT_LAYOUT.slots.
		defaultSlots: {
			title: "header",
			logo: "footer",
			product_info: "product_card",
			clipart_badge: "product_card",
			cta: "product_card",
		},
		// Keep in sync with FilmstripCardPack.tsx's own DEFAULT_LAYOUT (minus slots).
		defaultLook: {
			clipartBadge: "none",
			cardPreset: "full_gap",
			cardRect: { xPct: 19, yPct: 32, widthPct: 62, heightPct: 56 },
			zoneSpacing: undefined,
			zoneScale: undefined,
			copyStyles: {
				product_headline: { align: "center", placement: "center", colSpan: 3 },
				cta: { align: "center", placement: "center", colSpan: 1 },
			},
		},
	},
	// 4. Promo Marquee (E-Commerce)
	"promo-marquee": {
		id: "promo-marquee",
		name: "Promo Marquee",
		category: "ecommerce",
		durationSec: 8,
		description:
			"Big discount headline up top, looping horizontal photo belt below",
		aspectRatios: ["9:16", "1:1", "4:5", "16:9", "21:9"],
		tags: ["promo", "discount", "marquee"],
		Component: lazy(() => import("./catalog/ecommerce/PromoMarqueeCardPack")),
		// Keep in sync with PromoMarqueeCardPack.tsx's own DEFAULT_LAYOUT.slots.
		defaultSlots: {
			title: "header",
			product_info: "header",
			logo: "footer",
			cta: "header",
			clipart_badge: "footer",
		},
		// Keep in sync with PromoMarqueeCardPack.tsx's own DEFAULT_LAYOUT (minus slots).
		defaultLook: {
			clipartBadge: "none",
			cardPreset: "full_gap",
			cardRect: { xPct: 15, yPct: 64, widthPct: 70, heightPct: 30 },
			customTitleText: "50%\nOFF",
			zoneSpacing: "spread",
			zoneScale: undefined,
			copyStyles: {
				title: {
					fontSize: 96,
					fontWeight: 800,
					lineHeight: 1,
					textCase: "uppercase",
				},
				product_headline: {
					align: "center",
					placement: "center",
					colSpan: 3,
					fontSize: 14,
					fontWeight: 600,
					textCase: "none",
				},
			},
		},
	},
};

export const TEMPLATE_LIST = Object.values(TEMPLATE_REGISTRY);
