import {
	adaptiveButtonFill,
	copyStyleToCss,
	formatCopyText,
	resolveCopyStyle,
} from "../styling/copy-style";
import type { LayoutItemId, TemplateElementLayout } from "../types";
import { useAdaptedColor } from "./BackgroundTone";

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
	const adaptedText = useAdaptedColor(copy.color);
	const adaptedFill = useAdaptedColor(copy.backgroundColor);
	const css = copyStyleToCss({ ...copy, color: adaptedText });
	const label = formatCopyText(text, copy.textCase);
	if (copy.display === "button") {
		return (
			<span
				className="inline-flex max-w-full whitespace-pre-line rounded-full px-3 py-1 shadow-sm"
				style={{
					...css,
					backgroundColor: adaptiveButtonFill(
						copy.backgroundColor,
						adaptedFill,
						adaptedText,
					),
				}}
			>
				{label}
			</span>
		);
	}
	const Tag = size === "footer" ? "h3" : size === "header" ? "h2" : "span";
	return (
		<Tag
			className={`max-w-full min-w-0 whitespace-pre-line break-words ${onCard ? "" : "drop-shadow-sm"}`}
			style={css}
		>
			{label}
		</Tag>
	);
}
