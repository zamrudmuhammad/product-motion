import {
	ArrowCounterClockwise,
	DotsSixVertical,
	Gear,
	Package,
	Plus,
	X,
} from "@phosphor-icons/react";
import { type ChangeEvent, type DragEvent, useRef } from "react";
import { AccordionSection } from "../common/AccordionSection";
import type { ProductItemData } from "./templates-engine";

export interface ProductListProps {
	products: ProductItemData[];
	draggedProductIndex: number | null;
	onUpdateProduct: (id: string, patch: Partial<ProductItemData>) => void;
	onDeleteProduct: (id: string) => void;
	onAddProduct: () => void;
	onDragStart: (index: number) => void;
	onDragOver: (event: DragEvent<HTMLLIElement>, index: number) => void;
	onDragEnd: () => void;
	onResetClick: () => void;
}

export function ProductList({
	products,
	draggedProductIndex,
	onUpdateProduct,
	onDeleteProduct,
	onAddProduct,
	onDragStart,
	onDragOver,
	onDragEnd,
	onResetClick,
}: ProductListProps) {
	const fileInputRef = useRef<HTMLInputElement>(null);
	const activeUploadId = useRef<string | null>(null);

	const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file || !activeUploadId.current) return;
		const targetId = activeUploadId.current;
		const reader = new FileReader();
		reader.onload = (event) => {
			const dataUrl = event.target?.result as string;
			onUpdateProduct(targetId, { image: dataUrl });
		};
		reader.readAsDataURL(file);
		activeUploadId.current = null;
		e.target.value = "";
	};

	return (
		<div className="overflow-hidden rounded-lg bg-[#d4d4d4]">
			<AccordionSection
				title="Produk"
				icon={<Package className="size-4" />}
				defaultOpen
				collapsible={false}
				rightElement={
					<span className="inline-flex h-4 min-w-[1.25rem] items-center justify-center rounded-full bg-[#0A6CFF] px-1.5 text-[9px] font-semibold text-white">
						{products.length}
					</span>
				}
				contentClassName="pl-0 pr-1.5"
				footer={
					<div className="flex items-stretch gap-1">
						<button
							type="button"
							onClick={onAddProduct}
							className="flex flex-1 items-center gap-2 rounded-lg px-3 py-2 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-[#dcdcdc]"
						>
							<Plus className="size-4" />
							Add product
						</button>
						<button
							type="button"
							onClick={onResetClick}
							className="flex items-center rounded-lg px-3 transition-colors hover:bg-[#dcdcdc]"
							aria-label="Reset to sample products"
							title="Reset to sample products"
						>
							<ArrowCounterClockwise className="size-3.5 text-muted-foreground" />
						</button>
						<button
							type="button"
							className="flex items-center rounded-lg px-3 transition-colors hover:bg-[#dcdcdc]"
							aria-label="Product settings"
						>
							<Gear className="size-3.5 text-muted-foreground" />
						</button>
					</div>
				}
			>
				<ul className="max-h-[380px] divide-y divide-border/30 overflow-y-auto rounded-lg border-0 px-0 [scrollbar-width:thin]">
					{products.map((item, index) => (
						<li
							key={item.id}
							draggable
							onDragStart={() => onDragStart(index)}
							onDragOver={(e) => onDragOver(e, index)}
							onDragEnd={onDragEnd}
							className={`flex items-center p-1.5 px-0 transition-all ${
								draggedProductIndex === index
									? "opacity-40 bg-muted/40"
									: "hover:bg-muted/20"
							}`}
						>
							<div
								className="cursor-grab active:cursor-grabbing p-0.5"
								title="Drag to reorder"
							>
								<DotsSixVertical className="size-4 shrink-0 text-muted-foreground/70 hover:text-muted-foreground" />
							</div>

							<button
								type="button"
								onClick={() => {
									activeUploadId.current = item.id;
									fileInputRef.current?.click();
								}}
								className="relative size-10 shrink-0 cursor-pointer overflow-hidden rounded-md bg-muted-foreground/15 transition-transform hover:scale-105"
								title="Upload product image"
							>
								{item.image ? (
									<img
										src={item.image}
										alt={item.headline}
										className="size-full object-cover"
									/>
								) : (
									<Plus className="absolute left-1/2 top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 text-muted-foreground/70" />
								)}
							</button>

							<div className="ml-2 flex flex-1 flex-col gap-0.5">
								<input
									type="text"
									value={item.headline}
									onChange={(e) =>
										onUpdateProduct(item.id, {
											headline: e.target.value,
										})
									}
									placeholder="Headline"
									aria-label="Headline"
									className="w-full bg-transparent px-1 py-0 leading-tight text-[11px] font-medium text-foreground placeholder:text-foreground/70 outline-none"
								/>
								<input
									type="text"
									value={item.description}
									onChange={(e) =>
										onUpdateProduct(item.id, {
											description: e.target.value,
										})
									}
									placeholder="Description"
									aria-label="Description"
									className="w-full bg-transparent px-1 py-0 leading-tight text-[11px] text-muted-foreground/70 placeholder:text-muted-foreground/70 outline-none"
								/>
								<input
									type="number"
									min={0}
									step={1000}
									value={item.price ?? ""}
									onChange={(e) =>
										onUpdateProduct(item.id, {
											price:
												e.target.value === ""
													? undefined
													: Number(e.target.value),
										})
									}
									placeholder="Price"
									aria-label="Price"
									className="w-full bg-transparent px-1 py-0 leading-tight text-[11px] text-muted-foreground/70 placeholder:text-muted-foreground/70 outline-none"
								/>
							</div>

							<div className="mr-3 flex shrink-0 items-center">
								<button
									type="button"
									onClick={() => onDeleteProduct(item.id)}
									disabled={products.length <= 1}
									className="rounded p-1 text-muted-foreground/60 transition-colors hover:bg-muted hover:text-destructive disabled:opacity-30"
									aria-label="Delete product"
								>
									<X className="size-3.5" />
								</button>
							</div>
						</li>
					))}
				</ul>
			</AccordionSection>

			<input
				ref={fileInputRef}
				type="file"
				accept=".svg,image/svg+xml,.webp,image/webp,image/png,image/jpeg,image/gif,image/*"
				onChange={handleImageUpload}
				className="hidden"
			/>
		</div>
	);
}
