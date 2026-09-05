import {
	type MediaItemContext,
	MediaZoneItem,
	ProductCardShell,
} from "../../canvas-elements";
import {
	CanvasItem,
	PlaceColumns,
	PlaceLanes,
	useCanvasLayoutDrag,
	visibleZoneItems,
	zoneScaleStyle,
	zoneTone,
} from "../../canvas-engine";
import { SAMPLE_PRODUCTS } from "../../data/sample-products";
import { shouldShowBrandLogo } from "../../layout/layout-items";
import { easeInOutCubic } from "../../timeline/motion";
import { productSlotAt } from "../../timeline/product-timing";
import type {
	AspectRatioType,
	ProductItemData,
	TemplateElementLayout,
	TemplateProps,
} from "../../types";

const DEFAULT_PRODUCTS = SAMPLE_PRODUCTS.slice(0, 5);

const DEFAULT_LAYOUT: TemplateElementLayout = {
	slots: {
		title: "header",
		logo: "footer",
		product_info: "product_card",
		clipart_badge: "product_card",
		cta: "product_card",
	},
	clipartBadge: "none",
	customTitleText: "Headline",
	customBrandText: "COMPLEX",
	ctaText: "Shop Now",
	brandMarkMode: "text",
	cardPreset: "full_image",
	copyStyles: {
		// Centered info bar + CTA by default (user decision). Grid placement
		// comes from placement/colSpan: product_info spans the full row with
		// centered text, CTA sits alone in the middle column.
		product_headline: { align: "center", placement: "center", colSpan: 3 },
		cta: { align: "center", placement: "center", colSpan: 1 },
	},
};

/**
 * Filmstrip's identity: centered info bar + CTA. Saved documents carry their
 * own `copyStyles`, so the defaults above only apply to brand-new docs —
 * this merges the centered defaults per field into ANY layout, while every
 * value the user explicitly set wins over the default.
 */
function withCenteredCopyDefaults(
	layout: TemplateElementLayout,
): TemplateElementLayout {
	const styles = layout.copyStyles ?? {};
	return {
		...layout,
		copyStyles: {
			...styles,
			product_headline: {
				align: "center",
				placement: "center",
				colSpan: 3,
				...styles.product_headline,
			},
			cta: {
				align: "center",
				placement: "center",
				colSpan: 1,
				...styles.cta,
			},
		},
	};
}

/**
 * Card box size — the card FILLS the canvas width minus the root padding
 * and a small edge gap on each side (user decision), capped by the canvas
 * height (shell is `aspect-[3/4]`, so width × 4/3 + header/footer zones
 * must fit in 720px). The box gets its REAL width — never a
 * `transform: scale()` — so text renders at the same size as every other
 * template (see TEMPLATE_ENGINE.md gotcha #1).
 */
const CANVAS_HEIGHT_PX = 720;
/** Root p-6 = 24px per side. */
const ROOT_PADDING_PX = 48;
/** Small gap kept between the card edge and the canvas edge. */
const CARD_EDGE_GAP_PX = 8;
/**
 * Vertical overhead around the card: header zone (min-h-12 + pt-2),
 * footer zone (min-h-12 + pb-2), product_card py-1, and two flex gaps.
 */
const CARD_OVERHEAD_HEIGHT_PX = 152;

/** Next-up thumbnail rail (top-left of the photo well). */
const THUMB_SIZE_PX = 34;
const THUMB_GAP_PX = 8;
const THUMB_MAX = 5;

function canvasWidthFor(aspectRatio: AspectRatioType): number {
	const [w, h] = aspectRatio.split(":").map(Number);
	return (CANVAS_HEIGHT_PX * w) / h;
}

function cardWidthFor(aspectRatio: AspectRatioType): number {
	// Measured from the full canvas width — the card intentionally extends
	// past the root p-6 padding so only the small edge gap remains per side.
	const maxByCanvas = canvasWidthFor(aspectRatio) - CARD_EDGE_GAP_PX * 2;
	const maxByHeight =
		(CANVAS_HEIGHT_PX - ROOT_PADDING_PX - CARD_OVERHEAD_HEIGHT_PX) * (3 / 4);
	return Math.min(maxByCanvas, maxByHeight);
}

/**
 * Single hero card whose PHOTO slides horizontally while the card frame,
 * info bar, and next-up thumbnail rail stay put — a filmstrip window.
 * The strip is `activeProducts + clone of the first product` so the
 * last→first wrap slides in the same direction instead of jumping back.
 * Each slide sits at `translateX((smoothProgress − i) × 100%)`: as the
 * active progress advances, the outgoing photo exits right and the next
 * one enters from the left. Off-window slides are culled.
 */
