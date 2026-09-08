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
			className="flex items-center overflow-hidden rounded-md bg-blue-600 text-white"
			style={{
				height: 44,
				paddingLeft: 12,
				paddingRight: 12,
				paddingTop: 4,
				paddingBottom: 4,
			}}
		>
			<button
				type="button"
				onClick={onTogglePlay}
				aria-label={isPlaying ? "Pause preview" : "Play preview"}
				className="flex items-center justify-center transition-colors hover:opacity-80"
				style={{ width: 24, height: 24, marginRight: 8 }}
			>
				{isPlaying ? (
					<Pause className="fill-current" style={{ width: 12, height: 12 }} />
				) : (
					<Play
						className="fill-current"
						weight="fill"
						style={{ width: 12, height: 12, marginLeft: 2 }}
					/>
				)}
			</button>
			<span
				className="font-medium tabular-nums text-white/80"
				style={{ fontSize: 11, marginRight: 12 }}
			>
				{currentTimeSec.toFixed(1)}s / {durationSec.toFixed(1)}s
			</span>
			<div
				className="bg-white/20"
				style={{ width: 1, height: 12, marginRight: 12 }}
			/>
			<button
				type="button"
				onClick={onZoomOut}
				aria-label="Zoom out"
				className="flex items-center justify-center rounded-full transition-colors hover:bg-white/10"
				style={{ width: 24, height: 24, marginRight: 4 }}
			>
				<MagnifyingGlassMinus style={{ width: 12, height: 12 }} />
			</button>
			<button
				type="button"
				onClick={onZoomIn}
				aria-label="Zoom in"
				className="flex items-center justify-center rounded-full transition-colors hover:bg-white/10"
				style={{ width: 24, height: 24, marginRight: 4 }}
			>
				<MagnifyingGlassPlus style={{ width: 12, height: 12 }} />
			</button>
			<button
				type="button"
				onClick={onResetZoom}
				aria-label="Reset zoom"
				className="flex items-center justify-center rounded-full transition-colors hover:bg-white/10"
				style={{ width: 24, height: 24 }}
			>
				<ArrowsOut style={{ width: 12, height: 12 }} />
			</button>
			{highlightedCopyId && layoutConfig && (
				<>
					<div
						className="bg-white/20"
						style={{ width: 1, height: 12, marginLeft: 4 }}
					/>
					<button
						type="button"
						onClick={() => onDeselect?.()}
						aria-label="Deselect"
						className="-my-1 -mr-3 flex items-center gap-1 self-stretch rounded-r-md bg-gradient-to-l from-red-500/70 to-red-500/0 py-1 pl-2 pr-3 transition-colors hover:bg-gradient-to-l hover:from-red-500/90 hover:to-red-500/10"
					>
						<CursorClick
							className="shrink-0 text-white/80"
							style={{ width: 12, height: 12 }}
						/>
						<span
							className="max-w-[110px] truncate font-medium"
							style={{ fontSize: 11 }}
						>
							{getCopyItemLabel(highlightedCopyId, layoutConfig)}
						</span>
						<X
							className="shrink-0"
							weight="bold"
							style={{ width: 12, height: 12 }}
						/>
					</button>
				</>
			)}
		</div>
	);
}
