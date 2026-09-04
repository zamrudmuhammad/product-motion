import { CanvasPreview } from "./canvas-preview/CanvasPreview";
import type { BackgroundShaderState, BaseBackground } from "./features/shaders";
import type {
	AspectRatioType,
	CopyItemId,
	ProductItemData,
	TemplateElementLayout,
} from "./templates-engine";

export interface CanvasPanelProps {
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
	aspectRatio?: AspectRatioType;
	onUpdateLayout?: (patch: Partial<TemplateElementLayout>) => void;
	onUpdateProduct?: (id: string, patch: Partial<ProductItemData>) => void;
	onSelect?: (id: CopyItemId | null) => void;
}

export function CanvasPanel({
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
	aspectRatio = "9:16",
	onUpdateLayout,
	onUpdateProduct,
	onSelect,
}: CanvasPanelProps) {
	return (
		<section className="flex flex-1 flex-col overflow-hidden rounded-lg bg-transparent">
			<CanvasPreview
				aspectRatio={aspectRatio}
				activeTemplateId={activeTemplateId}
				backgroundStyle={backgroundStyle}
				baseBackground={baseBackground}
				backgroundShader={backgroundShader}
				products={products}
				layoutConfig={layoutConfig}
				currentTimeSec={currentTimeSec}
				durationSec={durationSec}
				isPlaying={isPlaying}
				onTogglePlay={onTogglePlay}
				highlightedCopyId={highlightedCopyId}
				onUpdateLayout={onUpdateLayout}
				onUpdateProduct={onUpdateProduct}
				onSelect={onSelect}
			/>
		</section>
	);
}
