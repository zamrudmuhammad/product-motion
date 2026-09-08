import type { ReactNode } from "react";
import {
	CanvasItem,
	PlaceColumns,
	PlaceLanes,
	type useCanvasLayoutDrag,
	useElementHeight,
	ZONE_OVERLAY_BUDGET_PCT,
	zoneScaleStyle,
	zoneTone,
} from "../canvas-engine";
import type {
	LayoutItemId,
	ProductItemData,
	TemplateElementLayout,
	TemplateProps,
} from "../types";
import { MediaZoneItem } from "./MediaZoneItem";
import type { MediaItemContext } from "./types";

type CanvasDragState = ReturnType<typeof useCanvasLayoutDrag>;

/**
 * Shared scaffold for card templates — everything that is identical between
 * them and must stay in sync: the root pointer handlers (click-to-deselect
 * + drag plumbing), the cursor-style injection, and the header/footer zones
 * (lanes, drag labels, items rendered via MediaZoneItem). A template calls
 * this ONCE and passes only its own product_card body as `children`
 * (cardZoneClassName tweaks the zone's vertical padding, e.g. Filmstrip's
 * py-1). Keep zone geometry here instead of copy-pasting it into new
 * templates — see TEMPLATE_ENGINE.md.
 */
export function TemplateCardChrome({
	canvas,
	layout,
	products,
	mediaCtx,
	headerItemIds,
	footerItemIds,
	onUpdateLayout,
	onUpdateProduct,
	onSelect,
	highlightedCopyId,
	cardZoneClassName = "py-2",
	children,
}: {
	canvas: CanvasDragState;
	layout: TemplateElementLayout;
	products: ProductItemData[];
	mediaCtx: MediaItemContext;
	headerItemIds: LayoutItemId[];
	footerItemIds: LayoutItemId[];
	onUpdateLayout?: TemplateProps["onUpdateLayout"];
	onUpdateProduct?: TemplateProps["onUpdateProduct"];
	onSelect?: TemplateProps["onSelect"];
	highlightedCopyId?: TemplateProps["highlightedCopyId"];
	/** Vertical padding of the product_card zone (Filmstrip uses py-1, others py-2). */
	cardZoneClassName?: string;
	children: ReactNode;
}) {
	const zoneSpacing = layout.zoneSpacing || "compact";
	const zoneProps = {
		canvas,
		layout,
		products,
		mediaCtx,
		onUpdateLayout,
		onUpdateProduct,
		onSelect,
		highlightedCopyId,
	};
	return (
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
			className={`relative flex size-full flex-col justify-center overflow-hidden px-6 py-10 select-none ${
				zoneSpacing === "compact" ? "gap-4" : "gap-6"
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
			<ChromeZone zone="header" itemIds={headerItemIds} {...zoneProps} />
			<div
				data-canvas-zone="product_card"
				style={zoneScaleStyle(layout.zoneScale?.product_card)}
				// z-0 (not "auto") is required here even without `position` set —
				// a flex ITEM with an explicit z-index becomes its own stacking
				// context per the flexbox spec. Without this, the fan stage's
				// internal card z-index (up to ~100, for its own fan/stack order)
				// leaks out and gets compared directly against header/footer
				// siblings instead of staying contained — that's what let a card
				// visually cover a footer item despite footer being later in the
				// DOM. See TEMPLATE_ENGINE.md gotcha #16.
				className={`relative z-0 flex w-full shrink-0 items-center justify-center overflow-visible my-0 ${cardZoneClassName} ${zoneTone(Boolean(canvas.draggingId), canvas.hotZone === "product_card")}`}
			>
				{canvas.draggingId && (
					<span className="pointer-events-none absolute left-2 top-1 z-40 text-[9px] font-semibold uppercase tracking-wider text-white/50">
						Card
					</span>
				)}
				{children}
			</div>
			<ChromeZone zone="footer" itemIds={footerItemIds} {...zoneProps} />
		</div>
	);
}

function ChromeZone({
	zone,
	canvas,
	layout,
	itemIds,
	products,
	mediaCtx,
	onUpdateLayout,
	onUpdateProduct,
	onSelect,
	highlightedCopyId,
}: {
	zone: "header" | "footer";
	canvas: CanvasDragState;
	layout: TemplateElementLayout;
	itemIds: LayoutItemId[];
	products: ProductItemData[];
	mediaCtx: MediaItemContext;
	onUpdateLayout?: TemplateProps["onUpdateLayout"];
	onUpdateProduct?: TemplateProps["onUpdateProduct"];
	onSelect?: TemplateProps["onSelect"];
	highlightedCopyId?: TemplateProps["highlightedCopyId"];
}) {
	const canvasHeight = useElementHeight(canvas.rootRef);
	const budgetPx = canvasHeight
		? canvasHeight * ZONE_OVERLAY_BUDGET_PCT[zone]
		: null;
	return (
		<div
			data-canvas-zone={zone}
			style={zoneScaleStyle(layout.zoneScale?.[zone])}
			// z-10 keeps header/footer explicitly above the product_card zone's
			// own stacking context (z-0, see TemplateCardChrome above) — a card's
			// content (photo, badge, buttons) should never be able to cover a
			// header/footer item just because the fan stage uses a big internal
			// z-index for its own card-over-card order.
			className={`relative z-10 flex w-full min-h-12 shrink-0 flex-col items-stretch justify-center transition-all ${
				zone === "footer" ? "gap-1.5 pb-2" : "gap-1 pt-2"
			} ${canvas.draggingId ? "min-h-20" : ""} ${zoneTone(
				Boolean(canvas.draggingId),
				canvas.hotZone === zone,
			)}`}
		>
			<PlaceLanes
				show={Boolean(canvas.draggingId)}
				activeCols={canvas.drag.hotCols}
				lit={canvas.drag.hotPlaceTarget === zone}
				tone="light"
			/>
			{canvas.draggingId && (
				<span className="pointer-events-none absolute left-2 top-1 text-[9px] font-semibold uppercase tracking-wider text-white/50">
					{zone === "header" ? "Header" : "Footer"}
				</span>
			)}
			{itemIds.length > 0 || canvas.draggingId ? (
				<PlaceColumns
					ids={itemIds}
					layout={layout}
					budgetPx={budgetPx}
					render={(id) => (
						<CanvasItem
							key={id}
							id={id}
							drag={canvas.drag}
							layout={layout}
							onUpdateLayout={onUpdateLayout}
							onUpdateProduct={onUpdateProduct}
							products={products}
							highlightedCopyId={highlightedCopyId}
							onSelect={onSelect}
						>
							<MediaZoneItem id={id} size={zone} ctx={mediaCtx} />
						</CanvasItem>
					)}
				/>
			) : null}
		</div>
	);
}
