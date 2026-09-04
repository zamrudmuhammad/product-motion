import { getLayoutNode } from "../layout/layout-items";
import {
	copyStyleToCss,
	formatCopyText,
	resolveButtonFill,
	resolveCopyStyle,
} from "../styling/copy-style";
import type { LayoutItemId } from "../types";
import { BrandMark } from "./BrandMark";
import { ClipartBadgeSlot } from "./ClipartBadge";
import { CtaChip } from "./CtaChip";
import { CustomImageNode } from "./CustomImageNode";
import { CustomTextNode } from "./CustomTextNode";
import { ProductInfoBlock } from "./ProductInfoBlock";
import type { MediaItemContext } from "./types";

export function MediaZoneItem({
	id,
	size,
	ctx,
}: {
	id: LayoutItemId;
	size: "header" | "footer";
	ctx: MediaItemContext;
}) {
	if (id === "clipart_badge") {
		return <ClipartBadgeSlot product={ctx.product} layout={ctx.layout} />;
	}
	if (id === "title") {
		const copy = resolveCopyStyle("title", ctx.layout);
		const css = copyStyleToCss(copy);
		const label = formatCopyText(ctx.titleText, copy.textCase);
		const Tag = size === "header" ? "h2" : "h3";
		if (copy.display === "button") {
			return (
				<span
					className="inline-flex max-w-full rounded-full px-3 py-1 shadow-sm"
					style={{ ...css, backgroundColor: resolveButtonFill(copy) }}
				>
					{label}
				</span>
			);
		}
		return (
			<Tag
				className="max-w-full min-w-0 whitespace-normal break-words drop-shadow-sm"
				style={css}
			>
				{label}
			</Tag>
		);
	}
	if (id === "logo") return <BrandMark ctx={ctx} size={size} />;
	if (id === "product_info") {
		return (
			<ProductInfoBlock
				product={ctx.product}
				tone="media"
				layout={ctx.layout}
			/>
		);
	}
	if (id === "cta") {
		return <CtaChip text={ctx.ctaText} tone="on-media" layout={ctx.layout} />;
	}
	const node = getLayoutNode(ctx.layout, id);
	if (node?.kind === "text") {
		return (
			<CustomTextNode
				id={id}
				text={node.text || ""}
				layout={ctx.layout}
				size={size}
			/>
		);
	}
	if (node?.kind === "image") {
		return <CustomImageNode src={node.imageUrl} size={size} />;
	}
	return null;
}
