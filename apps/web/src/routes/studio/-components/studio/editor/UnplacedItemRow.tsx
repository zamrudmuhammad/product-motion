import { CaretRight, EyeSlash, Trash } from "@phosphor-icons/react";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@product-show/ui/components/dropdown-menu";
import { kindIcon, LAYOUT_ZONES } from "./layout-helpers";
import type {
	CanvasZone,
	LayoutItemDescriptor,
	TemplateElementLayout,
} from "./templates-engine";
import {
	hideUnplacedItem,
	placeUnplacedItem,
	removeLayoutNode,
} from "./templates-engine";

/**
 * One row for a "Belum ditempatkan" (held/unplaced) custom item — shared by
 * the Layers panel section and the canvas preview's `UnplacedItemsOverlay`,
 * so both surfaces always offer the exact same three resolutions (place /
 * hide / delete) through one tap-anywhere row instead of a strip of pill
 * buttons.
 */
export function UnplacedItemRow({
	item,
	layoutConfig,
	onUpdateLayout,
}: {
	item: LayoutItemDescriptor;
	layoutConfig: TemplateElementLayout;
	onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void;
}) {
	const Icon = kindIcon(item.kind);
	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<button
					type="button"
					className="flex w-full items-center gap-2.5 rounded-lg border border-border/60 bg-background px-2.5 py-2 text-left transition-colors hover:bg-muted/40"
				>
					<span className="relative flex size-8 shrink-0 items-center justify-center rounded-full bg-muted">
						<Icon className="size-3.5 text-foreground/70" />
						<span className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-amber-500 ring-2 ring-background" />
					</span>
					<span className="min-w-0 flex-1">
						<span className="block truncate text-[12.5px] font-semibold text-foreground">
							{item.label}
						</span>
						<span className="block text-[10.5px] text-muted-foreground">
							Belum ditempatkan
						</span>
					</span>
					<CaretRight className="size-3.5 shrink-0 text-muted-foreground/50" />
				</button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="w-44">
				{LAYOUT_ZONES.map((zone) => (
					<DropdownMenuItem
						key={zone.id}
						onSelect={() =>
							onUpdateLayout(
								placeUnplacedItem(layoutConfig, item.id, zone.id as CanvasZone),
							)
						}
					>
						Tempatkan di {zone.label}
					</DropdownMenuItem>
				))}
				<DropdownMenuSeparator />
				<DropdownMenuItem
					onSelect={() =>
						onUpdateLayout(hideUnplacedItem(layoutConfig, item.id))
					}
				>
					<EyeSlash className="size-3.5" />
					Sembunyikan
				</DropdownMenuItem>
				<DropdownMenuItem
					variant="destructive"
					onSelect={() =>
						onUpdateLayout(removeLayoutNode(layoutConfig, item.id))
					}
				>
					<Trash className="size-3.5" />
					Hapus
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
