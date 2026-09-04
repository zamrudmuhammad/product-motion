import { copyTypeOverrideCss, resolveCopyStyle } from "../styling/copy-style";
import { formatPrice } from "../styling/currency";
import type { ProductItemData, TemplateElementLayout } from "../types";

export function ProductInfoBlock({
	product,
	tone,
	layout,
}: {
	product?: ProductItemData;
	tone: "media" | "card";
	layout?: TemplateElementLayout;
}) {
	const headlineCss = copyTypeOverrideCss("product_headline", layout);
	const descCss = copyTypeOverrideCss("product_desc", layout);
	const priceCss = copyTypeOverrideCss("product_price", layout);
	const align = resolveCopyStyle("product_headline", layout).align;
	const price = formatPrice(product?.price, layout?.currency);
	const fieldHidden = layout?.productInfoHidden ?? {};
	const showHeadline = !fieldHidden.headline;
	const showDesc = !fieldHidden.description;
	const showPrice = !fieldHidden.price && Boolean(price);
	if (tone === "card") {
		const headline =
			headlineCss?.color === "#FFFFFF"
				? { ...headlineCss, color: "#111111" }
				: headlineCss;
		const desc =
			descCss?.color === "#FFFFFF" ? { ...descCss, color: "#525252" } : descCss;
		const priceStyle =
			priceCss?.color === "#FFFFFF"
				? { ...priceCss, color: "#111111" }
				: priceCss;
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
					style={headlineCss}
				>
					{product?.headline}
				</p>
			)}
			{showDesc && product?.description && (
				<p className="text-[14px] font-medium text-white/80" style={descCss}>
					{product.description}
				</p>
			)}
			{showPrice && (
				<p className="text-[14px] font-bold text-white" style={priceCss}>
					{price}
				</p>
			)}
		</div>
	);
}
