import { lazy } from "react";
import { arcCarouselDefaults } from "./catalog/cards/arc-carousel/defaults";
import { filmstripDefaults } from "./catalog/cards/filmstrip/defaults";
import { promoMarqueeDefaults } from "./catalog/ecommerce/promo-marquee/defaults";
import { shuffleOneDefaults } from "./catalog/ecommerce/shuffle-one/defaults";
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
		// Sourced from the template's colocated defaults manifest.
		defaultSlots: shuffleOneDefaults.slots,
		// Sourced from the template's colocated defaults manifest.
		defaultLook: shuffleOneDefaults.look,
		defaultContent: shuffleOneDefaults.content,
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
		// Sourced from the template's colocated defaults manifest.
		defaultSlots: arcCarouselDefaults.slots,
		// Sourced from the template's colocated defaults manifest.
		defaultLook: arcCarouselDefaults.look,
		defaultContent: arcCarouselDefaults.content,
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
		// Sourced from the template's colocated defaults manifest.
		defaultSlots: filmstripDefaults.slots,
		// Sourced from the template's colocated defaults manifest.
		defaultLook: filmstripDefaults.look,
		defaultContent: filmstripDefaults.content,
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
		// Sourced from the template's colocated defaults manifest.
		defaultSlots: promoMarqueeDefaults.slots,
		// Sourced from the template's colocated defaults manifest.
		defaultLook: promoMarqueeDefaults.look,
		defaultContent: promoMarqueeDefaults.content,
	},
};

export const TEMPLATE_LIST = Object.values(TEMPLATE_REGISTRY);
