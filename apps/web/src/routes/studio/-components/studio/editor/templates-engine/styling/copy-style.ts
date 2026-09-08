import type { CSSProperties } from "react";
import { getItemZone, getLayoutNode } from "../layout/layout-items";
import type {
	CanvasZone,
	CopyAlign,
	CopyCase,
	CopyItemId,
	CopyPlacement,
	CopyStyle,
	TemplateElementLayout,
} from "../types";

export const COPY_FONT_OPTIONS = [
	{ id: "DM Sans Variable, sans-serif", label: "DM Sans" },
	{ id: "Inter, sans-serif", label: "Inter" },
	{ id: "Georgia, serif", label: "Georgia" },
	{ id: "ui-monospace, monospace", label: "Mono" },
] as const;

export const COPY_WEIGHT_OPTIONS = [
	{ id: 400, label: "Regular" },
	{ id: 500, label: "Medium" },
	{ id: 600, label: "Semibold" },
	{ id: 700, label: "Bold" },
	{ id: 800, label: "ExtraBold" },
	{ id: 900, label: "Black" },
] as const;

export const COPY_SIZE_OPTIONS = [
	10, 11, 12, 13, 14, 15, 16, 20, 24, 32, 36, 40, 48, 64, 96, 128,
] as const;

export const COPY_LINE_HEIGHT_OPTIONS = [
	{ id: "auto", label: "Auto" },
	{ id: 0.75, label: "0.75×" },
	{ id: 1, label: "1×" },
	{ id: 1.2, label: "1.2×" },
	{ id: 1.4, label: "1.4×" },
	{ id: 1.5, label: "1.5×" },
	{ id: 1.75, label: "1.75×" },
	{ id: 2, label: "2×" },
] as const;

export const COPY_STYLE_DEFAULTS: Record<string, Required<CopyStyle>> = {
	title: {
		fontFamily: "DM Sans Variable, sans-serif",
		fontWeight: 700,
		fontSize: 48,
		lineHeight: "auto",
		letterSpacingPct: 0,
		align: "center",
		placement: "center",
		colSpan: 3,
		stackRow: 0,
		valign: "top",
		decoration: "none",
		textCase: "none",
		color: "#FFFFFF",
		backgroundColor: "",
		display: "text",
	},
	cta: {
		fontFamily: "DM Sans Variable, sans-serif",
		fontWeight: 800,
		fontSize: 11,
		lineHeight: "auto",
		letterSpacingPct: 8,
		align: "auto",
		placement: "auto",
		colSpan: 1,
		stackRow: 0,
		valign: "middle",
		decoration: "none",
		textCase: "uppercase",
		color: "#111111",
		backgroundColor: "",
		display: "button",
	},
	clipart_badge: {
		fontFamily: "DM Sans Variable, sans-serif",
		fontWeight: 800,
		fontSize: 11,
		lineHeight: "auto",
		letterSpacingPct: 4,
		align: "auto",
		placement: "auto",
		colSpan: 1,
		stackRow: 0,
		valign: "top",
		decoration: "none",
		textCase: "uppercase",
		color: "#FFFFFF",
		backgroundColor: "",
		display: "button",
	},
	logo: {
		fontFamily: "DM Sans Variable, sans-serif",
		fontWeight: 900,
		fontSize: 12,
		lineHeight: "auto",
		letterSpacingPct: 8,
		align: "auto",
		placement: "auto",
		colSpan: 1,
		stackRow: 0,
		valign: "middle",
		decoration: "none",
		textCase: "uppercase",
		color: "#FFFFFF",
		backgroundColor: "",
		display: "text",
	},
	product_headline: {
		fontFamily: "DM Sans Variable, sans-serif",
		fontWeight: 700,
		fontSize: 11,
		lineHeight: "auto",
		letterSpacingPct: 0,
		align: "auto",
		placement: "auto",
		colSpan: 2,
		stackRow: 0,
		valign: "top",
		decoration: "none",
		textCase: "uppercase",
		color: "#000000",
		backgroundColor: "",
		display: "text",
	},
	product_desc: {
		fontFamily: "DM Sans Variable, sans-serif",
		fontWeight: 500,
		fontSize: 12,
		lineHeight: "auto",
		letterSpacingPct: 0,
		align: "auto",
		placement: "auto",
		colSpan: 2,
		stackRow: 0,
		valign: "top",
		decoration: "none",
		textCase: "none",
		color: "#525252",
		backgroundColor: "",
		display: "text",
	},
	product_price: {
		fontFamily: "DM Sans Variable, sans-serif",
		fontWeight: 700,
		fontSize: 12,
		lineHeight: "auto",
		letterSpacingPct: 0,
		align: "auto",
		placement: "auto",
		colSpan: 2,
		stackRow: 0,
		valign: "top",
		decoration: "none",
		textCase: "none",
		color: "#000000",
		backgroundColor: "",
		display: "text",
	},
};

