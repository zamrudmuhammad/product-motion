import { CaretUp } from "@phosphor-icons/react";
import type {
	CopyItemId,
	ProductItemData,
	TemplateElementLayout,
} from "../templates-engine";
import {
	CARD_TRANSITION_PRESETS,
	holdSecs,
	resolveActiveCardPresetId,
	xfadeSecs,
} from "../templates-engine";
import { TimelineControls } from "./TimelineControls";
import { TimelineHeader } from "./TimelineHeader";
import { TimelineProductList } from "./TimelineProductList";
import { TimelineProductTrack } from "./TimelineProductTrack";
import { TimelineRuler } from "./TimelineRuler";
import { TimelineZoneList } from "./TimelineZoneList";
import type { PreviewFps } from "./timeline-constants";
import { useTimelinePanel } from "./useTimelinePanel";

export interface TimelinePanelProps {
	currentTimeSec: number;
	durationSec: number;
	previewFps: PreviewFps;
	onPreviewFpsChange: (fps: PreviewFps) => void;
	onDurationChange: (durationSec: number) => void;
	onSeek: (timeSec: number) => void;
	layoutConfig: TemplateElementLayout;
	activeTemplateId?: string;
	onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void;
	products: ProductItemData[];
	onUpdateProduct: (id: string, patch: Partial<ProductItemData>) => void;
	onReplaceProducts: (products: ProductItemData[]) => void;
	onHoldDragStart?: () => void;
	onOpenLayers?: () => void;
	onOpenMotion?: () => void;
	onReorderProducts: (products: ProductItemData[]) => void;
	onHighlightCopy?: (id: CopyItemId | null) => void;
}

