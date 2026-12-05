import { useState } from "react";
import { StudioSidebar } from "./common/StudioSidebar";
import {
	CanvasPanel,
	LeftPanel,
	RightPanel,
	TimelinePanel,
	useEditorState,
	usePlayback,
} from "./editor";
import { ExportDialog } from "./editor/export/ExportDialog";
import { FeedbackView } from "./feedback/FeedbackView";
import { OverviewView } from "./overview/OverviewView";
import { ProjectsView } from "./projects";
import { StudioHeaderRight, StudioHeaderUndoRedo } from "./StudioHeader";
import { useDeselectOnOutsideClick } from "./useDeselectOnOutsideClick";
import { useStudioKeyboardShortcuts } from "./useStudioKeyboardShortcuts";
import { useStudioShellTabs } from "./useStudioShellTabs";

const INITIAL_DURATION_SEC = 6;

export function StudioPage() {
	const { activeTab, displayTab, fadeState, handleSelectTab } =
		useStudioShellTabs();
	const playback = usePlayback(INITIAL_DURATION_SEC);
	const [rightTab, setRightTab] = useState<"properties" | "style" | "motion">(
		"style",
	);
	const [layersOpen, setLayersOpen] = useState(false);
	const [exportOpen, setExportOpen] = useState(false);
	const editor = useEditorState({
		applyDuration: playback.applyTemplateDuration,
	});
	useStudioKeyboardShortcuts({
		undo: editor.undo,
		redo: editor.redo,
		displayTab,
		onTogglePlay: playback.handleTogglePlay,
	});
	useDeselectOnOutsideClick({
		active: Boolean(editor.highlightedCopyId),
		onDeselect: () => editor.handleHighlightCopy(null),
	});

	return (
		<div className="flex h-[calc(100vh-3.5rem)] flex-col overflow-hidden bg-[#eeeeee]">
			<StudioHeaderUndoRedo
				canUndo={editor.canUndo}
				canRedo={editor.canRedo}
				onUndo={editor.undo}
				onRedo={editor.redo}
			/>
			<StudioHeaderRight
				value={editor.aspectRatio}
				onChange={editor.handleAspectRatioChange}
				onExport={() => setExportOpen(true)}
			/>
			<StudioSidebar activeTab={activeTab} onSelectTab={handleSelectTab} />
			<div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-hidden pt-3">
				<div
					className={`flex min-h-0 flex-1 overflow-hidden transition-[opacity,transform] duration-150 ease-out ${
						fadeState === "in"
							? "opacity-100 translate-y-0 scale-100"
							: "pointer-events-none opacity-0 translate-y-1 scale-[0.995]"
					}`}
				>
					{displayTab === "editor" ? (
						<div className="flex min-h-0 flex-1 gap-2.5 overflow-hidden pl-[1.375rem] pr-3">
							<LeftPanel
								products={editor.products}
								onUpdateProduct={editor.handleUpdateProduct}
								onAddProduct={editor.handleAddProduct}
								onDeleteProduct={editor.handleDeleteProduct}
								onReorderProducts={editor.handleReorderProducts}
								onResetProducts={editor.handleResetProducts}
								selectedTemplateId={editor.activeTemplateId}
								onSelectTemplate={editor.handleSelectTemplate}
							/>
							<CanvasPanel
								activeTemplateId={editor.activeTemplateId}
								products={editor.products}
								layoutConfig={editor.layoutConfig}
								backgroundStyle={editor.backgroundStyle}
								baseBackground={editor.baseBackground}
								backgroundShader={editor.backgroundShader}
								currentTimeSec={playback.currentTimeSec}
								durationSec={playback.durationSec}
								isPlaying={playback.isPlaying}
								onTogglePlay={playback.handleTogglePlay}
								highlightedCopyId={editor.highlightedCopyId}
								aspectRatio={editor.aspectRatio}
								onUpdateLayout={editor.handleUpdateLayout}
								onUpdateProduct={editor.handleUpdateProduct}
								onSelect={editor.handleHighlightCopy}
							/>
							<RightPanel
								layoutConfig={editor.layoutConfig}
								onUpdateLayout={editor.handleUpdateLayout}
								activeTab={rightTab}
								onActiveTabChange={setRightTab}
								layersOpen={layersOpen}
								onLayersOpenChange={setLayersOpen}
								products={editor.products}
								durationSec={playback.durationSec}
								onUpdateProduct={editor.handleUpdateProduct}
								onHighlightCopy={editor.handleHighlightCopy}
								onBackgroundChange={editor.handleBackgroundChange}
								baseBackground={editor.baseBackground}
								onBaseBackgroundChange={editor.handleBaseBackgroundChange}
								shader={editor.backgroundShader}
								onShaderChange={editor.handleBackgroundShaderChange}
								selectedItemId={editor.highlightedCopyId}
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
						className={`shrink-0 ${
							fadeState === "in"
								? "opacity-100"
								: "pointer-events-none opacity-0"
						}`}
					>
						<TimelinePanel
							activeTemplateId={editor.activeTemplateId}
							onOpenLayers={() => {
								setRightTab("properties");
								setLayersOpen(true);
							}}
							onOpenMotion={() => setRightTab("motion")}
							currentTimeSec={playback.currentTimeSec}
							durationSec={playback.durationSec}
							previewFps={playback.previewFps}
							onPreviewFpsChange={playback.handlePreviewFpsChange}
							onDurationChange={playback.handleDurationChange}
							onSeek={playback.handleSeek}
							layoutConfig={editor.layoutConfig}
							onUpdateLayout={editor.handleUpdateLayout}
							products={editor.products}
							onUpdateProduct={editor.handleUpdateProduct}
							onReplaceProducts={editor.handleReplaceProducts}
							onHoldDragStart={editor.commitHistory}
							onHighlightCopy={editor.handleHighlightCopy}
							onReorderProducts={editor.handleReorderProducts}
						/>
					</div>
				)}
			</div>
			<ExportDialog
				open={exportOpen}
				onOpenChange={setExportOpen}
				durationSec={playback.durationSec}
				currentTimeSec={playback.currentTimeSec}
				onSeek={playback.handleSeek}
				onPause={() => {
					if (playback.isPlaying) playback.handleTogglePlay();
				}}
			/>
		</div>
	);
}
