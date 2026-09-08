import {
	copyStyleToCss,
	formatCopyText,
	resolveCopyStyle,
} from "../styling/copy-style";
import { useAdaptedColor } from "./BackgroundTone";
import type { MediaItemContext } from "./types";

export function BrandMark({
	ctx,
	size,
}: {
	ctx: MediaItemContext;
	size: "header" | "footer" | "card";
}) {
	const copy = resolveCopyStyle("logo", ctx.layout);
	const css = copyStyleToCss(copy);
	// The footer chip is translucent over the canvas — its text adapts to the
	// background. The card/header variants sit on solid white chips, so raw
	// colors stay correct there.
	const adaptedText = useAdaptedColor(copy.color);
	const cssAdapted = copyStyleToCss({ ...copy, color: adaptedText });
	const label = formatCopyText(ctx.brandText?.trim() || "Logo", copy.textCase);
	const src = ctx.showBrandLogo ? ctx.brandLogoImage : undefined;
	if (size === "card") {
		return (
			<span className="inline-flex min-h-8 min-w-[2.75rem] shrink-0 items-center justify-center rounded-md bg-white px-1.5 shadow-md">
				{src ? (
					<img
						src={src}
						alt={label}
						className="h-6 w-auto max-w-[5.5rem] object-contain"
					/>
				) : (
					<span className="whitespace-pre-line" style={css}>
						{label}
					</span>
				)}
			</span>
		);
	}
	if (src) {
		return (
			<img
				src={src}
				alt={label}
				className="h-8 w-auto max-w-[140px] object-contain drop-shadow-md"
			/>
		);
	}
	if (size === "header") {
		return (
			<span
				className="inline-block whitespace-pre-line rounded bg-white px-2 py-0.5"
				style={css}
			>
				{label}
			</span>
		);
	}
	return (
		<div className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-4 py-1.5 shadow-sm backdrop-blur-xs">
			<span className="whitespace-pre-line" style={cssAdapted}>
				{label}
			</span>
		</div>
	);
}
