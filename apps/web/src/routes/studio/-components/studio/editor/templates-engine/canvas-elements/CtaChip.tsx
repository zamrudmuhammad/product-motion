import {
	adaptiveButtonFill,
	copyStyleToCss,
	formatCopyText,
	resolveCopyStyle,
} from "../styling/copy-style";
import type { TemplateElementLayout } from "../types";
import { useAdaptedColor } from "./BackgroundTone";

export function CtaChip({
	text,
	layout,
}: {
	text: string;
	tone?: "on-media" | "on-card";
	layout?: TemplateElementLayout;
}) {
	const base = resolveCopyStyle("cta", layout);
	const adaptedText = useAdaptedColor(base.color);
	const adaptedFill = useAdaptedColor(base.backgroundColor);
	if (!text.trim()) return null;
	const copy = base;
	const css = copyStyleToCss({ ...copy, color: adaptedText });
	const label = formatCopyText(text, copy.textCase);
	if (copy.display === "text") {
		return (
			<span
				className="max-w-full min-w-0 whitespace-pre-line break-words"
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
			style={{
				...css,
				backgroundColor: adaptiveButtonFill(
					copy.backgroundColor,
					adaptedFill,
					adaptedText,
				),
			}}
		>
			<span className="whitespace-pre-line break-words">{label}</span>
		</span>
	);
}
