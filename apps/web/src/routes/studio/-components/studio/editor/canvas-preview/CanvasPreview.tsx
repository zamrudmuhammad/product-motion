import {
	ArrowsOut,
	MagnifyingGlassMinus,
	MagnifyingGlassPlus,
	Pause,
	Play,
} from "@phosphor-icons/react";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
	type BackgroundShaderState,
	type BaseBackground,
	SHADER_REGISTRY,
} from "../features/shaders";
import { TemplateRenderer } from "../templates-engine/TemplateRenderer";
import type {
	AspectRatioType,
	CopyItemId,
	ProductItemData,
	TemplateElementLayout,
} from "../templates-engine/types";

const ShaderBackgroundCanvas = lazy(
	() => import("../features/shaders/gl-engine/ShaderBackgroundCanvas"),
);

export interface CanvasPreviewProps {
	aspectRatio?: AspectRatioType;
	activeTemplateId?: string;
	backgroundStyle?: React.CSSProperties;
	baseBackground?: BaseBackground;
	backgroundShader?: BackgroundShaderState;
	products?: ProductItemData[];
	layoutConfig?: TemplateElementLayout;
	currentTimeSec?: number;
	durationSec?: number;
	isPlaying?: boolean;
	onTogglePlay?: () => void;
	highlightedCopyId?: CopyItemId | null;
	onUpdateLayout?: (patch: Partial<TemplateElementLayout>) => void;
	onUpdateProduct?: (id: string, patch: Partial<ProductItemData>) => void;
	onSelect?: (id: CopyItemId) => void;
}

const RATIO_MAP: Record<AspectRatioType, { w: number; h: number }> = {
	"16:9": { w: 16, h: 9 },
	"9:16": { w: 9, h: 16 },
	"1:1": { w: 1, h: 1 },
	"4:5": { w: 4, h: 5 },
	"21:9": { w: 21, h: 9 },
};

const BASE_CANVAS_HEIGHT = 720;
const PADDING = 32;
const BAR_RESERVE = 40;

export function CanvasPreview({
	aspectRatio = "9:16",
	activeTemplateId = "shuffle-one",
	backgroundStyle = { background: "#000000" },
	baseBackground,
	backgroundShader,
	products,
	layoutConfig,
	currentTimeSec = 0,
	durationSec = 6,
	isPlaying = false,
	onTogglePlay,
	highlightedCopyId = null,
	onUpdateLayout,
	onUpdateProduct,
	onSelect,
}: CanvasPreviewProps) {
	const containerRef = useRef<HTMLDivElement>(null);
	const [displayScale, setDisplayScale] = useState(0);
	const [manualScale, setManualScale] = useState(1);

	const base = useMemo(() => {
		const target = RATIO_MAP[aspectRatio] || { w: 9, h: 16 };
		const baseHeight = BASE_CANVAS_HEIGHT;
		const baseWidth = Math.round(baseHeight * (target.w / target.h));
		return { width: baseWidth, height: baseHeight };
	}, [aspectRatio]);

	useEffect(() => {
		const el = containerRef.current;
		if (!el) return;

		const updateSize = () => {
			const availableWidth = Math.max(100, el.clientWidth - PADDING);
			const availableHeight = Math.max(
				100,
				el.clientHeight - PADDING - BAR_RESERVE,
			);

			const scale = Math.min(
				availableWidth / base.width,
				availableHeight / base.height,
			);
			setDisplayScale(Math.max(0.01, scale));
		};

		updateSize();

		const observer = new ResizeObserver(updateSize);
		observer.observe(el);
		return () => observer.disconnect();
	}, [base]);

	const totalScale = displayScale * manualScale;

	return (
		<div
			ref={containerRef}
			className="relative flex flex-1 items-start justify-center pb-4 px-4 pt-0 overflow-hidden select-none"
		>
			{displayScale > 0 && (
				<div
					className="relative flex shrink-0 items-center justify-center overflow-hidden rounded-2xl border shadow-sm transition-all duration-200"
					style={{
						...(backgroundShader?.enabled
							? { background: "transparent" }
							: backgroundStyle),
						width: `${base.width}px`,
						height: `${base.height}px`,
						transform: `scale(${totalScale})`,
						transformOrigin: "top center",
					}}
				>
					{backgroundShader?.enabled && baseBackground && (
						<Suspense fallback={null}>
							<ShaderBackgroundCanvas
								baseBackground={baseBackground}
								shaderId={backgroundShader.activeShaderId}
								params={
									backgroundShader.params[backgroundShader.activeShaderId] ??
									SHADER_REGISTRY[backgroundShader.activeShaderId]
										?.defaultParams ??
									{}
								}
								currentTimeSec={currentTimeSec}
								width={base.width}
								height={base.height}
							/>
						</Suspense>
					)}

					<TemplateRenderer
						templateId={activeTemplateId}
						aspectRatio={aspectRatio}
						products={products}
						layoutConfig={layoutConfig}
						backgroundStyle={backgroundStyle}
						currentTimeSec={currentTimeSec}
						durationSec={durationSec}
						isPlaying={isPlaying}
						highlightedCopyId={highlightedCopyId}
						onUpdateLayout={onUpdateLayout}
						onUpdateProduct={onUpdateProduct}
						onSelect={onSelect}
					/>
				</div>
			)}

			<div className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-2xl bg-black/50 px-2 py-1 text-white backdrop-blur-sm">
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
					onClick={() => setManualScale((s) => Math.max(0.5, s - 0.1))}
					aria-label="Zoom out"
					className="flex size-6 items-center justify-center rounded-full transition-colors hover:bg-white/10"
				>
					<MagnifyingGlassMinus className="size-3" />
				</button>
				<button
					type="button"
					onClick={() => setManualScale((s) => Math.min(1.5, s + 0.1))}
					aria-label="Zoom in"
					className="flex size-6 items-center justify-center rounded-full transition-colors hover:bg-white/10"
				>
					<MagnifyingGlassPlus className="size-3" />
				</button>
				<button
					type="button"
					onClick={() => setManualScale(1)}
					aria-label="Reset zoom"
					className="flex size-6 items-center justify-center rounded-full transition-colors hover:bg-white/10"
				>
					<ArrowsOut className="size-3" />
				</button>
			</div>
		</div>
	);
}
