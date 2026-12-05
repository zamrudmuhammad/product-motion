import {
	CardPackChrome,
	type MediaItemContext,
	ProductCardShell,
} from "../../canvas-elements";
import { useCanvasLayoutDrag, visibleZoneItems } from "../../canvas-engine";
import { resolveTemplateContent } from "../../content";
import { SAMPLE_PRODUCTS } from "../../data/sample-products";
import {
	shouldShowBrandLogo,
	visibleFreeItems,
} from "../../layout/layout-items";
import { TEMPLATE_REGISTRY } from "../../registry";
import { DEFAULT_BRAND_LOGO_SRC } from "../../styling/brand-logo";
import { resolveEasing } from "../../timeline/motion";
import { productSlotAt } from "../../timeline/product-timing";
import type {
	ProductItemData,
	TemplateElementLayout,
	TemplateProps,
} from "../../types";
import { filmstripDefaults } from "./filmstrip/defaults";

const DEFAULT_PRODUCTS = SAMPLE_PRODUCTS.slice(0, 5);

const DEFAULT_LAYOUT: TemplateElementLayout = {
	slots: { ...filmstripDefaults.slots },
	clipartBadge: filmstripDefaults.look.clipartBadge,
	customTitleText: filmstripDefaults.content.title,
	customBrandText: "COMPLEX",
	ctaText: "Shop Now",
	brandLogoImage: DEFAULT_BRAND_LOGO_SRC,
	brandMarkMode: "logo",
	cardPreset: filmstripDefaults.look.cardPreset,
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

/** Next-up thumbnail rail (top-left of the photo well). */
const THUMB_SIZE_PX = 34;
const THUMB_GAP_PX = 8;
const THUMB_MAX = 5;

/**
 * Single hero card whose PHOTO slides horizontally while the card frame,
 * info bar, and next-up thumbnail rail stay put — a filmstrip window.
 * The strip is `activeProducts + clone of the first product` so the
 * last→first wrap slides in the same direction instead of jumping back.
 * Each slide sits at `translateX((smoothProgress − i) × 100%)`: as the
 * active progress advances, the outgoing photo exits right and the next
 * one enters from the left. Off-window slides are culled.
 */
export function FilmstripCardPack({
	products = DEFAULT_PRODUCTS,
	templateId,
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

	const slot = productSlotAt(activeProducts, durationSec || 6, currentTimeSec, {
		defaultXfadeSecs: layoutConfig?.cardTransition?.xfadeSecs,
	});
	const currentStep = slot.index;
	const easing = resolveEasing(layoutConfig?.cardTransition?.easing);
	const stepOffset = slot.phase === "xfade" ? easing(slot.localT) : 0;
	const smoothProgress = (currentStep + stepOffset) % total;

	const titleText = resolveTemplateContent({
		value: layoutConfig?.customTitleText,
		origin: layoutConfig?.contentOrigins?.title,
		templateDefault: templateId
			? TEMPLATE_REGISTRY[templateId]?.defaultContent?.title
			: undefined,
		fallback: "Headline",
	});
	const brandText = resolveTemplateContent({
		value: layoutConfig?.customBrandText,
		origin: layoutConfig?.contentOrigins?.brand,
		templateDefault: templateId
			? TEMPLATE_REGISTRY[templateId]?.defaultContent?.brand
			: undefined,
		fallback: "COMPLEX",
	});
	const ctaText = resolveTemplateContent({
		value: layoutConfig?.ctaText,
		origin: layoutConfig?.contentOrigins?.cta,
		templateDefault: templateId
			? TEMPLATE_REGISTRY[templateId]?.defaultContent?.cta
			: undefined,
		fallback: "Shop Now",
	});
	const brandLogoImage = layoutConfig?.brandLogoImage;
	const showBrandLogo = layoutConfig
		? shouldShowBrandLogo(layoutConfig)
		: false;
	const freeItems = visibleFreeItems(layout);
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
				// 112 (not 101): the `back` easing overshoots progress ~10%, and
				// culling at 101 would pop the outgoing card mid-bounce.
				if (Math.abs(offsetPct) > 112) return null;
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
		<CardPackChrome
			canvas={canvas}
			layout={layout}
			products={activeProducts}
			mediaCtx={mediaCtx}
			freeItemIds={freeItems.map((item) => item.id)}
			onUpdateLayout={onUpdateLayout}
			onUpdateProduct={onUpdateProduct}
			onSelect={onSelect}
			highlightedCopyId={highlightedCopyId}
		>
			<div
				// Required by useCanvasLayoutDrag: marks the card so drag
				// hit-testing can find its photo/footer regions for placement.
				data-canvas-center=""
				// Fills the Card's own box (`cardRect.widthPct`, via
				// CardPackChrome's wrapper) instead of a fixed px width
				// computed from a hardcoded canvas-height assumption — that
				// fixed-width math predates the free-position `cardRect` system
				// and overflowed past the wrapper whenever the two disagreed
				// (visible as the card's right edge getting cut off).
				className="relative flex w-full items-center justify-center"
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
		</CardPackChrome>
	);
}

export default FilmstripCardPack;