export function FilmstripTemplate({
	aspectRatio,
	products = DEFAULT_PRODUCTS,
	layoutConfig = DEFAULT_LAYOUT,
	currentTimeSec = 0,
	durationSec = 6,
	highlightedCopyId = null,
	onUpdateLayout,
	onUpdateProduct,
	onSelect,
}: TemplateProps) {
	const activeProducts =
		products && products.length > 0 ? products : DEFAULT_PRODUCTS;
	const total = activeProducts.length;
	const merged = withCenteredCopyDefaults(layoutConfig ?? DEFAULT_LAYOUT);
	const canvas = useCanvasLayoutDrag(merged, onUpdateLayout, onSelect);
	const layout = canvas.liveLayout ?? merged;

	const slot = productSlotAt(activeProducts, durationSec || 6, currentTimeSec);
	const currentStep = slot.index;
	const stepOffset = slot.phase === "xfade" ? easeInOutCubic(slot.localT) : 0;
	const smoothProgress = (currentStep + stepOffset) % total;

	const titleText = layoutConfig?.customTitleText || "Headline";
	const brandText = layoutConfig?.customBrandText || "COMPLEX";
	const ctaText = layoutConfig?.ctaText ?? "Shop Now";
	const brandLogoImage = layoutConfig?.brandLogoImage;
	const showBrandLogo = layoutConfig
		? shouldShowBrandLogo(layoutConfig)
		: false;
	const zoneSpacing = layoutConfig?.zoneSpacing || "compact";
	const headerItems = visibleZoneItems(layout, "header");
	const footerItems = visibleZoneItems(layout, "footer");
	const contentItems = visibleZoneItems(layout, "product_card");

	const currentProduct = activeProducts[currentStep % total];
	const mediaCtx: MediaItemContext = {
		titleText,
		brandText,
		ctaText,
		brandLogoImage,
		showBrandLogo,
		product: currentProduct,
		layout,
	};

	// Slides: every product plus a clone of the first at index `total` so the
	// final xfade (last → first) slides the same direction as the rest.
	const slides: { product: ProductItemData; index: number }[] = [
		...activeProducts.map((product, index) => ({ product, index })),
		...(total > 1 ? [{ product: activeProducts[0], index: total }] : []),
	];

	// Rail: every product ordered starting from the ACTIVE one, so the first
	// thumb is the live product (full opacity + bright ring) and the rest are
	// upcoming ones rendered slightly transparent.
	const thumbProducts: ProductItemData[] = [];
	for (let k = 0; k <= Math.min(THUMB_MAX, total) - 1; k++) {
		thumbProducts.push(activeProducts[(currentStep + k) % total]);
	}

	const renderPhoto = (_item: ProductItemData) => (
		<div className="absolute inset-0">
			{slides.map(({ product, index }) => {
				const offsetPct = (smoothProgress - index) * 100;
				// Only the two slides around the current progress are on-frame.
				if (Math.abs(offsetPct) > 101) return null;
				return (
					<div
						key={`${product.id}-${index}`}
						className="absolute inset-0 will-change-transform"
						style={{ transform: `translateX(${offsetPct}%)` }}
					>
						{product.image ? (
							<img
								src={product.image}
								alt={product.description}
								className="size-full object-cover"
							/>
						) : (
							<div className="flex size-full items-center justify-center bg-neutral-100 text-neutral-400">
								<span className="text-xs font-semibold">No Image</span>
							</div>
						)}
					</div>
				);
			})}
			{thumbProducts.length > 0 && (
				<div
					className="absolute top-3 left-3 z-10 flex flex-col"
					style={{ gap: THUMB_GAP_PX }}
				>
					{thumbProducts.map((product, thumbIndex) => {
						const isActive = thumbIndex === 0;
						return (
							<div
								key={product.id}
								className={`overflow-hidden rounded-md ${
									isActive
										? "ring-2 ring-white/90"
										: "ring-1 ring-black/5 opacity-60"
								}`}
								style={{ width: THUMB_SIZE_PX, height: THUMB_SIZE_PX }}
							>
								{product.image ? (
									<img
										src={product.image}
										alt=""
										className="size-full object-cover"
									/>
								) : (
									<div className="size-full bg-neutral-200" />
								)}
							</div>
						);
					})}
				</div>
			)}
		</div>
	);

	return (
		// biome-ignore lint/a11y/noStaticElementInteractions: canvas backdrop click-to-deselect, not a semantic control
		// biome-ignore lint/a11y/useKeyWithClickEvents: no keyboard-only equivalent needed — items themselves remain keyboard-selectable via CanvasItem's own role="button" handler
		<div
			ref={canvas.rootRef}
			data-canvas-root=""
			data-dragging={canvas.draggingId ? "" : undefined}
			data-resizing={canvas.drag.resizing ? "" : undefined}
			onPointerMove={canvas.onRootPointerMove}
			onPointerUp={canvas.endDrag}
			onPointerCancel={canvas.endDrag}
			onPointerDown={(event) => {
				// Checked here (not onClick) because item selection sets pointer
				// capture on this same root, which retargets the later click event
				// to the root itself — this pointerdown fires before that capture
				// affects targeting, so event.target is still the real origin.
				if (event.button !== 0) return;
				if (
					(event.target as HTMLElement).closest(
						"[data-canvas-item], [data-canvas-hit]",
					)
				)
					return;
				onSelect?.(null);
			}}
			className={`relative flex size-full flex-col overflow-hidden p-6 select-none ${
				zoneSpacing === "compact" ? "justify-center gap-4" : "justify-between"
			}`}
		>
			<style>{`
        [data-canvas-root] [data-canvas-item],
        [data-canvas-root] [data-canvas-item] * { cursor: grab !important; }
        [data-canvas-root] [data-canvas-item] [data-resize] { cursor: ew-resize !important; }
        [data-canvas-root][data-dragging],
        [data-canvas-root][data-dragging] * { cursor: grabbing !important; }
        [data-canvas-root][data-resizing],
        [data-canvas-root][data-resizing] * { cursor: ew-resize !important; }
      `}</style>
			<div
				data-canvas-zone="header"
				style={zoneScaleStyle(layout.zoneScale?.header)}
				className={`relative flex w-full min-h-12 shrink-0 flex-col items-stretch justify-center gap-1 pt-2 transition-all ${
					canvas.draggingId ? "min-h-20" : ""
				} ${zoneTone(Boolean(canvas.draggingId), canvas.hotZone === "header")}`}
			>
				<PlaceLanes
					show={Boolean(canvas.draggingId)}
					activeCols={canvas.drag.hotCols}
					lit={canvas.drag.hotPlaceTarget === "header"}
					tone="light"
				/>
				{canvas.draggingId && (
					<span className="pointer-events-none absolute left-2 top-1 text-[9px] font-semibold uppercase tracking-wider text-white/50">
						Header
					</span>
				)}
				{headerItems.length > 0 || canvas.draggingId ? (
					<PlaceColumns
						ids={headerItems.map((item) => item.id)}
						layout={layout}
						render={(id) => (
							<CanvasItem
								key={id}
								id={id}
								drag={canvas.drag}
								layout={layout}
								onUpdateLayout={onUpdateLayout}
								onUpdateProduct={onUpdateProduct}
								products={activeProducts}
								highlightedCopyId={highlightedCopyId}
								onSelect={onSelect}
							>
								<MediaZoneItem id={id} size="header" ctx={mediaCtx} />
							</CanvasItem>
						)}
					/>
				) : null}
			</div>

			<div
				data-canvas-zone="product_card"
				style={zoneScaleStyle(layout.zoneScale?.product_card)}
				className={`relative flex w-full items-center justify-center overflow-visible py-1 ${
					zoneSpacing === "compact" ? "my-0 shrink-0" : "my-auto"
				} ${zoneTone(Boolean(canvas.draggingId), canvas.hotZone === "product_card")}`}
			>
				{canvas.draggingId && (
					<span className="pointer-events-none absolute left-2 top-1 z-40 text-[9px] font-semibold uppercase tracking-wider text-white/50">
						Card
					</span>
				)}
				<div
					// Required by useCanvasLayoutDrag: marks the card so drag
					// hit-testing can find its photo/footer regions for placement.
					data-canvas-center=""
					className="relative flex items-center justify-center"
					style={{ width: cardWidthFor(aspectRatio) }}
				>
					<ProductCardShell
						item={currentProduct}
						itemIds={contentItems.map((entry) => entry.id)}
						titleText={titleText}
						brandLogoImage={brandLogoImage}
						brandText={brandText}
						ctaText={ctaText}
						layout={layout}
						highlightedCopyId={highlightedCopyId}
						onUpdateLayout={onUpdateLayout}
						onUpdateProduct={onUpdateProduct}
						products={activeProducts}
						drag={canvas.drag}
						onSelect={onSelect}
						renderPhoto={renderPhoto}
					/>
				</div>
			</div>

			<div
				data-canvas-zone="footer"
				style={zoneScaleStyle(layout.zoneScale?.footer)}
				className={`relative flex w-full min-h-12 shrink-0 flex-col items-stretch justify-center gap-1.5 pb-2 transition-all ${
					canvas.draggingId ? "min-h-20" : ""
				} ${zoneTone(Boolean(canvas.draggingId), canvas.hotZone === "footer")}`}
			>
				<PlaceLanes
					show={Boolean(canvas.draggingId)}
					activeCols={canvas.drag.hotCols}
					lit={canvas.drag.hotPlaceTarget === "footer"}
					tone="light"
				/>
				{canvas.draggingId && (
					<span className="pointer-events-none absolute left-2 top-1 text-[9px] font-semibold uppercase tracking-wider text-white/50">
						Footer
					</span>
				)}
				{footerItems.length > 0 || canvas.draggingId ? (
					<PlaceColumns
						ids={footerItems.map((item) => item.id)}
						layout={layout}
						render={(id) => (
							<CanvasItem
								key={id}
								id={id}
								drag={canvas.drag}
								layout={layout}
								onUpdateLayout={onUpdateLayout}
								onUpdateProduct={onUpdateProduct}
								products={activeProducts}
								highlightedCopyId={highlightedCopyId}
								onSelect={onSelect}
							>
								<MediaZoneItem id={id} size="footer" ctx={mediaCtx} />
							</CanvasItem>
						)}
					/>
				) : null}
			</div>
		</div>
	);
}

export default FilmstripTemplate;
