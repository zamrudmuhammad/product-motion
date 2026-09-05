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
import type { TemplateElementLayout, TemplateProps } from "../../types";

const DEFAULT_PRODUCTS = SAMPLE_PRODUCTS.slice(0, 3);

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

export function ShuffleOneTemplate({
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
				<div className="relative flex h-[360px] w-full max-w-[270px] items-center justify-center">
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

export default ShuffleOneTemplate;
