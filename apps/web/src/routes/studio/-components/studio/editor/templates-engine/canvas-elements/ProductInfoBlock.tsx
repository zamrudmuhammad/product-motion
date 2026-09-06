import {
	copyTypeOverrideCss,
	productTypeInherit,
	resolveCopyStyle,
} from "../styling/copy-style";
import { formatPrice } from "../styling/currency";
import type { ProductItemData, TemplateElementLayout } from "../types";
import { useAdaptedColor } from "./BackgroundTone";

export function ProductInfoBlock({
	product,
	tone,
	layout,
}: {
	product?: ProductItemData;
	tone: "media" | "card";
	layout?: TemplateElementLayout;
}) {
	const inherit = productTypeInherit(
		tone === "card" ? "product_card" : "header",
	);
	const headlineCss = copyTypeOverrideCss("product_headline", layout);
	const descCss = copyTypeOverrideCss("product_desc", layout);
	const priceCss = copyTypeOverrideCss("product_price", layout);
	// No user patch = the tone's DEFAULT color still adapts (a black default
	// must turn readable on a dark canvas, keeping the identity tone).
	const adaptedHeadline = useAdaptedColor(
		headlineCss?.color ?? inherit.product_headline.color,
	);
	const adaptedDesc = useAdaptedColor(
		descCss?.color ?? inherit.product_desc.color,
	);
	const adaptedPrice = useAdaptedColor(
		priceCss?.color ?? inherit.product_price.color,
	);
	const align = resolveCopyStyle("product_headline", layout).align;
	const price = formatPrice(product?.price, layout?.currency);
	const fieldHidden = layout?.productInfoHidden ?? {};
	const showHeadline = !fieldHidden.headline;
	const showDesc = !fieldHidden.description;
	const showPrice = !fieldHidden.price && Boolean(price);
	if (tone === "card") {
		const headline = { ...headlineCss, color: adaptedHeadline };
		const desc = { ...descCss, color: adaptedDesc };
		const priceStyle = { ...priceCss, color: adaptedPrice };
		return (
			<div
				className="max-w-full min-w-0 pr-1"
				style={{ textAlign: align === "auto" ? undefined : align }}
			>
				{showHeadline && (
					<p
						className="whitespace-normal text-[11px] font-bold uppercase tracking-wider text-black"
						style={headline}
					>
						{product?.headline || "BRAND"}
					</p>
				)}
				{showDesc && (
					<p
						className="whitespace-normal text-[12px] font-medium text-neutral-600"
						style={desc}
					>
						{product?.description || "Product Name"}
					</p>
				)}
				{showPrice && (
					<p
						className="whitespace-normal text-[12px] font-bold text-black"
						style={priceStyle}
					>
						{price}
					</p>
				)}
			</div>
		);
	}
	return (
		<div
			className="max-w-full min-w-0"
			style={{ textAlign: align === "auto" ? undefined : align }}
		>
			{showHeadline && (
				<p
					className="text-[16px] font-bold uppercase tracking-wider text-white drop-shadow-sm"
					style={{ ...headlineCss, color: adaptedHeadline }}
				>
					{product?.headline}
				</p>
			)}
			{showDesc && product?.description && (
				<p
					className="text-[14px] font-medium text-white/80"
					style={{ ...descCss, color: adaptedDesc }}
				>
					{product.description}
				</p>
			)}
			{showPrice && (
				<p
					className="text-[14px] font-bold text-white"
					style={{ ...priceCss, color: adaptedPrice }}
				>
					{price}
				</p>
			)}
		</div>
	);
}
