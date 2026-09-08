import { Plus } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { useRef } from "react";
import {
	type CanvasDrag,
	CanvasItem,
	PlaceColumns,
	PlaceLanes,
	useElementHeight,
} from "../canvas-engine";
import {
	getLayoutNode,
	resolveCardTopCount,
	shouldShowBrandLogo,
} from "../layout/layout-items";
import {
	adaptiveButtonFill,
	copyStyleToCss,
	formatCopyText,
	resolveCopyStyle,
} from "../styling/copy-style";
import type {
	CopyItemId,
	LayoutItemId,
	ProductItemData,
	TemplateElementLayout,
	TemplateProps,
} from "../types";
import { DEFAULT_CARD_RADIUS_PX } from "../types";
import { BackgroundToneProvider, useAdaptedColor } from "./BackgroundTone";
import { BrandMark } from "./BrandMark";
import { ClipartBadgeSlot } from "./ClipartBadge";
import { CtaChip } from "./CtaChip";
import { CustomImageNode } from "./CustomImageNode";
import { CustomTextNode } from "./CustomTextNode";
import { ProductInfoBlock } from "./ProductInfoBlock";
import type { MediaItemContext } from "./types";

/**
 * Splits card items into overlay (top) vs footer (bottom) purely by
 * `cardTopCount` — the user's manual moves are honored for EVERY item kind.
 * Defaults come from `defaultCardTopCount` (first product_info/cta index),
 * which keeps badge/logo above the photo and info/cta below it until the
 * user drags them elsewhere.
 */
export function splitCardItems(
	ids: LayoutItemId[],
	layout?: TemplateElementLayout,
) {
	const cut = resolveCardTopCount(ids, layout);
	const top: LayoutItemId[] = [];
	const bottom: LayoutItemId[] = [];
	ids.forEach((id, index) => {
		(index < cut ? top : bottom).push(id);
	});
	return { top, bottom };
}

/**
 * Its own component (not inlined in ProductCardShell) so `useAdaptedColor`
 * reads context from wherever THIS renders — overlay (luminance null) or
 * footer bar (luminance 1) — instead of ProductCardShell's own position in
 * the tree, which is always the page-level provider regardless of where
 * title ends up after a drag.
 */
function CardTitle({
	titleText,
	layout,
}: {
	titleText: string;
	layout?: TemplateElementLayout;
}) {
	const copy = resolveCopyStyle("title", layout);
	const adaptedColor = useAdaptedColor(copy.color);
	const css = copyStyleToCss({ ...copy, color: adaptedColor });
	const label = formatCopyText(titleText, copy.textCase);
	if (copy.display === "button") {
		return (
			<span
				className="inline-flex whitespace-pre-line rounded-full px-2 py-0.5"
				style={{
					...css,
					backgroundColor: adaptiveButtonFill(
						copy.backgroundColor,
						undefined,
						adaptedColor,
					),
				}}
			>
				{label}
			</span>
		);
	}
	return (
		<span
			className="max-w-full min-w-0 whitespace-pre-line break-words"
			style={css}
		>
			{label}
		</span>
	);
}

/**
 * One reusable product-card SHAPE (photo + overlay items + footer items) —
 * not a mandatory wrapper. Compose it however many times a template needs
 * (1 for a hero, N for a grid). A template whose card looks nothing like
 * photo+footer should build its own shape from CanvasItem + canvas-elements
 * renderers instead of forcing it in here.
 */
