export const filmstripDefaults = {
	slots: {
		title: "header",
		logo: "footer",
		product_info: "product_card",
		clipart_badge: "product_card",
		cta: "product_card",
	},
	content: { title: "SALE" },
	look: {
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
} satisfies TemplateDefaults;

import type { TemplateDefaults } from "../../../types";
