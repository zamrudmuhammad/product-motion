import type { ComponentType, LazyExoticComponent } from "react";
import type { TemplateContentField, TemplateContentOrigins } from "./content";

export type AspectRatioType = "16:9" | "9:16" | "1:1" | "4:5" | "21:9";

export type TemplateCategory = "all" | "ecommerce" | "cards";

export type CanvasZone = "header" | "product_card" | "footer";

/**
 * Free-position box on the MAIN canvas, in percent-of-canvas units (not px)
 * so it stays proportional across aspect ratios without any per-ratio
 * conversion — same reasoning as `ZoneScale`. `heightPct` is optional since
 * most free items (text, logo) auto-size from their own content; only the
 * Card addon (`TemplateElementLayout.cardRect`) and any node the user has
 * explicitly resized set it.
 */
export interface FreeRect {
	xPct: number;
	yPct: number;
	widthPct: number;
	heightPct?: number;
}

export type BuiltinLayoutId =
	| "title"
	| "clipart_badge"
	| "product_info"
	| "logo"
	| "cta";

export type LayoutNodeKind = BuiltinLayoutId | "text" | "image";

/** Built-in ids stay stable; custom text/image use UUID. */
export type LayoutItemId = string;

export interface LayoutNode {
	id: LayoutItemId;
	kind: LayoutNodeKind;
	zone: CanvasZone;
	hidden?: boolean;
	/**
	 * True while this node is "held" after a template switch left it without
	 * a known-safe zone (custom text/image nodes only — built-ins always have
	 * a `defaultSlots` fallback, see `applyTemplateDefaultSlots`). An
	 * unplaced node keeps its last `zone` value but is excluded from canvas
	 * rendering and from its zone's Layers/Timeline list; it shows instead in
	 * the Layers panel's "Belum ditempatkan" section until the user picks a
	 * zone via `placeUnplacedItem`.
	 */
	unplaced?: boolean;
	text?: string;
	imageUrl?: string;
	/**
	 * Free position on the main canvas — additive alongside `zone` during the
	 * zone→free-position migration (see plan doc); once every consumer reads
	 * `rect` instead of `zone`, `zone` itself gets removed. Absent for a node
	 * that has never been dragged under the new engine (falls back to its
	 * template's default `rect`, same pattern as `defaultSlots` today).
	 */
	rect?: FreeRect;
	/**
	 * Visual scale of this item's CONTENT (font/image), independent of
	 * `rect` (its position/box width) — a `transform: scale()` multiplier
	 * applied around the content's own center, `1` meaning unscaled.
	 * Deliberately separate from `rect.widthPct`: resizing the box (the
	 * diamond/edge handles) repositions/restretches the box the content
	 * flows into, while this scales the content itself in place (e.g. a
	 * text item's font visually grows/shrinks) — two different gestures for
	 * two different intents. Absent means `1` (unscaled).
	 */
	contentScale?: number;
}

export interface LayoutItemDescriptor {
	id: LayoutItemId;
	kind: LayoutNodeKind;
	label: string;
	zone: CanvasZone;
	hidden?: boolean;
	unplaced?: boolean;
}

export type BadgeKind =
	| "none"
	| "best_seller"
	| "new_arrival"
	| "discount_50"
	| "limited_edition"
	| "custom";

export type BadgeIcon =
	| "flame"
	| "sparkle"
	| "tag"
	| "star"
	| "lightning"
	| "percent"
	| "none";

/** @deprecated use BadgeKind / ProductBadge */
export type ClipartBadge = BadgeKind;

export type BadgeShape = "button" | "promo" | "coupon" | "chat" | "splash";

export interface ProductBadge {
	kind: BadgeKind;
	text?: string;
	bg?: string;
	color?: string;
	icon?: BadgeIcon;
	shape?: BadgeShape;
}

