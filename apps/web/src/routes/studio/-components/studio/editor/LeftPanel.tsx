import { Image } from "@phosphor-icons/react";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@product-show/ui/components/alert-dialog";
import { type DragEvent, useRef, useState } from "react";
import { AccordionSection } from "../common/AccordionSection";
import { useScrollGutter } from "./hooks/useScrollGutter";
import { ProductList } from "./ProductList";
import { TemplateGrid } from "./TemplateGrid";
import type { ProductItemData, TemplateCategory } from "./templates-engine";

export interface LeftPanelProps {
	products: ProductItemData[];
	onUpdateProduct: (id: string, patch: Partial<ProductItemData>) => void;
	onAddProduct: () => void;
	onDeleteProduct: (id: string) => void;
	onReorderProducts: (newProducts: ProductItemData[]) => void;
	onResetProducts: () => void;
	selectedTemplateId: string;
	onSelectTemplate: (templateId: string) => void;
}

export function LeftPanel({
	products,
	onUpdateProduct,
	onAddProduct,
	onDeleteProduct,
	onReorderProducts,
	onResetProducts,
	selectedTemplateId,
	onSelectTemplate,
}: LeftPanelProps) {
	const [selectedCategory, setSelectedCategory] =
		useState<TemplateCategory>("all");
	const [resetDialogOpen, setResetDialogOpen] = useState(false);
	const [draggedProductIndex, setDraggedProductIndex] = useState<number | null>(
		null,
	);

	const layoutScrollRef = useRef<HTMLDivElement>(null);
	const layoutScrollInnerRef = useRef<HTMLDivElement>(null);
	const layoutGutterRef = useRef<HTMLDivElement>(null);
	const layoutGutterSpacerRef = useRef<HTMLDivElement>(null);

	useScrollGutter(
		layoutScrollRef,
		layoutScrollInnerRef,
		layoutGutterRef,
		layoutGutterSpacerRef,
	);

	const handleProductDragStart = (index: number) => {
		setDraggedProductIndex(index);
	};

	const handleProductDragOver = (
		e: DragEvent<HTMLLIElement>,
		targetIndex: number,
	) => {
		e.preventDefault();
		if (draggedProductIndex === null || draggedProductIndex === targetIndex)
			return;
		const updated = [...products];
		const [movedItem] = updated.splice(draggedProductIndex, 1);
		updated.splice(targetIndex, 0, movedItem);
		setDraggedProductIndex(targetIndex);
		onReorderProducts(updated);
	};

	const handleProductDragEnd = () => {
		setDraggedProductIndex(null);
	};

	return (
		<>
			<aside
				data-studio-region=""
				className="flex min-h-0 w-60 shrink-0 overflow-hidden rounded-lg bg-[#eeeeee]"
			>
				<div className="min-h-0 min-w-0 flex-1 overflow-hidden rounded-lg">
					<div
						ref={layoutScrollRef}
						className="[overflow-anchor:none] h-full overflow-y-auto p-3 pt-0 pr-0 pl-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
					>
						<div ref={layoutScrollInnerRef} className="space-y-3">
							<ProductList
								products={products}
								draggedProductIndex={draggedProductIndex}
								onUpdateProduct={onUpdateProduct}
								onDeleteProduct={onDeleteProduct}
								onAddProduct={onAddProduct}
								onDragStart={handleProductDragStart}
								onDragOver={handleProductDragOver}
								onDragEnd={handleProductDragEnd}
								onResetClick={() => setResetDialogOpen(true)}
							/>

							<TemplateGrid
								selectedTemplateId={selectedTemplateId}
								selectedCategory={selectedCategory}
								onSelectTemplate={onSelectTemplate}
								onCategoryChange={setSelectedCategory}
							/>

							<div className="overflow-hidden rounded-lg bg-[#d4d4d4]">
								<AccordionSection
									title="Library"
									icon={<Image className="size-4" />}
								>
									<div className="py-6 text-center text-xs text-muted-foreground">
										Empty
									</div>
								</AccordionSection>
							</div>
						</div>
					</div>
				</div>
				<div
					ref={layoutGutterRef}
					className="w-2.5 shrink-0 overflow-y-auto overflow-x-hidden [overflow-anchor:none] [scrollbar-color:rgba(0,0,0,0.28)_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-black/25 [&::-webkit-scrollbar-track]:bg-transparent"
				>
					<div ref={layoutGutterSpacerRef} aria-hidden className="w-px" />
				</div>
			</aside>
			<AlertDialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
				<AlertDialogContent size="sm">
					<AlertDialogHeader>
						<AlertDialogTitle>Reset to sample products?</AlertDialogTitle>
						<AlertDialogDescription>
							This will replace your current product list with the three default
							examples. You can undo this action.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Cancel</AlertDialogCancel>
						<AlertDialogAction onClick={onResetProducts} variant="destructive">
							Reset
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</>
	);
}
