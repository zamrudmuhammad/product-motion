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
		Component: lazy(() => import("./catalog/ShuffleOneTemplate")),
	},
	// 2. Floating 3D (E-Commerce)
	"floating-product": {
		id: "floating-product",
		name: "Floating 3D",
		category: "ecommerce",
		durationSec: 8,
		description: "Floating product cards with dynamic soft shadows",
		aspectRatios: ["9:16", "1:1", "4:5"],
		tags: ["3d", "depth"],
		Component: lazy(() => import("./catalog/Floating3DTemplate")),
	},
	// 3. Editorial Lookbook (Fashion)
	"editorial-lookbook": {
		id: "editorial-lookbook",
		name: "Lookbook",
		category: "fashion",
		durationSec: 8,
		description: "Vogue-style typography with elegant image pacing",
		aspectRatios: ["9:16", "4:5"],
		tags: ["luxury", "editorial"],
		Component: lazy(() => import("./catalog/LookbookTemplate")),
	},
	// 4. TikTok Hook Fast (Social)
	"tiktok-hook-fast": {
		id: "tiktok-hook-fast",
		name: "TikTok Hook",
		category: "social",
		durationSec: 4,
		description: "3-second hook with rapid pulse for viral reels",
		aspectRatios: ["9:16"],
		tags: ["viral", "hook"],
		Component: lazy(() => import("./catalog/TikTokHookTemplate")),
	},
	// 5. Typography Focus (Minimal)
	"typography-focus": {
		id: "typography-focus",
		name: "Typography",
		category: "minimal",
		durationSec: 5,
		description: "Massive hero headline with kinetic text scale",
		aspectRatios: ["9:16", "16:9", "1:1", "21:9"],
		tags: ["type", "kinetic"],
		Component: lazy(() => import("./catalog/TypographyTemplate")),
	},
	// 6. Cinematic Zoom (Cinematic)
	"cinematic-zoom": {
		id: "cinematic-zoom",
		name: "Cinematic",
		category: "cinematic",
		durationSec: 10,
		description: "Slow motion push-in with lens flare accents",
		aspectRatios: ["9:16", "16:9", "21:9"],
		tags: ["slowmo", "film"],
		Component: lazy(() => import("./catalog/CinematicTemplate")),
	},
};

export const TEMPLATE_LIST = Object.values(TEMPLATE_REGISTRY);
