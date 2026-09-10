import { Eye, EyeSlash } from "@phosphor-icons/react";
import { useRef } from "react";
import { LAYOUT_ZONES } from "../../../layout-helpers";
import type {
	CanvasZone,
	CopyItemId,
	ProductItemData,
	TemplateElementLayout,
} from "../../../templates-engine";
import { itemsInZone, unplacedItems } from "../../../templates-engine";
import { UnplacedItemRow } from "../../../UnplacedItemRow";
import { LayerRow } from "./LayerRow";
import { useLayersPanel } from "./useLayersPanel";

/**
 * Content of the Properties "Layers" accordion — zone groups (Header /
 * Card / Footer) with one LayerRow per item. The timeline keeps its own
 * zone list (mode normal); this surface reuses the same pure reorder
 * helpers, hit-testing this list's own container (no portal, no frameRef).
 */
export function LayersSection({
	layoutConfig,
	products,
	onUpdateLayout,
	onUpdateProduct,
	onHighlightCopy,
}: {
	layoutConfig: TemplateElementLayout;
	products: ProductItemData[];
	onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void;
	onUpdateProduct: (id: string, patch: Partial<ProductItemData>) => void;
	onHighlightCopy?: (id: CopyItemId | null) => void;
}) {
	const listRef = useRef<HTMLDivElement>(null);
	const layers = useLayersPanel({
		layoutConfig,
		onUpdateLayout,
		onHighlightCopy,
		listRef,
	});
	const unplaced = unplacedItems(layoutConfig);

	return (
		<div
			ref={listRef}
			onPointerMove={layers.handlePointerMove}
			onPointerUp={layers.handlePointerUp}
			onPointerCancel={layers.handlePointerUp}
			onLostPointerCapture={layers.handlePointerUp}
			className="space-y-2.5"
		>
			{unplaced.length > 0 && (
				<div data-layout-zone="unplaced">
					<div className="flex items-center justify-between px-1 pb-1">
						<p className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
							Belum ditempatkan
						</p>
						<span className="rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-semibold text-amber-700 dark:text-amber-400">
							{unplaced.length}
						</span>
					</div>
					<div className="space-y-1.5">
						{unplaced.map((item) => (
							<UnplacedItemRow
								key={item.id}
								item={item}
								layoutConfig={layoutConfig}
								onUpdateLayout={onUpdateLayout}
							/>
						))}
					</div>
				</div>
			)}
			{/*
				The Card Pack itself — not a `LayoutNode` (there's only ever one,
				it can't be reordered/deleted like a real item), so it gets its
				own static row instead of going through `LayerRow`/the zone reorder
				machinery below. Only a visibility toggle (`cardHidden`) — matches
				what the user asked for: the Card shows up here like other items,
				it doesn't need to be addable/removable.
			*/}
			<div>
				<p className="px-1 pb-1 text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
					Card
				</p>
				<div className="flex items-center gap-2 rounded-md border border-border/60 bg-background px-2 py-1.5">
					<span className="min-w-0 flex-1 truncate text-xs">Card Pack</span>
					<button
						type="button"
						onClick={() =>
							onUpdateLayout({ cardHidden: !layoutConfig.cardHidden })
						}
						className={`inline-flex size-5 shrink-0 items-center justify-center rounded-sm ${
							layoutConfig.cardHidden
								? "text-rose-400"
								: "text-muted-foreground hover:text-foreground"
						}`}
						aria-label={
							layoutConfig.cardHidden ? "Tampilkan Card" : "Sembunyikan Card"
						}
					>
						{layoutConfig.cardHidden ? (
							<EyeSlash className="size-3.5" />
						) : (
							<Eye className="size-3.5" />
						)}
					</button>
				</div>
			</div>
			{LAYOUT_ZONES.map((zone) => {
				const items = itemsInZone(layoutConfig, zone.id as CanvasZone).filter(
					(item) => !item.unplaced,
				);
				return (
					<div key={zone.id} data-layout-zone={zone.id}>
						<p className="px-1 pb-1 text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
							{zone.label}
						</p>
						<div data-layout-list className="space-y-0.5">
							{items.map((item) => (
								<LayerRow
									key={item.id}
									item={item}
									layoutConfig={layoutConfig}
									products={products}
									onUpdateLayout={onUpdateLayout}
									onUpdateProduct={onUpdateProduct}
									selectedId={layers.selectedId}
									draggedId={layers.draggedId}
									openCopyId={layers.openCopyId}
									openExtraId={layers.openExtraId}
									onSelectItem={layers.selectItem}
									onToggleCopy={layers.toggleCopy}
									onToggleExtra={layers.toggleExtra}
									onFocusCopy={layers.onFocusCopy}
									onHideItem={layers.hideLayoutItem}
									onDeleteItem={layers.deleteItem}
									onPointerDown={layers.handlePointerDown}
								/>
							))}
							{items.length === 0 && (
								<p className="px-1 text-[10px] text-muted-foreground/70">
									Kosong
								</p>
							)}
						</div>
					</div>
				);
			})}
		</div>
	);
}