function isProductInfoField(id: CopyItemId): boolean {
	return (
		id === "product_headline" || id === "product_desc" || id === "product_price"
	);
}

export function templateAlign(
	id: CopyItemId,
	layout?: TemplateElementLayout,
): Exclude<CopyAlign, "auto"> {
	const layoutId = isProductInfoField(id) ? "product_info" : id;
	const node = getLayoutNode(layout, layoutId);
	const zone =
		node?.zone ?? (layout ? getItemZone(layout, layoutId) : "header");
	const kind = node?.kind ?? layoutId;
	if (zone === "header" || zone === "footer") return "center";
	if (kind === "cta") return "right";
	if (kind === "clipart_badge") return "left";
	return "left";
}

export function templatePlacement(
	id: CopyItemId,
	layout?: TemplateElementLayout,
): Exclude<CopyPlacement, "auto"> {
	const align = templateAlign(id, layout);
	return align === "right" ? "right" : align === "center" ? "center" : "left";
}

export function templateColSpan(
	id: CopyItemId,
	layout?: TemplateElementLayout,
): 1 | 2 | 3 {
	const layoutId = isProductInfoField(id) ? "product_info" : id;
	const kind = getLayoutNode(layout, layoutId)?.kind ?? layoutId;
	if (kind === "title") return 3;
	if (
		kind === "cta" ||
		kind === "clipart_badge" ||
		kind === "logo" ||
		kind === "image"
	)
		return 1;
	if (resolveCopyStyleRawDisplay(id, layout) === "button") return 1;
	return 2;
}

function resolveCopyStyleRawDisplay(
	id: CopyItemId,
	layout?: TemplateElementLayout,
) {
	return layout?.copyStyles?.[id]?.display ?? COPY_STYLE_DEFAULTS[id]?.display;
}

export function resolveCopyStyle(
	id: CopyItemId,
	layout?: TemplateElementLayout,
): Required<CopyStyle> {
	const node = getLayoutNode(layout, id);
	const kind = node?.kind ?? id;
	const base =
		id === "logo"
			? logoStyleBase(layout)
			: COPY_STYLE_DEFAULTS[id]
				? COPY_STYLE_DEFAULTS[id]
				: kind === "text"
					? customTextStyleBase(layout, id)
					: COPY_STYLE_DEFAULTS.title;
	const merged = { ...base, ...layout?.copyStyles?.[id] };
	if (!merged.placement || merged.placement === "auto") {
		const headPlace =
			id === "product_desc" || id === "product_price"
				? layout?.copyStyles?.product_headline?.placement
				: undefined;
		merged.placement =
			headPlace && headPlace !== "auto"
				? headPlace
				: templatePlacement(id, layout);
	}
	if (merged.colSpan !== 1 && merged.colSpan !== 2 && merged.colSpan !== 3) {
		merged.colSpan = templateColSpan(id, layout);
	}
	if (!merged.align || merged.align === "auto") {
		// At colSpan 3 (full width) Position/`placement` is disabled in the UI
		// (left/right have nothing left to mean once the box fills every
		// column — see CopyItemPosition.tsx's `disabled` prop), so it just
		// keeps whatever value it last held (often "left") — copying that
		// raw value here would make Auto align text left despite the box
		// looking dead-center on the card. Auto's promise is "follow the
		// box's actual position", so at full width that means "center",
		// matching what the disabled Position control visually implies.
		merged.align = merged.colSpan === 3 ? "center" : merged.placement;
	}
	if (typeof merged.stackRow !== "number" || merged.stackRow < 0) {
		merged.stackRow = 0;
	}
	return merged;
}

