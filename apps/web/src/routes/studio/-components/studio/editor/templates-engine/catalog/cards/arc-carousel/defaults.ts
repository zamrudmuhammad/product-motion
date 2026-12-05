export const arcCarouselDefaults = {
	slots: {
		title: "header",
		logo: "footer",
		product_info: "product_card",
		clipart_badge: "product_card",
		cta: "product_card",
	},
	content: { title: "BEST\nSELLER" },
	look: {
		clipartBadge: "none",
		cardPreset: "full_gap",
		cardRect: { xPct: 19, yPct: 32, widthPct: 62, heightPct: 56 },
		zoneSpacing: undefined,
		zoneScale: undefined,
		copyStyles: undefined,
	},
} satisfies TemplateDefaults;

import type { TemplateDefaults } from "../../../types";
