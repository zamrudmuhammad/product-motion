import type {
	CopyItemId,
	ProductItemData,
	TemplateElementLayout,
} from "./templates-engine/types";
import { TimelineControls } from "./timeline/TimelineControls";
import { TimelineHeader } from "./timeline/TimelineHeader";
import { TimelineProductTrack } from "./timeline/TimelineProductTrack";
import { TimelineRuler } from "./timeline/TimelineRuler";
import { TimelineZoneList } from "./timeline/TimelineZoneList";
import { useTimelinePanel } from "./timeline/useTimelinePanel";
import type { PreviewFps } from "./timeline-constants";

export interface TimelinePanelProps {
	currentTimeSec: number;
	durationSec: number;
	previewFps: PreviewFps;
	onPreviewFpsChange: (fps: PreviewFps) => void;
	onDurationChange: (durationSec: number) => void;
	onSeek: (timeSec: number) => void;
	layoutConfig: TemplateElementLayout;
	onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void;
	products: ProductItemData[];
	onUpdateProduct: (id: string, patch: Partial<ProductItemData>) => void;
	onReplaceProducts: (products: ProductItemData[]) => void;
	onHoldDragStart?: () => void;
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
	onUpdateLayout,
	products,
	onUpdateProduct,
	onReplaceProducts,
	onHoldDragStart,
	onHighlightCopy,
}: TimelinePanelProps) {
	const timeline = useTimelinePanel({
		currentTimeSec,
		durationSec,
		layoutConfig,
		onUpdateLayout,
		products,
		onReplaceProducts,
		onSeek,
		onHoldDragStart,
		onHighlightCopy,
	});

	return (
		<footer
			ref={timeline.footerRef}
			className="relative flex shrink-0 flex-col overflow-hidden rounded-lg bg-card select-none"
		>
			<button
				type="button"
				aria-label="Resize timeline"
				onPointerDown={timeline.handleResizePointerDown}
				className="absolute inset-x-0 top-0 z-30 flex h-2.5 touch-none cursor-ns-resize items-center justify-center border-0 bg-transparent p-0"
			>
				<span className="h-1 w-10 rounded-full bg-border/80" />
			</button>
			<div className="flex min-h-0 items-start">
				<div
					className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
					style={{
						height: timeline.isCollapsed ? 0 : timeline.panelHeight,
						transition:
							timeline.isResizing || !timeline.hasHydrated
								? undefined
								: "height 300ms ease-out",
					}}
				>
					<div
						ref={timeline.clipRangeRef}
						className="pointer-events-none absolute inset-y-0 z-20"
						style={{ left: "17rem", right: "0.5rem" }}
					>
						<div
							className="pointer-events-auto absolute inset-x-0 top-0 z-[5] h-7 cursor-ew-resize"
							onPointerDown={timeline.handleScrubPointerDown}
						>
							<TimelineRuler durationSec={durationSec} />
						</div>
						<div
							className="absolute top-0 bottom-0 z-10"
							style={{ left: `${timeline.progressPercent}%` }}
						>
							<button
								type="button"
								aria-label="Playhead"
								onPointerDown={timeline.handleScrubPointerDown}
								className="absolute top-1 left-0 z-10 flex h-5 w-1.5 -translate-x-1/2 cursor-ew-resize items-stretch border-0 bg-transparent p-0"
							>
								<span className="block h-full w-full rounded-[1px] bg-sky-500" />
							</button>
							<div className="absolute top-6 bottom-0 left-0 w-px -translate-x-1/2 bg-sky-500" />
						</div>
					</div>

					<TimelineHeader
						addOpen={timeline.addOpen}
						setAddOpen={timeline.setAddOpen}
						addMenuRef={timeline.addMenuRef}
						productClipOnly={timeline.productClipOnly}
						setProductClipOnly={timeline.setProductClipOnly}
						addItem={timeline.addItem}
						onResetLayout={timeline.handleResetLayout}
					/>

					<div
						ref={timeline.frameRef}
						onPointerMove={timeline.handleLayoutPointerMove}
						onPointerUp={timeline.handleLayoutPointerUp}
						onPointerCancel={timeline.handleLayoutPointerUp}
						onLostPointerCapture={timeline.handleLayoutPointerUp}
						className="min-h-0 flex-1 overflow-y-auto [overflow-anchor:none]"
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
									<div className="relative h-8 min-w-0 flex-1">
										<TimelineProductTrack
											products={products}
											durationSec={durationSec}
											xfadeMenuIndex={timeline.xfadeMenuIndex}
											onXfadeMenuChange={timeline.setXfadeMenuIndex}
											handleHoldPointerDown={timeline.handleHoldPointerDown}
											applyXfadeSec={timeline.applyXfadeSec}
										/>
									</div>
								</div>
							</div>
						)}
						<div className="relative min-h-0 flex-1 flex flex-col">
							<TimelineZoneList
								layoutConfig={layoutConfig}
								products={products}
								onUpdateLayout={onUpdateLayout}
								onUpdateProduct={onUpdateProduct}
								productClipOnly={timeline.productClipOnly}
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
							{timeline.productClipOnly && (
								<div className="pointer-events-none absolute left-[17rem] right-2 top-0 bottom-2 z-10">
									<TimelineProductTrack
										products={products}
										durationSec={durationSec}
										xfadeMenuIndex={timeline.xfadeMenuIndex}
										onXfadeMenuChange={timeline.setXfadeMenuIndex}
										handleHoldPointerDown={timeline.handleHoldPointerDown}
										applyXfadeSec={timeline.applyXfadeSec}
									/>
								</div>
							)}
						</div>
					</div>
				</div>
				<TimelineControls
					isCollapsed={timeline.isCollapsed}
					setIsCollapsed={timeline.setIsCollapsed}
					durationSec={durationSec}
					onDurationChange={onDurationChange}
					previewFps={previewFps}
					onPreviewFpsChange={onPreviewFpsChange}
				/>
			</div>
		</footer>
	);
}
