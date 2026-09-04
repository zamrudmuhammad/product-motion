import {
	ArrowsOut,
	CursorClick,
	MagnifyingGlassMinus,
	MagnifyingGlassPlus,
	Pause,
	Play,
	X,
} from "@phosphor-icons/react";
import type { CopyItemId, TemplateElementLayout } from "../templates-engine";
import { getCopyItemLabel } from "../templates-engine";

export interface PreviewToolbarProps {
	isPlaying: boolean;
	onTogglePlay?: () => void;
	currentTimeSec: number;
	durationSec: number;
	onZoomOut: () => void;
	onZoomIn: () => void;
	onResetZoom: () => void;
	highlightedCopyId?: CopyItemId | null;
	layoutConfig?: TemplateElementLayout;
	onDeselect?: () => void;
}

export function PreviewToolbar({
	isPlaying,
	onTogglePlay,
	currentTimeSec,
	durationSec,
	onZoomOut,
	onZoomIn,
	onResetZoom,
	highlightedCopyId,
	layoutConfig,
	onDeselect,
}: PreviewToolbarProps) {
	return (
		<div
			data-studio-region=""
			className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 overflow-hidden rounded-2xl bg-blue-600 px-2 py-1 text-white"
		>
			<button
				type="button"
				onClick={onTogglePlay}
				aria-label={isPlaying ? "Pause preview" : "Play preview"}
				className="flex size-6 items-center justify-center rounded-full bg-white/15 transition-colors hover:bg-white/25"
			>
				{isPlaying ? (
					<Pause className="size-3 fill-current" />
				) : (
					<Play className="size-3 fill-current ml-0.5" />
				)}
			</button>
			<span className="text-[11px] font-medium tabular-nums text-white/80">
				{currentTimeSec.toFixed(1)}s / {durationSec.toFixed(1)}s
			</span>
			<div className="h-3 w-px bg-white/20" />
			<button
				type="button"
				onClick={onZoomOut}
				aria-label="Zoom out"
				className="flex size-6 items-center justify-center rounded-full transition-colors hover:bg-white/10"
			>
				<MagnifyingGlassMinus className="size-3" />
			</button>
			<button
				type="button"
				onClick={onZoomIn}
				aria-label="Zoom in"
				className="flex size-6 items-center justify-center rounded-full transition-colors hover:bg-white/10"
			>
				<MagnifyingGlassPlus className="size-3" />
			</button>
			<button
				type="button"
				onClick={onResetZoom}
				aria-label="Reset zoom"
				className="flex size-6 items-center justify-center rounded-full transition-colors hover:bg-white/10"
			>
				<ArrowsOut className="size-3" />
			</button>
			{highlightedCopyId && layoutConfig && (
				<>
					<div className="h-3 w-px bg-white/20" />
					<button
						type="button"
						onClick={() => onDeselect?.()}
						aria-label="Deselect"
						className="-my-1 -mr-2 flex items-center gap-1 self-stretch rounded-r-2xl bg-gradient-to-l from-red-500/70 to-red-500/0 py-1 pl-2 pr-2 transition-colors hover:bg-gradient-to-l hover:from-red-500/90 hover:to-red-500/10"
					>
						<CursorClick className="size-3 shrink-0 text-white/80" />
						<span className="max-w-[110px] truncate text-[11px] font-medium">
							{getCopyItemLabel(highlightedCopyId, layoutConfig)}
						</span>
						<X className="size-3 shrink-0" weight="bold" />
					</button>
				</>
			)}
		</div>
	);
}
