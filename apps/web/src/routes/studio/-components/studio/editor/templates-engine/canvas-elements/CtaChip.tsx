import {
	autoButtonFill,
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
				className="max-w-full min-w-0 whitespace-normal break-words"
				style={css}
			>
				{label}
			</span>
		);
	}
	// A user-picked chip fill adapts too; an auto fill derives from the
	// ADAPTED text color so the chip stays visible on any backdrop.
	const backgroundColor =
		copy.backgroundColor || autoButtonFill(adaptedText || copy.color);
	return (
		<span
			className={`inline-flex max-w-full items-center justify-center rounded-full px-2 py-0.5 text-center shadow-sm ${
				copy.colSpan === 3 ? "w-full" : ""
			}`}
			style={{ ...css, backgroundColor: adaptedFill || backgroundColor }}
		>
			<span className="whitespace-normal break-words">{label}</span>
		</span>
	);
}