export const BADGE_KIND_OPTIONS: { kind: BadgeKind; label: string }[] = [
	{ kind: "none", label: "None" },
	{ kind: "best_seller", label: "Best Seller" },
	{ kind: "new_arrival", label: "New Drop" },
	{ kind: "discount_50", label: "50% OFF" },
	{ kind: "limited_edition", label: "Limited" },
	{ kind: "custom", label: "Custom" },
];

export const BADGE_ICON_OPTIONS: BadgeIcon[] = [
	"flame",
	"sparkle",
	"tag",
	"star",
	"lightning",
	"percent",
	"none",
];

export const BADGE_SHAPE_OPTIONS: { id: BadgeShape; label: string }[] = [
	{ id: "button", label: "Button" },
	{ id: "promo", label: "Promo" },
	{ id: "coupon", label: "Coupon" },
	{ id: "chat", label: "Chat" },
	{ id: "splash", label: "Splash" },
];

export type ZoneSpacingMode = "spread" | "compact";

/** Per-zone content scale (header / product_card / footer). Unset zone = 1. */
export type ZoneScale = Partial<Record<CanvasZone, number>>;

export type CardPreset = "classic" | "full_image" | "full_gap" | "bare";

/** Drives the Layout panel Card toggle — one entry = one preset. */
export const CARD_PRESET_OPTIONS: { id: CardPreset; label: string }[] = [
	{ id: "classic", label: "Classic" },
	{ id: "full_image", label: "Full" },
	{ id: "full_gap", label: "Gap" },
	{ id: "bare", label: "None" },
];

/** Corner radius (px) of the card when `cardRadius` is unset. Equals rounded-2xl. */
export const DEFAULT_CARD_RADIUS_PX = 16;

export type BrandMarkMode = "logo" | "text";

export type CopyItemId = string;

export type CopyAlign = "auto" | "left" | "center" | "right" | "justify";

export type CopyPlacement = "auto" | "left" | "center" | "right";

export type CopyVAlign = "top" | "middle" | "bottom";

export type CopyDecoration = "none" | "underline" | "line-through";

export type CopyCase =
	| "none"
	| "uppercase"
	| "lowercase"
	| "capitalize"
	| "small-caps";

export type CopyDisplay = "text" | "button";

export interface CopyStyle {
	fontFamily?: string;
	fontWeight?: number;
	fontSize?: number;
	lineHeight?: number | "auto";
	letterSpacingPct?: number;
	align?: CopyAlign;
	placement?: CopyPlacement;
	colSpan?: 1 | 2 | 3;
	stackRow?: number;
	valign?: CopyVAlign;
	decoration?: CopyDecoration;
	textCase?: CopyCase;
	color?: string;
	backgroundColor?: string;
	display?: CopyDisplay;
}

/**
 * Adding a field here? The Timeline reset menu resets this document via
 * three explicit whitelists in `layout/layout-items.ts` —
 * `defaultLayoutPlacement` (item placement/structure), `defaultStyleConfig`
 * (visual style knobs), and `defaultTextContent` (built-in text: headline/
 * brand/CTA) — decide which one your new field belongs in, or it will
 * silently survive every reset. Two things are deliberately excluded from
 * ALL THREE: (1) canvas background/shader (`backgroundStyle`/
 * `baseBackground`/`backgroundShader`, owned in `useEditorState`) — the
 * user resets it themselves via the Style tab; (2) `brandMarkMode`/
 * `brandLogoImage` — a content-mode switch and an uploaded asset, neither
 * a style knob nor plain text, so no reset action silently overwrites it.
 */
