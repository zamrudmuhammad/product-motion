import { getLayoutNode } from "../templates-engine/layout-items";
import type {
	LayoutItemId,
	TemplateElementLayout,
} from "../templates-engine/types";

export function configKind(
	itemId: LayoutItemId,
	layout?: TemplateElementLayout,
) {
	if (itemId === "logo") return "logo" as const;
	if (itemId === "product_info") return "product_info" as const;
	if (itemId === "clipart_badge") return "badge" as const;
	if (getLayoutNode(layout, itemId)?.kind === "image") return "image" as const;
	return "copy" as const;
}
