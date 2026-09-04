import { BadgeIconMark } from "../styling/badge";
import { resolveBadgeLook } from "../styling/badge-helpers";
import { BadgeShapeFrame } from "../styling/badge-shapes";
import {
	copyStyleToCss,
	formatCopyText,
	resolveCopyStyle,
} from "../styling/copy-style";
import type {
	ProductBadge,
	ProductItemData,
	TemplateElementLayout,
} from "../types";

export function activeBadge(product?: ProductItemData): ProductBadge | null {
	const badge = product?.badge;
	if (!badge || badge.kind === "none") return null;
	if (badge.kind === "custom" && !badge.text?.trim()) return null;
	return badge;
}

export function ClipartBadgeSlot({
	product,
	layout,
}: {
	product?: ProductItemData;
	layout?: TemplateElementLayout;
}) {
	const badge = activeBadge(product);
	if (!badge) return null;
	return <ClipartBadgeRenderer badge={badge} layout={layout} />;
}

export function ClipartBadgeRenderer({
	badge,
	layout,
}: {
	badge: ProductBadge;
	layout?: TemplateElementLayout;
}) {
	const look = resolveBadgeLook(badge);
	if (!look) return null;
	const copy = resolveCopyStyle("clipart_badge", layout);
	const css = copyStyleToCss({ ...copy, color: look.color });
	const lines = formatCopyText(look.label, copy.textCase).split("\n");
	return (
		<BadgeShapeFrame shape={look.shape} fill={look.bg} color={look.color}>
			<span
				className="inline-flex flex-col items-center justify-center gap-px text-center leading-[1.05]"
				style={css}
			>
				<BadgeIconMark id={look.icon} />
				{lines.map((line) => (
					<span key={line} className="block whitespace-nowrap">
						{line || " "}
					</span>
				))}
			</span>
		</BadgeShapeFrame>
	);
}
