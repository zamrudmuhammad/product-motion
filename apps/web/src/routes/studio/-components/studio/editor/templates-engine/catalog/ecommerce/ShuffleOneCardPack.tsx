import {
	CardPackChrome,
	type MediaItemContext,
	ProductCardShell,
} from "../../canvas-elements";
import {
	useCanvasLayoutDrag,
	useFanStageHeight,
	visibleZoneItems,
} from "../../canvas-engine";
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
import type { TemplateElementLayout, TemplateProps } from "../../types";
import { shuffleOneDefaults } from "./shuffle-one/defaults";

const DEFAULT_PRODUCTS = SAMPLE_PRODUCTS.slice(0, 3);

const DEFAULT_LAYOUT: TemplateElementLayout = {
	slots: { ...shuffleOneDefaults.slots },
	clipartBadge: shuffleOneDefaults.look.clipartBadge,
	customTitleText: shuffleOneDefaults.content.title,
	customBrandText: "COMPLEX",
	ctaText: "Shop Now",
	brandLogoImage: DEFAULT_BRAND_LOGO_SRC,
	brandMarkMode: "logo",
	cardPreset: shuffleOneDefaults.look.cardPreset,
};

export function ShuffleOneCardPack({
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
	const committed = layoutConfig ?? DEFAULT_LAYOUT;
	const canvas = useCanvasLayoutDrag(committed, onUpdateLayout, onSelect);
	const layout = canvas.liveLayout ?? committed;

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

	// All cards render absolutely-positioned (needed for the shuffle stack
	// transform), so the wrapper has zero intrinsic height on its own — it
	// used to be a guessed fixed h-[360px], which silently under/over-shot
	// the real card leaving dead space above/below. useFanStageHeight
	// measures the [data-canvas-center] card's real height for us instead —
	// see fan-stage.ts.
	const { stageRef, height: stageHeight } = useFanStageHeight(360);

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
				ref={stageRef}
				className="relative mx-auto flex w-full max-w-[270px] items-center justify-center"
				style={{ height: stageHeight }}
			>
				{activeProducts.map((item, idx) => {
					let diff = (idx - smoothProgress) % total;
					if (diff < -total / 2) diff += total;
					if (diff > total / 2) diff -= total;

					let xPercent = 0;
					let rotateDeg = 0;
					let scale = 1;
					let opacity = 1;
					let zIndex = 20;

					if (diff >= -1 && diff <= 0) {
						const ratio = -diff;
						xPercent = -44 * ratio;
						rotateDeg = -6 * ratio;
						scale = 1 - 0.12 * ratio;
						opacity = 1 - 0.28 * ratio;
						zIndex = Math.round(30 - 18 * ratio);
					} else if (diff > 0 && diff <= 1) {
						const ratio = diff;
						xPercent = 44 * ratio;
						rotateDeg = 6 * ratio;
						scale = 1 - 0.12 * ratio;
						opacity = 1 - 0.28 * ratio;
						zIndex = Math.round(30 - 14 * ratio);
					} else if (diff < -1) {
						const ratio = Math.min(1, -diff - 1);
						xPercent = -44 - 30 * ratio;
						rotateDeg = -6 - 4 * ratio;
						scale = Math.max(0.7, 0.88 - 0.15 * ratio);
						opacity = Math.max(0, 0.72 * (1 - ratio * 1.5));
						zIndex = 5;
					} else {
						const ratio = Math.min(1, diff - 1);
						xPercent = 44 + 30 * ratio;
						rotateDeg = 6 + 4 * ratio;
						scale = Math.max(0.7, 0.88 - 0.15 * ratio);
						opacity = Math.max(0, 0.72 * (1 - ratio * 1.5));
						zIndex = 5;
					}

					const isCenter = Math.abs(diff) < 0.25;

					return (
						<div
							key={item.id}
							data-canvas-center={isCenter ? "" : undefined}
							className={`absolute top-1/2 left-1/2 w-[82%] overflow-visible rounded-2xl will-change-transform ${isCenter ? "" : "pointer-events-none"}`}
							style={{
								transform: `translate(calc(-50% + ${xPercent}%), -50%) rotate(${rotateDeg}deg) scale(${scale})`,
								opacity,
								zIndex,
								boxShadow: isCenter
									? "0 20px 45px rgba(0,0,0,0.65)"
									: "0 10px 25px rgba(0,0,0,0.4)",
							}}
						>
							<ProductCardShell
								item={item}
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
								drag={
									isCenter ? canvas.drag : { ...canvas.drag, enabled: false }
								}
								onSelect={onSelect}
							/>
						</div>
					);
				})}
			</div>
		</CardPackChrome>
	);
}

export default ShuffleOneCardPack;
