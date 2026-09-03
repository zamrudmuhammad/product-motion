import { CopyStylePopover } from "../../../copy";
import type { PropertiesPanelProps } from "../types";

export function CopyPropertiesSettings({
	selectedItemId,
	layoutConfig,
	onUpdateLayout,
}: PropertiesPanelProps) {
	return (
		<CopyStylePopover
			itemId={selectedItemId}
			layoutConfig={layoutConfig}
			onUpdateLayout={onUpdateLayout}
			panel
		/>
	);
}
