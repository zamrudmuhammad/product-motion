import {
	copyStyleToCss,
	formatCopyText,
	resolveButtonFill,
	resolveCopyStyle,
} from "../styling/copy-style";
import type { LayoutItemId, TemplateElementLayout } from "../types";

export function CustomTextNode({
	id,
	text,
	layout,
	onCard,
	size,
}: {
	id: LayoutItemId;
	text: string;
	layout?: TemplateElementLayout;
	onCard?: boolean;
	size?: "header" | "footer";
}) {
	const copy = resolveCopyStyle(id, layout);
	const css = copyStyleToCss(copy);
	const label = formatCopyText(text, copy.textCase);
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
	const Tag = size === "footer" ? "h3" : size === "header" ? "h2" : "span";
	return (
		<Tag
			className={`max-w-full min-w-0 whitespace-normal break-words ${onCard ? "" : "drop-shadow-sm"}`}
			style={css}
		>
			{label}
		</Tag>
	);
}
