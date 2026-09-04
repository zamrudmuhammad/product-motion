import type { ProductItemData } from "../types";

/**
 * Shared demo catalog — one theme (sport sneakers) so every template's
 * fallback/example data comes from one place instead of each template
 * hardcoding its own array. Prices are in IDR (see currency.ts).
 */
export const SAMPLE_PRODUCTS: ProductItemData[] = [
	{
		id: "sp1",
		headline: "NIKE",
		description: "Air Force 1 '07 - Triple White",
		image:
			"https://images.unsplash.com/photo-1560769629-975ec94e6a86?w=400&q=80",
		price: 1499000,
	},
	{
		id: "sp2",
		headline: "ADIDAS",
		description: "Ultraboost Light - Cloud White",
		image:
			"https://images.unsplash.com/photo-1637437757614-6491c8e915b5?w=400&q=80",
		price: 2899000,
	},
	{
		id: "sp3",
		headline: "JORDAN",
		description: "Air Jordan 1 Retro High OG",
		image:
			"https://images.unsplash.com/photo-1618677831708-0e7fda3148b4?w=400&q=80",
		price: 3299000,
	},
	{
		id: "sp4",
		headline: "NEW BALANCE",
		description: "990v6 Made in USA",
		image:
			"https://images.unsplash.com/photo-1709258228137-19a8c193be39?w=400&q=80",
		price: 3599000,
	},
	{
		id: "sp5",
		headline: "NIKE",
		description: "Air Max Plus - Total Orange",
		image:
			"https://images.unsplash.com/photo-1604563906225-598785ab66ca?w=400&q=80",
		price: 2199000,
	},
	{
		id: "sp6",
		headline: "NIKE",
		description: "Zoom Pegasus 40",
		image:
			"https://images.unsplash.com/photo-1512566793746-0f89bfe3cd06?w=400&q=80",
		price: 1799000,
	},
	{
		id: "sp7",
		headline: "PUMA",
		description: "Suede Classic XXI",
		image:
			"https://images.unsplash.com/photo-1495555961986-6d4c1ecb7be3?w=400&q=80",
		price: 999000,
	},
	{
		id: "sp8",
		headline: "CONVERSE",
		description: "Chuck 70 High Top",
		image:
			"https://images.unsplash.com/photo-1726133731483-d4b8bcabeb43?w=400&q=80",
		price: 1099000,
	},
	{
		id: "sp9",
		headline: "SALOMON",
		description: "XT-6 Trail Sneaker",
		image:
			"https://images.unsplash.com/photo-1603808033176-9d134e6f2c74?w=400&q=80",
		price: 2799000,
	},
	{
		id: "sp10",
		headline: "ASICS",
		description: "Gel-Kayano 14",
		image:
			"https://images.unsplash.com/photo-1719523677291-a395426c1a87?w=400&q=80",
		price: 2399000,
	},
];
