import {
	ArrowClockwise,
	Image as ImageIcon,
	ListDashes,
	Plus,
	TextT,
	TShirt,
} from "@phosphor-icons/react";
import type { Dispatch, RefObject, SetStateAction } from "react";

export interface TimelineHeaderProps {
	addOpen: boolean;
	setAddOpen: (value: boolean | ((prev: boolean) => boolean)) => void;
	addMenuRef: RefObject<HTMLDivElement | null>;
	productClipOnly: boolean;
	setProductClipOnly: Dispatch<SetStateAction<boolean>>;
	addItem: (kind: "text" | "image") => void;
	onResetLayout: () => void;
}

export function TimelineHeader({
	addOpen,
	setAddOpen,
	addMenuRef,
	productClipOnly,
	setProductClipOnly,
	addItem,
	onResetLayout,
}: TimelineHeaderProps) {
	return (
		<div className="flex h-8 shrink-0 items-center justify-between gap-2 px-3 py-0.5 mb-1">
			<div className="flex items-center gap-2">
				<div ref={addMenuRef} className="relative">
					<button
						type="button"
						onClick={() => setAddOpen((open) => !open)}
						className="inline-flex h-7 items-center gap-1 rounded-md border border-border/60 bg-muted/50 px-2 text-[11px] font-medium text-foreground hover:bg-muted"
					>
						<Plus className="size-3.5" />
						Add item
					</button>
					{addOpen && (
						<div className="absolute left-0 top-8 z-30 w-36 overflow-hidden rounded-md border border-border/60 bg-white py-1 shadow-md">
							<button
								type="button"
								onClick={() => addItem("text")}
								className="flex w-full items-center gap-2 px-2 py-1.5 text-left text-[11px] hover:bg-muted"
							>
								<TextT className="size-3.5" /> Text
							</button>
							<button
								type="button"
								onClick={() => addItem("image")}
								className="flex w-full items-center gap-2 px-2 py-1.5 text-left text-[11px] hover:bg-muted"
							>
								<ImageIcon className="size-3.5" /> Image
							</button>
						</div>
					)}
				</div>
				<button
					type="button"
					onClick={() => setProductClipOnly((prev) => !prev)}
					className={`inline-flex h-7 items-center justify-center rounded-md border border-border/60 px-2 text-[11px] font-medium transition-colors ${
						productClipOnly
							? "bg-white text-foreground shadow-xs"
							: "bg-muted/50 text-foreground hover:bg-muted"
					}`}
					aria-pressed={productClipOnly}
					aria-label={productClipOnly ? "Product clip" : "Item layout"}
					title={productClipOnly ? "Product clip" : "Item layout"}
				>
					{productClipOnly ? (
						<TShirt className="size-3.5" />
					) : (
						<ListDashes className="size-3.5" />
					)}
				</button>
				<button
					type="button"
					onClick={onResetLayout}
					className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
					aria-label="Reset layout ke default"
					title="Reset layout"
				>
					<ArrowClockwise className="size-3.5" />
				</button>
			</div>
		</div>
	);
}
