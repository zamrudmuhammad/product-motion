import assert from "node:assert/strict";
import test from "node:test";
import { arcCarouselDefaults } from "../catalog/cards/arc-carousel/defaults.ts";
import { filmstripDefaults } from "../catalog/cards/filmstrip/defaults.ts";
import { promoMarqueeDefaults } from "../catalog/ecommerce/promo-marquee/defaults.ts";
import { shuffleOneDefaults } from "../catalog/ecommerce/shuffle-one/defaults.ts";

test("each template owns a title placeholder in its colocated defaults", () => {
	assert.deepEqual(
		{
			shuffle: shuffleOneDefaults.content.title,
			arc: arcCarouselDefaults.content.title,
			filmstrip: filmstripDefaults.content.title,
			promo: promoMarqueeDefaults.content.title,
		},
		{
			shuffle: "New\nArrival",
			arc: "BEST\nSELLER",
			filmstrip: "SALE",
			promo: "50%\nOFF",
		},
	);
});