export function TimelinePanel({
	currentTimeSec,
	durationSec,
	previewFps,
	onPreviewFpsChange,
	onDurationChange,
	onSeek,
	layoutConfig,
	activeTemplateId,
	onUpdateLayout,
	products,
	onUpdateProduct,
	onReplaceProducts,
	onHoldDragStart,
	onHighlightCopy,
	onOpenLayers,
	onOpenMotion,
	onReorderProducts,
}: TimelinePanelProps) {
	const activeCardPresetId = resolveActiveCardPresetId(
		layoutConfig.cardTransition,
	);
	const activeCardPresetLabel = activeCardPresetId
		? CARD_TRANSITION_PRESETS.find((p) => p.id === activeCardPresetId)?.label
		: undefined;
	const timingOverrides = {
		defaultXfadeSecs: layoutConfig?.cardTransition?.xfadeSecs,
	};
	const productHoldSecs = holdSecs(products, durationSec, timingOverrides);
	const productXfadeSecs = xfadeSecs(products, durationSec, timingOverrides);
	const timeline = useTimelinePanel({
		currentTimeSec,
		durationSec,
		layoutConfig,
		activeTemplateId,
		onUpdateLayout,
		products,
		onReplaceProducts,
		onSeek,
		onHoldDragStart,
		onHighlightCopy,
	});

	// Resize hanya mengubah tinggi footer (TimelinePanel). div content mengisi via h-full CSS;
	// kontrol durasi/FPS sekarang inline di bar toolbar atas (TimelineControls horizontal).
	return (
		<footer
			ref={timeline.footerRef}
			data-timeline="panel"
			data-studio-region=""
			style={
				timeline.isCollapsed ? undefined : { height: timeline.panelHeight }
			}
			className="relative flex shrink-0 flex-col overflow-hidden bg-card select-none"
		>
			{timeline.isCollapsed ? (
				<div className="flex w-full items-center justify-end px-2 py-1">
					<button
						type="button"
						onClick={() => timeline.setIsCollapsed(false)}
						aria-label="Buka timeline"
						aria-expanded={false}
						className="inline-flex h-6 w-auto items-center justify-center gap-0.5 rounded-md border border-border/60 bg-muted/50 px-2 text-[10px] font-semibold tabular-nums text-foreground outline-none hover:bg-muted"
					>
						<CaretUp className="size-2.5 text-muted-foreground" />
					</button>
				</div>
			) : (
				<>
					<button
						type="button"
						data-timeline="resize-handle"
						aria-label="Resize timeline"
						onPointerDown={timeline.handleResizePointerDown}
						className="absolute inset-x-0 top-0 z-30 flex h-2.5 touch-none cursor-ns-resize items-center justify-center border-0 bg-transparent p-0"
					>
						<span className="h-1 w-10 rounded-full bg-border/80" />
					</button>
					<div className="flex h-full min-h-0 flex-col items-stretch">
						<div
							data-timeline="content"
							className="relative flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
						>
							{(() => {
								const clipLeft = timeline.productClipOnly ? "0.75rem" : "17rem";
								return (
									<>
										<div className="flex h-9 shrink-0 items-center justify-between gap-2 px-3 pt-2 pb-0.5">
											<TimelineHeader
												addOpen={timeline.addOpen}
												setAddOpen={timeline.setAddOpen}
												addMenuRef={timeline.addMenuRef}
												productClipOnly={timeline.productClipOnly}
												addItem={timeline.addItem}
												onResetStyle={timeline.handleResetStyle}
												onResetText={timeline.handleResetText}
												onResetItems={timeline.handleResetLayout}
												onResetClipDuration={timeline.handleResetClipDuration}
												onOpenLayers={onOpenLayers}
												activeCardPresetLabel={activeCardPresetLabel}
												onOpenMotion={onOpenMotion}
											/>
											<TimelineControls
												isCollapsed={false}
												setIsCollapsed={timeline.setIsCollapsed}
												durationSec={durationSec}
												onDurationChange={onDurationChange}
												previewFps={previewFps}
												onPreviewFpsChange={onPreviewFpsChange}
												productClipOnly={timeline.productClipOnly}
												setProductClipOnly={timeline.setProductClipOnly}
											/>
										</div>
										{/* Ruler row: own full-width row below the toolbar —
										    also the x-mapping ref (clipRangeRef) for seek and
										    drag math. */}
										<div
											ref={timeline.clipRangeRef}
											data-timeline="track"
											className="pointer-events-auto relative h-7 shrink-0 cursor-ew-resize"
											style={{
												marginLeft: clipLeft,
												marginRight: "0.5rem",
											}}
											onPointerDown={timeline.handleScrubPointerDown}
										>
											<TimelineRuler durationSec={durationSec} />
											<button
												type="button"
												aria-label="Playhead"
												onPointerDown={timeline.handleScrubPointerDown}
												className="absolute top-0 bottom-0 left-0 z-10 w-4 -translate-x-1/2 cursor-ew-resize border-0 bg-transparent p-0"
												style={{ left: `${timeline.progressPercent}%` }}
											>
												{/* Circle sits at the row's vertical center
												    (level with the ruler labels); the line runs
												    from there down to the row's bottom edge and
												    continues via the separate through-tracks line
												    below. */}
												<span className="-translate-x-1/2 -translate-y-1/2 absolute top-1/2 left-1/2 size-2.5 rounded-full bg-blue-600" />
												<span className="-translate-x-1/2 absolute top-1/2 bottom-0 left-1/2 w-0.5 bg-blue-600" />
											</button>
										</div>
										{/* Playhead line through the tracks, aligned to the
										    ruler's x-range (toolbar 2rem + ruler 1.75rem). */}
										<div
											aria-hidden
											className="pointer-events-none absolute top-[3.75rem] bottom-0 z-10"
											style={{ left: clipLeft, right: "0.5rem" }}
										>
											<div
												className="absolute top-0 bottom-0 w-0.5 -translate-x-1/2 bg-blue-600"
												style={{ left: `${timeline.progressPercent}%` }}
											/>
										</div>
									</>
								);
							})()}

							<div
								ref={timeline.frameRef}
								data-timeline="zones-scroll"
								onPointerMove={timeline.handleLayoutPointerMove}
								onPointerUp={timeline.handleLayoutPointerUp}
								onPointerCancel={timeline.handleLayoutPointerUp}
								onLostPointerCapture={timeline.handleLayoutPointerUp}
								className="relative min-h-0 min-w-0 flex-1 flex-col overflow-y-auto [overflow-anchor:none]"
							>
								{!timeline.productClipOnly && (
									<div className="relative mx-2 mb-1.5 flex overflow-hidden rounded-lg border border-border/50">
										<div className="flex w-14 shrink-0 items-center justify-center border-r border-border/40 bg-muted/50 px-0.5 py-1">
											<span className="text-center text-[8px] font-semibold uppercase leading-tight tracking-wide text-muted-foreground">
												Produk
											</span>
										</div>
										<div className="flex min-w-0 flex-1">
											<div className="w-52 shrink-0 border-r border-border/30" />
											<div className="relative h-10 min-w-0 flex-1">
												<TimelineProductTrack
													products={products}
													durationSec={durationSec}
													defaultXfadeSecs={
														layoutConfig?.cardTransition?.xfadeSecs
													}
													xfadeMenuIndex={timeline.xfadeMenuIndex}
													onXfadeMenuChange={timeline.setXfadeMenuIndex}
													handleHoldPointerDown={timeline.handleHoldPointerDown}
													applyXfadeSec={timeline.applyXfadeSec}
													applyGlobalXfade={timeline.applyGlobalXfade}
												/>
											</div>
										</div>
									</div>
								)}
								{/* productClipOnly: zone rows are not mounted at all
								    (the floating clip strip is the only track). */}
								{!timeline.productClipOnly && (
									<TimelineZoneList
										layoutConfig={layoutConfig}
										products={products}
										onUpdateLayout={onUpdateLayout}
										onUpdateProduct={onUpdateProduct}
										selectedId={timeline.selectedId}
										draggedLayoutItem={timeline.draggedLayoutItem}
										openCopyId={timeline.openCopyId}
										openExtraId={timeline.openExtraId}
										durationSec={durationSec}
										onSeek={onSeek}
										clipRangeRef={timeline.clipRangeRef}
										onSelectItem={timeline.selectTimelineItem}
										onToggleCopy={timeline.toggleCopy}
										onToggleExtra={timeline.toggleExtra}
										onHideLayoutItem={timeline.hideLayoutItem}
										onDeleteItem={timeline.deleteItem}
										onLayoutPointerDown={timeline.handleLayoutPointerDown}
										onFocusCopy={timeline.handleFocusCopy}
									/>
								)}
								{timeline.productClipOnly && (
									<div
										className="pointer-events-none absolute left-3 right-[0.5rem]"
										style={timeline.productClipRect ?? { top: 0, height: 0 }}
									>
										{/* Clip strip: fixed height so blocks match the normal
										    mode row instead of stretching over the zone rows. */}
										{/* View 2: plain reorderable product list, with a
										    second row showing per-product hold/transition
										    seconds (see AGENTS.md "Studio timeline &
										    editor-state gotchas"). */}
										<div className="relative h-14">
											<TimelineProductList
												products={products}
												onReorderProducts={onReorderProducts}
												onUpdateProduct={onUpdateProduct}
												holdSecs={productHoldSecs}
												xfadeSecs={productXfadeSecs}
											/>
										</div>
									</div>
								)}
							</div>
						</div>
					</div>
				</>
			)}
		</footer>
	);
}