/** Custom "Add item → Text" nodes. Never inherit Headline 48 / #FFFFFF — that vanishes on a white card. */
function customTextStyleBase(
	layout?: TemplateElementLayout,
	id?: CopyItemId,
): Required<CopyStyle> {
	const zone = layout && id ? getItemZone(layout, id) : "product_card";
	const onCard = zone === "product_card";
	return {
		fontFamily: "DM Sans Variable, sans-serif",
		fontWeight: 700,
		fontSize: 11,
		lineHeight: "auto",
		letterSpacingPct: 0,
		align: "auto",
		placement: "auto",
		colSpan: 2,
		stackRow: 0,
		valign: "top",
		decoration: "none",
		textCase: "none",
		color: onCard ? "#111111" : "#FFFFFF",
		backgroundColor: "",
		display: "text",
	};
}

function logoStyleBase(layout?: TemplateElementLayout): Required<CopyStyle> {
	const zone = layout ? getItemZone(layout, "logo") : "footer";
	const onCard = zone === "product_card";
	const onHeader = zone === "header";
	return {
		...COPY_STYLE_DEFAULTS.logo,
		fontSize: onCard ? 9 : onHeader ? 10 : 12,
		color: onCard || onHeader ? "#111111" : "#FFFFFF",
	};
}

