export const promoMarqueeDefaults = {
	slots: {
		title: "header",
		product_info: "header",
		logo: "footer",
		cta: "header",
		clipart_badge: "footer",
	},
	content: { title: "50%\nOFF" },
	look: {
		clipartBadge: "none",
		cardPreset: "full_gap",
		cardRect: { xPct: 15, yPct: 64, widthPct: 70, heightPct: 30 },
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
} satisfies TemplateDefaults;

import type { TemplateDefaults } from "../../../types";
