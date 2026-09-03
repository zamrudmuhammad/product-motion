import type {
	CopyItemId,
	ProductItemData,
	TemplateElementLayout,
} from "../../templates-engine";

export interface PropertiesPanelProps {
	selectedItemId: CopyItemId;
	layoutConfig: TemplateElementLayout;
	products: ProductItemData[];
	onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void;
	onUpdateProduct: (id: string, patch: Partial<ProductItemData>) => void;
}
