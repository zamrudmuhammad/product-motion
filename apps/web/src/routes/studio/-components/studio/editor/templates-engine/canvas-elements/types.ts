import type { ProductItemData, TemplateElementLayout } from "../types";

export type MediaItemContext = {
	titleText: string;
	brandText: string;
	ctaText: string;
	brandLogoImage?: string;
	showBrandLogo: boolean;
	product?: ProductItemData;
	layout?: TemplateElementLayout;
};
