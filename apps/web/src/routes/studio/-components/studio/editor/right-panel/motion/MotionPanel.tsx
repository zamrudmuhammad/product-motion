import type {
	ProductItemData,
	TemplateElementLayout,
} from "../../templates-engine";
import { CardTransitionSection } from "./CardTransitionSection";

/**
 * Motion tab root (right-panel). Fase 2 (Item Motion section) will join
 * here — see docs/roadmap/progress/2026-09-06-motion-panel.md.
 */
export function MotionPanel({
	layoutConfig,
	products,
	durationSec,
	onUpdateLayout,
}: {
	layoutConfig?: TemplateElementLayout;
	products?: ProductItemData[];
	durationSec?: number;
	onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void;
}) {
	return (
		<div className="space-y-3">
			<CardTransitionSection
				layoutConfig={layoutConfig}
				products={products}
				durationSec={durationSec}
				onUpdateLayout={onUpdateLayout}
			/>
		</div>
	);
}
