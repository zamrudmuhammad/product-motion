import type { TemplateElementLayout } from "../../templates-engine";
import { CardTransitionSection } from "./CardTransitionSection";

/**
 * Motion tab root (right-panel). Fase 2 (Item Motion section) will join
 * here — see docs/roadmap/progress/2026-09-06-motion-panel.md.
 */
export function MotionPanel({
	layoutConfig,
	onUpdateLayout,
}: {
	layoutConfig?: TemplateElementLayout;
	onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void;
}) {
	return (
		<div className="space-y-3">
			<CardTransitionSection
				layoutConfig={layoutConfig}
				onUpdateLayout={onUpdateLayout}
			/>
		</div>
	);
}
