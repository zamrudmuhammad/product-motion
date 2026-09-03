import { StudioSidebar } from "./common/StudioSidebar";
import { CanvasPanel } from "./editor/CanvasPanel";
import { LeftPanel } from "./editor/LeftPanel";
import { RightPanel } from "./editor/RightPanel";
import { TimelinePanel } from "./editor/TimelinePanel";
import { FeedbackView } from "./feedback/FeedbackView";
import { OverviewView } from "./overview/OverviewView";
import { ProjectsView } from "./projects/ProjectsView";
import { StudioHeaderRight, StudioHeaderUndoRedo } from "./StudioHeader";
import { useStudioState } from "./useStudioState";

export function StudioPage() {
	const {
		activeTab,
		activeTemplateId,
		products,
		layoutConfig,
		backgroundStyle,
		baseBackground,
		backgroundShader,
		highlightedCopyId,
		currentTimeSec,
		isPlaying,
		previewFps,
		durationSec,
		aspectRatio,
		canUndo,
		canRedo,
		displayTab,
		fadeState,
		undo,
		redo,
		commitHistory,
		handleSelectTab,
		handleSelectTemplate,
		handleUpdateProduct,
		handleAddProduct,
		handleDeleteProduct,
		handleReorderProducts,
		handleResetProducts,
		handleUpdateLayout,
		handleBackgroundChange,
		handleBaseBackgroundChange,
		handleBackgroundShaderChange,
		handleAspectRatioChange,
		handleTogglePlay,
		handleSeek,
		handlePreviewFpsChange,
		handleDurationChange,
		handleReplaceProducts,
		handleHighlightCopy,
	} = useStudioState();

	return (
		<div className="flex h-[calc(100vh-3.5rem)] flex-col overflow-hidden bg-[#eeeeee]">
			<StudioHeaderUndoRedo
				canUndo={canUndo}
				canRedo={canRedo}
				onUndo={undo}
				onRedo={redo}
			/>
			<StudioHeaderRight
				value={aspectRatio}
				onChange={handleAspectRatioChange}
			/>
			<StudioSidebar activeTab={activeTab} onSelectTab={handleSelectTab} />
			<div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-hidden p-3 pb-[1.375rem]">
				<div
					className={`flex min-h-0 flex-1 overflow-hidden transition-[opacity,transform] duration-150 ease-out ${
						fadeState === "in"
							? "opacity-100 translate-y-0 scale-100"
							: "pointer-events-none opacity-0 translate-y-1 scale-[0.995]"
					}`}
				>
					{displayTab === "editor" ? (
						<div className="flex min-h-0 flex-1 gap-2.5 overflow-hidden pl-2.5">
							<LeftPanel
								products={products}
								onUpdateProduct={handleUpdateProduct}
								onAddProduct={handleAddProduct}
								onDeleteProduct={handleDeleteProduct}
								onReorderProducts={handleReorderProducts}
								onResetProducts={handleResetProducts}
								selectedTemplateId={activeTemplateId}
								onSelectTemplate={handleSelectTemplate}
							/>
							<CanvasPanel
								activeTemplateId={activeTemplateId}
								products={products}
								layoutConfig={layoutConfig}
								backgroundStyle={backgroundStyle}
								baseBackground={baseBackground}
								backgroundShader={backgroundShader}
								currentTimeSec={currentTimeSec}
								durationSec={durationSec}
								isPlaying={isPlaying}
								onTogglePlay={handleTogglePlay}
								highlightedCopyId={highlightedCopyId}
								aspectRatio={aspectRatio}
								onUpdateLayout={handleUpdateLayout}
								onUpdateProduct={handleUpdateProduct}
								onSelect={handleHighlightCopy}
							/>
							<RightPanel
								layoutConfig={layoutConfig}
								onUpdateLayout={handleUpdateLayout}
								products={products}
								onUpdateProduct={handleUpdateProduct}
								onHighlightCopy={handleHighlightCopy}
								onBackgroundChange={handleBackgroundChange}
								onBaseBackgroundChange={handleBaseBackgroundChange}
								shader={backgroundShader}
								onShaderChange={handleBackgroundShaderChange}
								selectedItemId={highlightedCopyId}
							/>
						</div>
					) : (
						<div className="flex flex-1 justify-center overflow-hidden">
							<div className="flex w-full max-w-[1024px] flex-1 overflow-hidden">
								{displayTab === "overview" && <OverviewView />}
								{displayTab === "projects" && <ProjectsView />}
								{displayTab === "feedback" && <FeedbackView />}
							</div>
						</div>
					)}
				</div>

				{displayTab === "editor" && (
					<div
						className={`shrink-0 px-2.5 ${
							fadeState === "in"
								? "opacity-100"
								: "pointer-events-none opacity-0"
						}`}
					>
						<TimelinePanel
							currentTimeSec={currentTimeSec}
							durationSec={durationSec}
							previewFps={previewFps}
							onPreviewFpsChange={handlePreviewFpsChange}
							onDurationChange={handleDurationChange}
							onSeek={handleSeek}
							layoutConfig={layoutConfig}
							onUpdateLayout={handleUpdateLayout}
							products={products}
							onUpdateProduct={handleUpdateProduct}
							onReplaceProducts={handleReplaceProducts}
							onHoldDragStart={commitHistory}
							onHighlightCopy={handleHighlightCopy}
						/>
					</div>
				)}
			</div>
		</div>
	);
}
