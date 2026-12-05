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
import type {
	AspectRatioType,
	TemplateElementLayout,
	TemplateProps,
} from "../../types";
import { arcCarouselDefaults } from "./arc-carousel/defaults";

const DEFAULT_PRODUCTS = SAMPLE_PRODUCTS.slice(0, 5);

const DEFAULT_LAYOUT: TemplateElementLayout = {
	slots: { ...arcCarouselDefaults.slots },
	clipartBadge: arcCarouselDefaults.look.clipartBadge,
	customTitleText: arcCarouselDefaults.content.title,
	customBrandText: "COMPLEX",
	ctaText: "Shop Now",
	brandLogoImage: DEFAULT_BRAND_LOGO_SRC,
	brandMarkMode: "logo",
	cardPreset: arcCarouselDefaults.look.cardPreset,
};

/**
 * Card box size — responsive per aspect ratio. The canvas base is always
 * 720px tall; base width derives from the ratio (9:16 → 405, 4:5 → 576,
 * 1:1 → 720, 16:9 → 1280, 21:9 → 1680, minus 48px root padding).
 * A single fixed width (e.g. 221px) is 54% of a portrait canvas but only
 * 17% of a landscape one — that was the portrait blowout. So each ratio
 * gets its own card width + spacing, tuned so adjacent card centers land
 * exactly `cardWidth + gap` apart (real visible gap, never overlap).
 * Size variation across arc positions comes from `scale()` in the
 * transform (paint-time, keeps ProductCardShell's internal layout
 * intact), exactly like ShuffleOneCardPack — never from changing the
 * box's own width.
 */
interface ArcLayout {
	/** Sudut antar kartu bertetangga (derajat). */
	spreadDeg: number;
	/** Radius busur tempat titik tengah kartu berputar (px). */
	radiusPx: number;
	/** Jumlah kartu di satu sisi yang masih ditampilkan. */
	maxDiff: number;
	/** Faktor skala kartu untuk ratio ini (1 = ukuran sumber). */
	cardScale: number;
	/** Faktor turunnya kartu di sisi (0 = datar, 1 = full lingkaran). */
	yDropFactor: number;
	/** Penurunan skala per satuan jarak dari tengah. */
	scaleDecay: number;
	/** Penurunan opacity per satuan jarak dari tengah. */
	opacityDecay: number;
	/** Penurunan brightness per satuan jarak dari tengah. */
	brightnessDecay: number;
}

/** Ukuran sumber kartu sebelum di-scale per ratio. */
const BASE_CARD_WIDTH = 180;

/**
 * 2D photo fan arc carousel.
 *
 * Cards sit on a single circular arc (center highest, sides falling down)
 * and each card is rotated by exactly the arc tangent angle. No 3D
 * perspective tricks, no forced edge nudges: the motion is a plain
 * `translate(x, y) rotate(θ)` along the arc. One source card
 * (`BASE_CARD_WIDTH`) is sized as `BASE_CARD_WIDTH × cardScale` per
 * ratio, so the card architecture stays the same across all aspect
 * ratios and the text is never stretched by a transform. All cards keep
 * the exact same size; only opacity/brightness dip slightly on the sides
 * for depth.
 */

