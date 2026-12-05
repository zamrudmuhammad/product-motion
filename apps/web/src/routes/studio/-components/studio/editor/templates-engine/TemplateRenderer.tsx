import { Suspense } from "react";
import type { BaseBackground } from "../features/shaders/types";
import { BackgroundToneProvider } from "./canvas-elements";
import { TEMPLATE_REGISTRY } from "./registry";
import type { TemplateProps } from "./types";

export function TemplateRenderer({
	templateId,
	aspectRatio,
	products,
	layoutConfig,
	baseBackground,
	backgroundStyle,
	currentTimeSec,
	durationSec,
	isPlaying,
	highlightedCopyId,
	onUpdateLayout,
	onUpdateProduct,
	onSelect,
}: TemplateProps & {
	templateId: string;
	baseBackground?: BaseBackground | null;
}) {
	const shared = {
		templateId,
		aspectRatio,
		products,
		layoutConfig,
		backgroundStyle,
		currentTimeSec,
		durationSec,
		isPlaying,
		highlightedCopyId,
		onUpdateLayout,
		onUpdateProduct,
		onSelect,
	};
	const Component =
		TEMPLATE_REGISTRY[templateId]?.Component ??
		TEMPLATE_REGISTRY["shuffle-one"].Component;

	return (
		<Suspense
			fallback={
				<div className="flex size-full items-center justify-center text-white/50">
					<div className="size-6 animate-spin rounded-full border-2 border-white/20 border-t-white" />
				</div>
			}
		>
			<div className="size-full">
				<BackgroundToneProvider
					baseBackground={baseBackground}
					backgroundStyle={backgroundStyle}
				>
					<Component {...shared} />
				</BackgroundToneProvider>
			</div>
		</Suspense>
	);
}
