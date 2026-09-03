import { configKind } from "../../copy";
import { PROPERTIES_REGISTRY } from "./registry";
import type { PropertiesPanelProps } from "./types";

export function PropertiesPanel(props: PropertiesPanelProps) {
	const kind = configKind(props.selectedItemId, props.layoutConfig);
	const Component = PROPERTIES_REGISTRY[kind];
	if (!Component) {
		return (
			<p className="text-[10px] text-muted-foreground">
				Upload settings for this image will appear here.
			</p>
		);
	}
	return <Component {...props} />;
}
