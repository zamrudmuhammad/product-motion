import { getLayoutNode } from "../layout/layout-items";
import {
	adaptiveButtonFill,
	copyStyleToCss,
	formatCopyText,
	resolveCopyStyle,
} from "../styling/copy-style";
import type { LayoutItemId } from "../types";
import { useAdaptedColor } from "./BackgroundTone";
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
	const titleCopy = resolveCopyStyle("title", ctx.layout);
	const adaptedTitle = useAdaptedColor(titleCopy.color);
	const adaptedTitleFill = useAdaptedColor(titleCopy.backgroundColor);
	if (id === "clipart_badge") {
		return <ClipartBadgeSlot product={ctx.product} layout={ctx.layout} />;
	}
	if (id === "title") {
		const copy = titleCopy;
		const css = copyStyleToCss({ ...copy, color: adaptedTitle });
		const label = formatCopyText(ctx.titleText, copy.textCase);
		const Tag = size === "header" ? "h2" : "h3";
		if (copy.display === "button") {
			return (
				<span
					className="inline-flex max-w-full whitespace-pre-line rounded-full px-3 py-1 shadow-sm"
					style={{
						...css,
						backgroundColor: adaptiveButtonFill(
							copy.backgroundColor,
							adaptedTitleFill,
							adaptedTitle,
						),
					}}
				>
					{label}
				</span>
			);
		}
		return (
			<Tag
				className="max-w-full min-w-0 whitespace-pre-line break-words drop-shadow-sm"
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