export interface TemplateElementLayout {
	nodes?: LayoutNode[];
	slots?: Partial<Record<string, CanvasZone>>;
	/**
	 * The Card Pack's own free position/size on the main canvas — it isn't a
	 * `LayoutNode` (there's only ever one Card per template, and its interior
	 * placement engine — `cardTopCount`/`copyStyles`/photo-footer split —
	 * stays completely separate), so it gets one dedicated field instead.
	 * Additive during the zone→free-position migration (see plan doc);
	 * absent = falls back to the template's default `cardRect`.
	 */
	cardRect?: FreeRect;
	/**
	 * The Card Pack's own CONTENT scale — a `transform: scale()` multiplier
	 * applied to the whole card (photo, text, price, button) together, in
	 * place, independent of `cardRect` (the box's position/design width).
	 * This is what the Card's resize icon actually drives: dragging it grows
	 * or shrinks everything inside the card proportionally, the same "scale
	 * the content itself" gesture `LayoutNode.contentScale` gives free items
	 * — NOT a box-resize that just changes CSS width (that reads as
	 * adjusting a selection box, not the card itself). Unset/1 = unscaled.
	 */
	cardScale?: number;
	/**
	 * The Card Pack's own visibility — lets it be hidden/shown as ONE entry
	 * from the Layers panel, same affordance every other item already has
	 * (`LayoutNode.hidden`), without making the Card a real `LayoutNode`
	 * (its interior placement engine — `cardTopCount`/`copyStyles`/photo-
	 * footer split — stays keyed off it being the one permanent Card, not an
	 * addable/removable item). Unset = visible.
	 */
	cardHidden?: boolean;
	customTitleText?: string;
	customBrandText?: string;
	ctaText?: string;
	/** Tracks whether shared copy was authored by the user or supplied by a template. */
	contentOrigins?: TemplateContentOrigins;
	brandLogoImage?: string;
	brandMarkMode?: BrandMarkMode;
	clipartBadge?: ClipartBadge;
	zoneSpacing?: ZoneSpacingMode;
	/** Classic = padded photo. Full = photo fills the card, info sits on a white bar below. Gap = full photo inset with a small gap inside the card. None = no card background — photo floats on the canvas. */
	cardPreset?: CardPreset;
	/** Global card corner radius in px. Unset = DEFAULT_CARD_RADIUS_PX (rounded-2xl). */
	cardRadius?: number;
	/** Per-zone scale multipliers (header / product_card / footer). Unset zone = 1. */
	zoneScale?: ZoneScale;
	/** ISO 4217 code applied to every product price. Unset = DEFAULT_CURRENCY (see currency.ts). */
	currency?: string;
	/**
	 * Card transition timing/easing (project-level default, Fase 1 Motion
	 * panel). Values are STABLE IDS, never functions (serialization-safe).
	 * Per-product `transitionSec` overrides `xfadeSecs` (timeline stays king);
	 * `easing` has no per-product counterpart. Unset = current behavior
	 * (0.4s = DEFAULT_XFADE_SEC, ease-in-out).
	 */
	cardTransition?: {
		/** Preset id for UI selection state; engine reads xfadeSecs/easing. */
		preset?: string;
		/** Transition seconds (clamped MIN_XFADE_SEC–MAX_XFADE_SEC, step 0.05). */
		xfadeSecs?: number;
		/** One of EASING_IDS ("linear" | "ease-in-out" | "ease-out" | "back"). */
		easing?: string;
	};
	/** Per-field visibility inside the Produk Info block. Unset/false = shown. */
	productInfoHidden?: {
		headline?: boolean;
		description?: boolean;
		price?: boolean;
	};
	layoutOrder?: LayoutItemId[];
	/** How many Card items overlay the product photo (not the footer bar). Unset = items before first Produk Info / CTA. Logo/badge/image always overlay when in Card. */
	cardTopCount?: number;
	copyStyles?: Partial<Record<string, CopyStyle>>;
}

export interface ProductItemData {
	id: string;
	headline: string;
	description: string;
	image?: string;
	/** Raw numeric amount in the document's `currency` (see TemplateElementLayout.currency). Unset = no price shown. */
	price?: number;
	badge?: ProductBadge;
	/** Relative hold on the timeline. Unset = 1 (equal share). */
	holdWeight?: number;
	/** Seconds of shuffle/xfade after this product (loop includes last → first). Unset = 0.4s. */
	transitionSec?: number;
	/** @deprecated migrated into badge */
	isHighlighted?: boolean;
}