function arcGeometryFor(aspectRatio: AspectRatioType): ArcLayout {
	switch (aspectRatio) {
		case "9:16":
			return {
				spreadDeg: 30,
				radiusPx: 550,
				maxDiff: 1,
				cardScale: 1.2,
				yDropFactor: 1,
				scaleDecay: 0,
				opacityDecay: 0.1,
				brightnessDecay: 0.04,
			};
		case "4:5":
			return {
				spreadDeg: 28,
				radiusPx: 610,
				maxDiff: 1,
				cardScale: 1.25,
				yDropFactor: 1,
				scaleDecay: 0,
				opacityDecay: 0.08,
				brightnessDecay: 0.03,
			};
		case "1:1":
			return {
				spreadDeg: 26,
				radiusPx: 640,
				maxDiff: 1,
				cardScale: 1.25,
				yDropFactor: 1,
				scaleDecay: 0,
				opacityDecay: 0.08,
				brightnessDecay: 0.03,
			};
		case "21:9":
			return {
				spreadDeg: 14,
				radiusPx: 1100,
				maxDiff: 2,
				cardScale: 1.05,
				yDropFactor: 1,
				scaleDecay: 0,
				opacityDecay: 0.08,
				brightnessDecay: 0.03,
			};
		default:
			return {
				spreadDeg: 14,
				radiusPx: 1000,
				maxDiff: 2,
				cardScale: 1,
				yDropFactor: 1,
				scaleDecay: 0,
				opacityDecay: 0.12,
				brightnessDecay: 0.04,
			};
	}
}

export function ArcCarouselCardPack({
	aspectRatio,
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

	const {
		spreadDeg,
		radiusPx,
		maxDiff,
		cardScale,
		yDropFactor,
		scaleDecay,
		opacityDecay,
		brightnessDecay,
	} = arcGeometryFor(aspectRatio);
	const spreadRad = (spreadDeg * Math.PI) / 180;
	// Wrapper only needs to fit the CENTER card's own content height — side
	// cards dropping further down the arc (yDropPx) still render fine beyond
	// this box since every ancestor up to CanvasPreview keeps overflow-visible;
	// a taller fixed box here just adds dead flex-layout space that pushes
	// header/footer apart for no visual reason. useFanStageHeight measures
	// the [data-canvas-center] card's real height for us — see fan-stage.ts.
	const cardWidthPx = BASE_CARD_WIDTH * cardScale;
	const fallbackHeightPx = Math.round((cardWidthPx * 4) / 3 + 72);
	const { stageRef, height: stageHeight } = useFanStageHeight(fallbackHeightPx);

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
				className="relative flex w-full items-center justify-center"
				style={{ height: stageHeight }}
			>
				{activeProducts.map((item, idx) => {
					let diff = (idx - smoothProgress) % total;
					if (diff < -total / 2) diff += total;
					if (diff > total / 2) diff -= total;

					const distance = Math.abs(diff);
					// Cull far cards (with a small hysteresis so the outgoing
					// card can animate out instead of popping).
					if (distance > maxDiff + 0.6) return null;

					const isCenter = distance < 0.25;

					// True photo fan: card center lies on one circle and the
					// card is rotated exactly by the arc tangent angle.
					const angleRad = diff * spreadRad;
					const rotateDeg = angleRad * (180 / Math.PI);
					const xPx = Math.sin(angleRad) * radiusPx;
					const yDropPx = radiusPx * (1 - Math.cos(angleRad)) * yDropFactor;
					const scale = 1 - Math.min(distance * scaleDecay, 0.25);
					const opacity = 1 - Math.min(distance * opacityDecay, 0.45);
					const brightness = 1 - Math.min(distance * brightnessDecay, 0.15);
					const zIndex = Math.round(100 - distance * 15);

					return (
						<div
							key={item.id}
							data-canvas-center={isCenter ? "" : undefined}
							className={`absolute top-1/2 left-1/2 overflow-visible rounded-2xl will-change-transform ${isCenter ? "" : "pointer-events-none"}`}
							style={{
								width: BASE_CARD_WIDTH * cardScale,
								transform: `translate(-50%, -50%) translate(${xPx}px, ${yDropPx}px) rotate(${rotateDeg}deg) scale(${scale})`,
								opacity,
								zIndex,
								filter: isCenter
									? "drop-shadow(0 20px 30px rgba(0,0,0,0.2))"
									: `brightness(${Math.max(0.75, brightness)}) drop-shadow(0 10px 20px rgba(0,0,0,0.1))`,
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

export default ArcCarouselCardPack;
