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
	cardWidthPx: number;
	/** Sudut antar kartu bertetangga (derajat). Rotasi kartu = kelipatan ini: tangen lingkaran, eksak. */
	spreadDeg: number;
	/** Radius lingkaran tempat TITIK TENGAH kartu duduk (px). */
	radiusPx: number;
	maxTiltDeg: number;
	maxDiff: number;
	/** Nudge kartu paling ujung (|diff| = maxDiff): tarik x ke pusat & geser y ke bawah (px). */
	edgeInsetPx: number;
	edgeDropPx: number;
}

/**
 * Cards sit side-by-side on ONE TRUE CIRCLE (dome ∩, center highest),
 * each card's center on the circle and rotation exactly tangent — so
 * every bottom lies on the same concentric circle. No lift hack, no
 * ellipse: a single radius keeps the curve a genuine arc, not a
 * distorted bowl.
 *
 * Math: card `diff` sits at θ = diff * spreadDeg from the apex.
 * Center = (R·sinθ, R·(1−cosθ)), rotation = θ. Radius/spread are
 * chosen per ratio so neighbors just touch or overlap by a few px
 * (a fan) while the edge cards still slide down the curve.
 * Cards past the visible window are culled; survivors fade via
 * scale/opacity. Side clipping comes from the root's `overflow-hidden`.
 */
/** Extra lift for the apex card only (px, negative = up). Gaussian decays
 * fast with distance so side cards keep their true-circle positions. */
const CENTER_BOOST_PX = 6;

function arcGeometryFor(aspectRatio: AspectRatioType): ArcLayout {
	switch (aspectRatio) {
		case "9:16":
			// Canvas 405 → 3 kartu, tepi overlap 38px (kipas), drop 31px
			return {
				cardWidthPx: 184,
				spreadDeg: 17,
				radiusPx: 720,
				maxTiltDeg: 30,
				maxDiff: 1,
				edgeInsetPx: 0,
				edgeDropPx: 0,
			};
		case "4:5":
			// Canvas 576 → 3 kartu, tepi overlap 39px, drop 29px
			return {
				cardWidthPx: 200,
				spreadDeg: 15,
				radiusPx: 860,
				maxTiltDeg: 30,
				maxDiff: 1,
				edgeInsetPx: 0,
				edgeDropPx: 0,
			};
		case "1:1":
			// Canvas 720 → 5 kartu, tepi overlap 9px, drop 117px
			return {
				cardWidthPx: 212,
				spreadDeg: 13,
				radiusPx: 1160,
				maxTiltDeg: 26,
				maxDiff: 2,
				edgeInsetPx: 0,
				edgeDropPx: 0,
			};
		case "21:9":
			// Canvas 1680 → 5 kartu. Spread dinaikkan (18°) supaya lengkung
			// kebaca (tetangga turun 46px, bukan 29px) tanpa melebar.
			return {
				cardWidthPx: 232,
				spreadDeg: 18,
				radiusPx: 945,
				maxTiltDeg: 42,
				maxDiff: 2,
				edgeInsetPx: 12,
				edgeDropPx: 14,
			};
		// "16:9" (dan fallback aman untuk rasio tak dikenal)
		default:
			// Canvas 1280 → 5 kartu, tetangga turun 43px
			return {
				cardWidthPx: 224,
				spreadDeg: 18,
				radiusPx: 887,
				maxTiltDeg: 42,
				maxDiff: 2,
				edgeInsetPx: 12,
				edgeDropPx: 14,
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
		cardWidthPx,
		spreadDeg,
		radiusPx,
		maxTiltDeg,
		maxDiff,
		edgeInsetPx,
		edgeDropPx,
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

						// True-circle fan: θ from apex, center on one circle,
						// rotation exactly tangent. All bottoms land on the
						// same concentric circle — one genuine arc, apex high.
						// A gaussian boost near the apex raises ONLY the center
						// card a touch (neighbors are essentially unaffected,
						// so the ring stays a real circle) — the user asked for
						// a slightly higher peak.
						const angleRad = diff * spreadRad;
						let xPx = Math.sin(angleRad) * radiusPx;
						let yPx =
							(1 - Math.cos(angleRad)) * radiusPx -
							CENTER_BOOST_PX * Math.exp(-(distance * distance) / 0.22);
						// Edge nudge (landscape): pull the outermost cards
						// toward center, down, and curl their rotation. Applied
						// with a SMOOTHWEIGHT ramping 0 → 1 across the last
						// ~1 unit before the edge, so a card glides into the
						// extra offset as it rotates outward instead of
						// popping (the old `|diff| >= maxDiff` gate made the
						// change appear instantly → the visible jump).
						const edgeWeight = Math.min(
							1,
							Math.max(0, distance - (maxDiff - 1)),
						);
						const sign = Math.sign(diff);
						xPx -= sign * edgeInsetPx * edgeWeight;
						yPx += edgeDropPx * edgeWeight;
						const edgeExtraRotate = sign * edgeInsetPx * 0.6 * edgeWeight;
						const rotateDeg = Math.max(
							-maxTiltDeg,
							Math.min(maxTiltDeg, diff * spreadDeg + edgeExtraRotate),
						);

						const scale = 1 - Math.min(distance * 0.05, 0.16);
						const opacity = 1 - Math.min(distance * 0.15, 0.5);
						const zIndex = Math.round(100 - distance * 10);

						return (
							<div
								key={item.id}
								data-canvas-center={isCenter ? "" : undefined}
								className={`absolute top-1/2 left-1/2 overflow-visible rounded-2xl will-change-transform ${isCenter ? "" : "pointer-events-none"}`}
								style={{
									width: cardWidthPx,
									transform: `translate(-50%, -50%) translate(${xPx}px, ${yPx}px) rotate(${rotateDeg}deg) scale(${scale})`,
									opacity,
									zIndex,
									boxShadow: isCenter
										? "0 20px 45px rgba(0,0,0,0.18)"
										: "0 10px 25px rgba(0,0,0,0.1)",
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
