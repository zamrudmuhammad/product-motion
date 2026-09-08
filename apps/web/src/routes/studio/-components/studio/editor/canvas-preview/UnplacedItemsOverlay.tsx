import { X } from "@phosphor-icons/react";
import type {
	LayoutItemDescriptor,
	TemplateElementLayout,
} from "../templates-engine";
import { UnplacedItemRow } from "../UnplacedItemRow";

/**
 * Canvas-side mirror of the Layers panel's "Belum ditempatkan" section (see
 * `LayoutNode.unplaced` / `markCustomNodesUnplaced`) — surfaced directly on
 * the preview so a user who never opens the Layers panel still notices a
 * custom item got held back after a template switch, without having to
 * guess where it went. Shares `UnplacedItemRow` with the Layers panel so
 * both surfaces always offer the same place/hide/delete resolutions.
 *
 * Anchored bottom-center, just above `PreviewToolbar`, rather than over the
 * top of the canvas — keeps clear of the artwork itself (headline, etc).
 *
 * Purely presentational — `items` and the open/closed state live in
 * `useUnplacedItemsTray` (shared with the collapsed `UnplacedItemsBadge`
 * next to `PreviewToolbar`, so closing this card there and reopening it here
 * stay in sync).
 */
export function UnplacedItemsOverlay({
	items,
	layoutConfig,
	onUpdateLayout,
	onClose,
}: {
	items: LayoutItemDescriptor[];
	layoutConfig: TemplateElementLayout;
	onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void;
	onClose: () => void;
}) {
	return (
		<div
			data-studio-region=""
			className="absolute bottom-[68px] left-1/2 z-20 w-[300px] max-w-[88%] -translate-x-1/2 rounded-lg bg-background/95 p-3 shadow-xl backdrop-blur-md"
		>
			<div className="mb-2 flex items-center justify-between gap-2">
				<p className="text-[13px] font-semibold text-foreground">
					{items.length} item belum ditempatkan
				</p>
				<button
					type="button"
					onClick={onClose}
					aria-label="Tutup"
					className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground transition-colors hover:bg-muted/80 hover:text-foreground"
				>
					<X className="size-3" weight="bold" />
				</button>
			</div>
			<div className="flex flex-col gap-1.5">
				{items.map((item) => (
					<UnplacedItemRow
						key={item.id}
						item={item}
						layoutConfig={layoutConfig}
						onUpdateLayout={onUpdateLayout}
					/>
				))}
			</div>
		</div>
	);
}
