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
 * intact), exactly like ShuffleOneTemplate — never from changing the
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

export function ArcCarouselTemplate({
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
	const committed = layoutConfig ?? DEFAULT_LAYOUT;
	const canvas = useCanvasLayoutDrag(committed, onUpdateLayout, onSelect);
	const layout = canvas.liveLayout ?? committed;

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
				className={`relative flex w-full items-center justify-center overflow-visible py-2 ${
					zoneSpacing === "compact" ? "my-0 shrink-0" : "my-auto"
				} ${zoneTone(Boolean(canvas.draggingId), canvas.hotZone === "product_card")}`}
			>
				{canvas.draggingId && (
					<span className="pointer-events-none absolute left-2 top-1 z-40 text-[9px] font-semibold uppercase tracking-wider text-white/50">
						Card
					</span>
				)}
				<div className="relative flex h-[380px] w-full items-center justify-center">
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

export default ArcCarouselTemplate;
