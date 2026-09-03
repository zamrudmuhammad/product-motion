import { Suspense } from "react";
import { TEMPLATE_REGISTRY } from "./registry";
import type { TemplateProps } from "./types";

export function TemplateRenderer({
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
}: TemplateProps & { templateId: string }) {
	const contentScale = layoutConfig?.contentScale ?? 1;
	const shared = {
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
			<div
				className="size-full"
				style={
					contentScale === 1
						? undefined
						: {
								transform: `scale(${contentScale})`,
								transformOrigin: "center center",
							}
				}
			>
				<Component {...shared} />
			</div>
		</Suspense>
	);
}
