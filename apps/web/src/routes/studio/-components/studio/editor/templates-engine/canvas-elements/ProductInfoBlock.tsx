import { copyTypeOverrideCss, resolveCopyStyle } from "../copy-style";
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
	const align = resolveCopyStyle("product_headline", layout).align;
	if (tone === "card") {
		const headline =
			headlineCss?.color === "#FFFFFF"
				? { ...headlineCss, color: "#111111" }
				: headlineCss;
		const desc =
			descCss?.color === "#FFFFFF" ? { ...descCss, color: "#525252" } : descCss;
		return (
			<div
				className="max-w-full min-w-0 pr-1"
				style={{ textAlign: align === "auto" ? undefined : align }}
			>
				<p
					className="whitespace-normal text-[11px] font-bold uppercase tracking-wider text-black"
					style={headline}
				>
					{product?.headline || "BRAND"}
				</p>
				<p
					className="whitespace-normal text-[12px] font-medium text-neutral-600"
					style={desc}
				>
					{product?.description || "Product Name"}
				</p>
			</div>
		);
	}
	return (
		<div
			className="max-w-full min-w-0"
			style={{ textAlign: align === "auto" ? undefined : align }}
		>
			<p
				className="text-[16px] font-bold uppercase tracking-wider text-white drop-shadow-sm"
				style={headlineCss}
			>
				{product?.headline}
			</p>
			{product?.description && (
				<p className="text-[14px] font-medium text-white/80" style={descCss}>
					{product.description}
				</p>
			)}
		</div>
	);
}
