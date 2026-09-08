import { DotsSixVertical, Eye, EyeSlash, Trash } from "@phosphor-icons/react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { LayoutRowEditor } from "../../../LayoutOrganizer";
import { kindIcon } from "../../../layout-helpers";
import type {
	CopyItemId,
	itemsInZone,
	LayoutItemId,
	ProductItemData,
	TemplateElementLayout,
} from "../../../templates-engine";

/** One descriptor entry as produced by itemsInZone. */
type LayerItem = ReturnType<typeof itemsInZone>[number];

export interface LayerRowProps {
	item: LayerItem;
	layoutConfig: TemplateElementLayout;
	products: ProductItemData[];
	onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void;
	onUpdateProduct: (id: string, patch: Partial<ProductItemData>) => void;
	selectedId: LayoutItemId | null;
	draggedId: LayoutItemId | null;
	openCopyId: CopyItemId | null;
	openExtraId: "logo" | "product_info" | "clipart_badge" | null;
	onSelectItem: (id: LayoutItemId) => void;
	onToggleCopy: (id: CopyItemId) => void;
	onToggleExtra: (id: "logo" | "product_info" | "clipart_badge") => void;
	onFocusCopy: (
		value: CopyItemId | null | ((prev: CopyItemId | null) => CopyItemId | null),
	) => void;
	onHideItem: (itemId: LayoutItemId) => void;
	onDeleteItem: (itemId: LayoutItemId) => void;
	onPointerDown: (
		event: ReactPointerEvent<HTMLButtonElement>,
		itemId: LayoutItemId,
	) => void;
}

export function LayerRow({
	item,
	layoutConfig,
	products,
	onUpdateLayout,
	onUpdateProduct,
	selectedId,
	draggedId,
	openCopyId,
	openExtraId,
	onSelectItem,
	onToggleCopy,
	onToggleExtra,
	onFocusCopy,
	onHideItem,
	onDeleteItem,
	onPointerDown,
}: LayerRowProps) {
	const Icon = kindIcon(item.kind);
	const active = selectedId === item.id;
	return (
		<>
			{/* biome-ignore lint/a11y/useSemanticElements: row hosts
			    LayoutRowEditor (inputs + nested buttons) — a native button
			    cannot contain those; role/tabIndex/keyboard provided. */}
			<div
				data-layout-row={item.id}
				onClick={() => onSelectItem(item.id)}
				onKeyDown={(event) => {
					if (event.key === "Enter" || event.key === " ") {
						event.preventDefault();
						onSelectItem(item.id);
					}
				}}
				role="button"
				tabIndex={0}
				className={`flex min-h-7 cursor-default items-center gap-0.5 rounded-md px-1 ${
					draggedId === item.id
						? "bg-sky-50"
						: active
							? "bg-sky-50/80"
							: "hover:bg-muted/40"
				}`}
			>
				<button
					type="button"
					onPointerDown={(event) => onPointerDown(event, item.id)}
					className={`inline-flex size-5 shrink-0 touch-none items-center justify-center rounded-sm text-foreground ${
						draggedId === item.id ? "cursor-grabbing" : "cursor-grab"
					}`}
					aria-label={`Drag ${item.label}`}
				>
					<DotsSixVertical className="size-3.5" weight="bold" />
				</button>
				<Icon className="size-3.5 shrink-0 text-muted-foreground" />
				<div className="flex min-w-0 flex-1 items-center">
					<LayoutRowEditor
						itemId={item.id}
						kind={item.kind}
						label={item.label}
						layoutConfig={layoutConfig}
						onUpdateLayout={onUpdateLayout}
						products={products}
						onUpdateProduct={onUpdateProduct}
						openCopyId={openCopyId}
						onToggleCopy={onToggleCopy}
						openExtraId={openExtraId}
						onToggleExtra={onToggleExtra}
						onFocusCopy={onFocusCopy}
						multiline
					/>
				</div>
				<button
					type="button"
					onPointerDown={(event) => event.stopPropagation()}
					onClick={(event) => {
						event.stopPropagation();
						onHideItem(item.id);
					}}
					className={`inline-flex size-5 shrink-0 items-center justify-center rounded-sm ${
						item.hidden
							? "text-rose-400"
							: "text-muted-foreground hover:text-foreground"
					}`}
					aria-label={
						item.hidden
							? `Tampilkan ${item.label}`
							: `Sembunyikan ${item.label}`
					}
				>
					{item.hidden ? (
						<EyeSlash className="size-3.5" />
					) : (
						<Eye className="size-3.5" />
					)}
				</button>
				{(item.kind === "text" || item.kind === "image") && (
					<button
						type="button"
						onPointerDown={(event) => event.stopPropagation()}
						onClick={(event) => {
							event.stopPropagation();
							onDeleteItem(item.id);
						}}
						className="inline-flex size-5 shrink-0 items-center justify-center rounded-sm text-muted-foreground hover:text-rose-500"
						aria-label={`Hapus ${item.label}`}
					>
						<Trash className="size-3.5" />
					</button>
				)}
			</div>
		</>
	);
}
