import { lazy } from "react";
import type { TemplateMetadata } from "./types";

export const TEMPLATE_REGISTRY: Record<string, TemplateMetadata> = {
	// 1. Shuffle One (E-Commerce)
	"shuffle-one": {
		id: "shuffle-one",
		name: "Shuffle One",
		category: "ecommerce",
		durationSec: 6,
		description: "Dynamic 3D card shuffle and staggered product reveal",
		aspectRatios: ["9:16", "16:9", "1:1", "4:5"],
		tags: ["popular", "shuffle", "cards"],
		Component: lazy(() => import("./catalog/ecommerce/ShuffleOneTemplate")),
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
		Component: lazy(() => import("./catalog/cards/ArcCarouselTemplate")),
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
		Component: lazy(() => import("./catalog/cards/FilmstripTemplate")),
	},
};

export const TEMPLATE_LIST = Object.values(TEMPLATE_REGISTRY);
