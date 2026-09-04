import {
	copyStyleToCss,
	formatCopyText,
	resolveButtonFill,
	resolveCopyStyle,
} from "../styling/copy-style";
import type { TemplateElementLayout } from "../types";

export function CtaChip({
	text,
	layout,
}: {
	text: string;
	tone?: "on-media" | "on-card";
	layout?: TemplateElementLayout;
}) {
	if (!text.trim()) return null;
	const copy = resolveCopyStyle("cta", layout);
	const css = copyStyleToCss(copy);
	const label = formatCopyText(text, copy.textCase);
	if (copy.display === "text") {
		return (
			<span
				className="max-w-full min-w-0 whitespace-normal break-words"
				style={css}
			>
				{label}
			</span>
		);
	}
	return (
		<span
			className={`inline-flex max-w-full items-center justify-center rounded-full px-2 py-0.5 text-center shadow-sm ${
				copy.colSpan === 3 ? "w-full" : ""
			}`}
			style={{ ...css, backgroundColor: resolveButtonFill(copy) }}
		>
			<span className="whitespace-normal break-words">{label}</span>
		</span>
	);
}