export function formatCopyText(text: string, textCase: CopyCase = "none") {
	if (textCase === "uppercase") return text.toUpperCase();
	if (textCase === "lowercase") return text.toLowerCase();
	if (textCase === "capitalize") {
		return text.replace(
			/\S+/g,
			(word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
		);
	}
	return text;
}

/**
 * Name/Desc/Price default weight+size, the SAME regardless of which zone
 * (product_card/header/footer) the item sits in — moving it between zones
 * must never change how it looks (real user report: font size silently
 * jumped on a zone move). Only `color` still varies by zone, and that's a
 * different kind of "change": `useAdaptedColor` (see ProductInfoBlock)
 * re-derives the actually-rendered color from the item's REAL background at
 * render time regardless of zone, so it's already contextual/expected, not a
 * stale default silently reapplying — the seed color here just tells the
 * adapter which "identity tone" (dark-on-light vs light-on-dark) the item
 * was designed as.
 */
export function productTypeInherit(
	zone: CanvasZone,
): Record<
	"product_headline" | "product_desc" | "product_price",
	{ fontWeight: number; fontSize: number; color: string }
> {
	const color =
		zone === "product_card"
			? {
					product_headline: "#000000",
					product_desc: "#525252",
					product_price: "#000000",
				}
			: {
					product_headline: "#FFFFFF",
					product_desc: "#CCCCCC",
					product_price: "#FFFFFF",
				};
	return {
		product_headline: {
			fontWeight: 600,
			fontSize: 12,
			color: color.product_headline,
		},
		product_desc: { fontWeight: 400, fontSize: 10, color: color.product_desc },
		product_price: {
			fontWeight: 600,
			fontSize: 10,
			color: color.product_price,
		},
	};
}

export function copyTypeOverrideCss(
	id: CopyItemId,
	layout?: TemplateElementLayout,
): CSSProperties | undefined {
	const patch = layout?.copyStyles?.[id];
	// `resolveCopyStyle` already knows each product-info field's own default
	// case (COPY_STYLE_DEFAULTS — "uppercase" for the name, "none" for
	// desc/price) and merges in the user's override the same way every other
	// copy item does, so reuse it here instead of re-deriving a default.
	const textCase = resolveCopyStyle(id, layout).textCase;
	if (!patch && textCase === "none") return undefined;
	const transform =
		textCase === "uppercase" ||
		textCase === "lowercase" ||
		textCase === "capitalize"
			? textCase
			: undefined;
	return {
		fontWeight: patch?.fontWeight,
		fontSize: patch?.fontSize ? `${patch.fontSize}px` : undefined,
		color: patch?.color,
		textTransform: transform,
		fontVariant: textCase === "small-caps" ? "small-caps" : undefined,
	};
}

export function autoButtonFill(textColor?: string) {
	const hex = (textColor || "#111111").replace("#", "").toUpperCase();
	const full =
		hex.length === 3
			? [...hex].map((c) => c + c).join("")
			: hex.padEnd(6, "0").slice(0, 6);
	const n = Number.parseInt(full, 16);
	if (Number.isNaN(n)) return "#FFFFFF";
	const r = (n >> 16) & 255;
	const g = (n >> 8) & 255;
	const b = n & 255;
	return (r * 299 + g * 587 + b * 114) / 1000 > 160 ? "#111111" : "#FFFFFF";
}

export function resolveButtonFill(style: CopyStyle) {
	return style.backgroundColor || autoButtonFill(style.color);
}

/**
 * Button/chip fill for ADAPTED copy: an explicit user fill uses its
 * adapted color; an unknown backdrop falls back to the raw fill; with no
 * explicit fill the chip derives from the ADAPTED text color so it stays
 * visible on any backdrop. (Single source for all copy components.)
 */
export function adaptiveButtonFill(
	explicitFillColor: string | undefined,
	adaptedExplicitFillColor: string | undefined,
	adaptedTextColor: string | undefined,
): string | undefined {
	return (
		adaptedExplicitFillColor ||
		explicitFillColor ||
		autoButtonFill(adaptedTextColor)
	);
}

export function copyStyleToCss(style: CopyStyle): CSSProperties {
	const transform =
		style.textCase === "uppercase" ||
		style.textCase === "lowercase" ||
		style.textCase === "capitalize"
			? style.textCase
			: undefined;
	return {
		fontFamily: style.fontFamily,
		fontWeight: style.fontWeight,
		fontSize: style.fontSize ? `${style.fontSize}px` : undefined,
		lineHeight:
			style.lineHeight === "auto" || style.lineHeight == null
				? "normal"
				: style.lineHeight,
		letterSpacing:
			style.letterSpacingPct == null
				? undefined
				: `${style.letterSpacingPct / 100}em`,
		textAlign: style.align && style.align !== "auto" ? style.align : undefined,
		textDecoration:
			style.decoration && style.decoration !== "none"
				? style.decoration
				: "none",
		textTransform: transform,
		fontVariant: style.textCase === "small-caps" ? "small-caps" : undefined,
		color: style.color,
	};
}

export function copyFlexJustify(align?: CopyAlign) {
	if (align === "right") return "justify-end text-right";
	if (align === "center") return "justify-center text-center";
	if (align === "justify") return "justify-between text-justify";
	return "justify-start text-left";
}

/**
 * Justify class for the item's BOX position within its zone/cell — driven
 * by `style.placement` (the "Position" control), never by `style.align`
 * (the "Align" control, which is text-align WITHIN the box only). Keeping
 * these on separate style fields matters: mixing them up made setting text
 * align visibly move the box, which isn't what either control promises.
 */
export function copyFlexJustifyFromPlacement(placement?: CopyPlacement) {
	if (placement === "right") return "justify-end";
	if (placement === "center") return "justify-center";
	return "justify-start";
}