export function ProductCardShell({
	item,
	itemIds,
	titleText = "",
	brandLogoImage,
	brandText,
	ctaText,
	layout,
	highlightedCopyId = null,
	onUpdateLayout,
	onUpdateProduct,
	products,
	drag,
	onSelect,
	renderPhoto,
}: {
	item: ProductItemData;
	itemIds: LayoutItemId[];
	titleText?: string;
	brandLogoImage?: string;
	brandText?: string;
	ctaText?: string;
	layout?: TemplateElementLayout;
	highlightedCopyId?: CopyItemId | null;
	onUpdateLayout?: TemplateProps["onUpdateLayout"];
	onUpdateProduct?: TemplateProps["onUpdateProduct"];
	products?: ProductItemData[];
	drag?: CanvasDrag;
	onSelect?: (id: LayoutItemId) => void;
	/**
	 * Optional override for the photo-well contents (still clipped/rounded by
	 * the shell). Undefined = default single `<img>` — existing templates are
	 * unaffected. Used by templates whose photo animates (e.g. Filmstrip slide).
	 */
	renderPhoto?: (item: ProductItemData) => ReactNode;
}) {
	const canvasDrag: CanvasDrag = drag ?? {
		enabled: false,
		draggingId: null,
		resizing: false,
		hotZone: null,
		hotCols: [],
		hotPlaceTarget: null,
		swapTarget: null,
		swapDir: null,
		onItemPointerDown: () => {},
	};
	const wellRef = useRef<HTMLDivElement>(null);
	const wellHeight = useElementHeight(wellRef);
	const { top, bottom } = splitCardItems(itemIds, layout);
	const preset = layout?.cardPreset ?? "full_gap";
	const cover = preset !== "classic";
	/** Full gap = full-bleed crop inset by a small gap. Bare = no card background, photo clipped by the full card radius. */
	const insetPhoto = preset === "full_gap" || preset === "bare";
	/** Bare preset: the card's white background is removed — photo and footer float on the canvas. */
	const bare = preset === "bare";
	/** Gap between the inset photo and the card edge (user: thin) — keep in sync with the photo's concentric radius. */
	const PHOTO_INSET_PX = 4;
	const cardRadius = Math.max(0, layout?.cardRadius ?? DEFAULT_CARD_RADIUS_PX);
	// Concentric radius: an inner rounded box sits at (outer radius − gap).
	const photoRadius = Math.max(0, cardRadius - PHOTO_INSET_PX);
	// Full preset clips the photo to the card's top corners; the bottom is
	// square while the white footer bar (with its own bottom radius) follows.
	// Bare clips to all corners — there is no bar beneath the photo.
	const photoClipRadius = bare
		? cardRadius
		: insetPhoto
			? photoRadius
			: bottom.length > 0
				? `${cardRadius}px ${cardRadius}px 0 0`
				: cardRadius;
	const photoInset = bare ? 0 : PHOTO_INSET_PX;

	/**
	 * Everything the photo well needs, derived once from the preset flags
	 * above (the JSX below only reads this object). Presets change cropping/
	 * clipping only — never the card stack order or the overlay/footer split.
	 */
	const photoWell = cover
		? insetPhoto
			? {
					well: "relative isolate min-h-0 flex-1 overflow-visible",
					clip: "absolute z-0 overflow-hidden",
					clipStyle: { inset: photoInset, borderRadius: photoClipRadius },
					img: "size-full object-cover",
				}
			: {
					well: "relative isolate min-h-0 flex-1 overflow-visible rounded-t-2xl bg-neutral-100",
					clip: "absolute inset-0 z-0 overflow-hidden",
					clipStyle: { borderRadius: photoClipRadius },
					img: "size-full object-cover",
				}
		: {
				well: "relative isolate flex min-h-0 flex-1 items-center justify-center overflow-visible p-1",
				clip: "absolute inset-0 z-0 overflow-hidden",
				clipStyle: undefined,
				img: "size-full object-contain p-1",
			};
	const dragging = Boolean(canvasDrag.draggingId);
	const ctx: MediaItemContext = {
		titleText,
		brandText: brandText || "Logo",
		ctaText: ctaText ?? "",
		brandLogoImage,
		showBrandLogo: layout
			? shouldShowBrandLogo(layout)
			: Boolean(brandLogoImage),
		product: item,
		layout,
	};

	const renderCardItem = (id: LayoutItemId) => {
		if (id === "clipart_badge") {
			return <ClipartBadgeSlot product={item} layout={layout} />;
		}
		if (id === "title") {
			return <CardTitle titleText={titleText} layout={layout} />;
		}
		if (id === "logo") return <BrandMark ctx={ctx} size="card" />;
		if (id === "product_info") {
			return <ProductInfoBlock product={item} tone="card" layout={layout} />;
		}
		if (id === "cta") {
			return ctaText ? (
				<CtaChip text={ctaText} tone="on-card" layout={layout} />
			) : (
				<button
					type="button"
					className="flex size-5 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-black"
					aria-label="Add to cart"
				>
					<Plus className="size-3" weight="bold" />
				</button>
			);
		}
		const node = getLayoutNode(layout, id);
		if (node?.kind === "text") {
			return (
				<CustomTextNode id={id} text={node.text || ""} layout={layout} onCard />
			);
		}
		if (node?.kind === "image") {
			return <CustomImageNode src={node.imageUrl} size="card" />;
		}
		return null;
	};

	const footerItem = (id: LayoutItemId) => (
		<CanvasItem
			key={id}
			id={id}
			drag={canvasDrag}
			layout={layout}
			onUpdateLayout={onUpdateLayout}
			onUpdateProduct={onUpdateProduct}
			products={products}
			highlightedCopyId={highlightedCopyId}
			onSelect={onSelect}
		>
			{renderCardItem(id)}
		</CanvasItem>
	);

	const footerShell = bare
		? "px-3 py-2.5 text-left"
		: cover
			? "overflow-visible bg-white px-3 py-2.5 text-left"
			: "mt-2 border-t border-neutral-100 pt-2 text-left";

	const cardRoot = (
		<div
			className={`relative flex aspect-[3/4] w-full flex-col overflow-visible ${
				bare ? "" : "bg-white"
			} ${cover ? "" : "justify-between p-3"}`}
			style={{ borderRadius: cardRadius }}
		>
			{/*
        CARD STACK — do not reorder or drop z-index.
        1. Photo (z-0) fills the media well; image is clipped, overlay is not.
        2. Overlay (z-20) = splitCardItems().top — logo, badge, custom nodes ON the photo.
        3. Footer = splitCardItems().bottom — below the photo, never under it.
        Presets only change how the photo is cropped and whether the card has a
        background — not this order.
        Card overflow stays visible so edit chrome can sit above an item at the card edge.
      */}
			<div data-canvas-photo="" ref={wellRef} className={photoWell.well}>
				<div className={photoWell.clip} style={photoWell.clipStyle}>
					{renderPhoto ? (
						renderPhoto(item)
					) : item.image ? (
						<img
							src={item.image}
							alt={item.description}
							className={photoWell.img}
						/>
					) : (
						<div className="flex size-full items-center justify-center rounded-lg bg-neutral-100 text-neutral-400">
							<span className="text-xs font-semibold">No Image</span>
						</div>
					)}
				</div>
				{(dragging || top.length > 0) && (
					<div
						className={`pointer-events-none absolute z-20 min-w-0 ${
							dragging ? "inset-0 p-2" : "inset-x-2 top-2"
						}`}
					>
						<BackgroundToneProvider luminance={null}>
							<PlaceLanes
								show={dragging}
								activeCols={canvasDrag.hotCols}
								lit={canvasDrag.hotPlaceTarget === "card_photo"}
								tone="light"
							/>
							<PlaceColumns
								ids={top}
								className="pointer-events-auto"
								layout={layout}
								budgetPx={wellHeight || null}
								render={(id) => (
									<CanvasItem
										key={id}
										id={id}
										drag={canvasDrag}
										layout={layout}
										onUpdateLayout={onUpdateLayout}
										onUpdateProduct={onUpdateProduct}
										products={products}
										highlightedCopyId={highlightedCopyId}
										onSelect={onSelect}
									>
										{renderCardItem(id)}
									</CanvasItem>
								)}
							/>
						</BackgroundToneProvider>
					</div>
				)}
			</div>

			{bottom.length > 0 || dragging ? (
				<div
					data-card-footer=""
					className={`relative z-10 min-h-10 shrink-0 ${footerShell}`}
					style={
						cover && !bare
							? {
									borderBottomLeftRadius: cardRadius,
									borderBottomRightRadius: cardRadius,
								}
							: undefined
					}
				>
					<PlaceLanes
						show={dragging}
						activeCols={canvasDrag.hotCols}
						lit={canvasDrag.hotPlaceTarget === "card_footer"}
						tone="dark"
					/>
					<PlaceColumns
						ids={bottom}
						layout={layout}
						render={(id) => footerItem(id)}
					/>
				</div>
			) : (
				!cover && <div className="h-1" />
			)}
		</div>
	);
	// Bare cards float on the canvas — inherit the page luminance. Any other
	// preset puts card copy on a known white surface (bar or padded card).
	if (bare) return cardRoot;
	return (
		<BackgroundToneProvider luminance={1}>{cardRoot}</BackgroundToneProvider>
	);
}