export interface TemplateProps {
	templateId?: string;
	aspectRatio: AspectRatioType;
	products?: ProductItemData[];
	layoutConfig?: TemplateElementLayout;
	backgroundStyle?: React.CSSProperties;
	currentTimeSec?: number;
	durationSec?: number;
	isPlaying?: boolean;
	highlightedCopyId?: string | null;
	onUpdateLayout?: (patch: Partial<TemplateElementLayout>) => void;
	onUpdateProduct?: (id: string, patch: Partial<ProductItemData>) => void;
	onSelect?: (id: CopyItemId | null) => void;
}

/**
 * Colocated defaults owned by one catalog template. Keep these values outside
 * the lazy renderer module so the registry can apply them without loading the
 * component bundle.
 */
export interface TemplateDefaults {
	slots: Partial<Record<BuiltinLayoutId, CanvasZone>>;
	content: Partial<Record<TemplateContentField, string>>;
	look: Pick<
		TemplateElementLayout,
		| "copyStyles"
		| "cardPreset"
		| "zoneSpacing"
		| "zoneScale"
		| "clipartBadge"
		| "cardRect"
	>;
}

export interface TemplateMetadata {
	id: string;
	name: string;
	category: TemplateCategory;
	durationSec: number;
	description: string;
	aspectRatios: AspectRatioType[];
	tags: string[];
	Component: LazyExoticComponent<ComponentType<TemplateProps>>;
	/**
	 * This template's own default zone for each builtin item. Registry entries
	 * source this from the template's colocated `defaults.ts` so the defaults
	 * remain discoverable and are not duplicated as literals. Used by
	 * `handleSelectTemplate`
	 * (`useEditorState.ts`) to reset only the structural `slots`/`nodes` on
	 * template switch, via `applyTemplateDefaultSlots` — see that function's
	 * doc comment and the root AGENTS.md gotcha about template-switch safety.
	 */
	defaultSlots?: Partial<Record<BuiltinLayoutId, CanvasZone>>;
	/** Template-local copy placeholders; these are render defaults, not project content. */
	defaultContent?: Partial<Record<TemplateContentField, string>>;
	/**
	 * This template's own default LOOK — `copyStyles`/`cardPreset`/
	 * `zoneSpacing`/`zoneScale`/`clipartBadge`, sourced from the template's
	 * colocated `defaults.ts`. Used by
	 * `handleSelectTemplate` (`useEditorState.ts`) to reset a template's
	 * VISUAL IDENTITY to its own defaults the first time it's visited this
	 * session, instead of silently inheriting whatever the previously-active
	 * template's edits left in `copyStyles` etc — see the root AGENTS.md
	 * gotcha about per-template memory. NOT the same thing as
	 * `layout-items.ts`'s `defaultStyleConfig()` (that one is the Timeline
	 * "Reset style" button's single GLOBAL target, same for every template;
	 * this one is per-template and only applies on a template's first visit
	 * this session).
	 *
	 * Deliberately does NOT include `brandMarkMode`: it used to, and every
	 * template's first-visit-this-session default was `"text"` — switching
	 * to a template you hadn't customized yet in this session silently
	 * flipped a user-uploaded logo (`brandLogoImage`, itself correctly
	 * project-level/never reset) back to the text badge, which read as "the
	 * logo changed/disappeared" even though the uploaded file was still
	 * there (real user report). `brandMarkMode` now lives alongside
	 * `brandLogoImage` as project-level content in `useEditorState.ts` — a
	 * content-mode switch a user makes ONCE for the whole project, not a
	 * per-template style choice.
	 */
	defaultLook?: Pick<
		TemplateElementLayout,
		| "copyStyles"
		| "cardPreset"
		| "zoneSpacing"
		| "zoneScale"
		| "clipartBadge"
		| "cardRect"
	>;
}
