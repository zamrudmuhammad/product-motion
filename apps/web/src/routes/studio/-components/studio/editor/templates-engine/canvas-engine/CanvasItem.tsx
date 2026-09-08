import type { ReactNode } from "react";
import { CanvasItemFrame } from "../../copy";
import {
	copyFlexJustifyFromPlacement,
	resolveCopyStyle,
} from "../styling/copy-style";
import type {
	CopyItemId,
	LayoutItemId,
	ProductItemData,
	TemplateElementLayout,
	TemplateProps,
} from "../types";
import { placementStyleId } from "./grid-pack";
import type { CanvasDrag } from "./types";

export function CanvasItem({
	id,
	drag,
	layout,
	className = "",
	children,
	onUpdateLayout,
	onUpdateProduct,
	products,
	highlightedCopyId,
	onSelect,
}: {
	id: LayoutItemId;
	drag: CanvasDrag;
	layout?: TemplateElementLayout;
	className?: string;
	children: ReactNode;
	onUpdateLayout?: TemplateProps["onUpdateLayout"];
	onUpdateProduct?: TemplateProps["onUpdateProduct"];
	products?: ProductItemData[];
	highlightedCopyId?: CopyItemId | null;
	onSelect?: (id: LayoutItemId) => void;
}) {
	const style = resolveCopyStyle(placementStyleId(id), layout);
	const justify = copyFlexJustifyFromPlacement(style.placement);
	const fill = (style.colSpan ?? 1) >= 2;
	const swapping = drag.swapTarget === id;
	const active =
		highlightedCopyId === id ||
		(id === "product_info" &&
			(highlightedCopyId === "product_headline" ||
				highlightedCopyId === "product_desc" ||
				highlightedCopyId === "product_price"));
	return (
		<div
			data-canvas-item={id}
			onPointerDown={
				drag.enabled ? (event) => drag.onItemPointerDown(event, id) : undefined
			}
			className={`relative z-[11] flex w-full min-w-0 max-w-full touch-none ${justify} ${className}`}
			style={
				swapping
					? {
							transform: `translateY(${drag.swapDir === "up" ? -4 : 4}px)`,
							transition: "transform 120ms ease-out",
						}
					: undefined
			}
		>
			{/* biome-ignore lint/a11y/useSemanticElements: canvas selection target must be a div because it contains nested edit buttons */}
			<div
				data-canvas-hit=""
				role="button"
				tabIndex={0}
				className={`group/hit relative ${fill ? "w-full min-w-0" : "max-w-full"} ${
					swapping ? "ring-2 ring-sky-400/70 rounded-md" : ""
				}`}
				onClick={() => onSelect?.(id)}
				onKeyDown={(e) => {
					if (e.key === "Enter" || e.key === " ") {
						e.preventDefault();
						onSelect?.(id);
					}
				}}
				aria-label={`Select ${id}`}
			>
				{drag.enabled ? (
					<>
						<span
							data-resize="left"
							aria-hidden
							className="absolute -left-[7px] top-1/2 z-30 h-4 w-4 -translate-y-1/2"
						>
							<span
								className={`pointer-events-none flex h-full w-full items-center justify-center rotate-45 rounded border-2 border-blue-400 bg-transparent transition-opacity ${!drag.draggingId && active ? "opacity-100" : "opacity-0 group-hover/hit:opacity-100"}`}
							>
								<span className="pointer-events-none h-3 w-3 rounded-[2px] bg-white" />
							</span>
						</span>
						<span
							data-resize="right"
							aria-hidden
							className="absolute -right-[7px] top-1/2 z-30 h-4 w-4 -translate-y-1/2"
						>
							<span
								className={`pointer-events-none flex h-full w-full items-center justify-center rotate-45 rounded border-2 border-blue-400 bg-transparent transition-opacity ${!drag.draggingId && active ? "opacity-100" : "opacity-0 group-hover/hit:opacity-100"}`}
							>
								<span className="pointer-events-none h-3 w-3 rounded-[2px] bg-white" />
							</span>
						</span>
					</>
				) : null}
				<CanvasItemFrame
					itemId={id}
					layout={layout}
					fill={fill}
					onUpdateLayout={drag.enabled ? onUpdateLayout : undefined}
					onUpdateProduct={drag.enabled ? onUpdateProduct : undefined}
					products={products}
					highlightedCopyId={highlightedCopyId}
					onSelect={onSelect}
					quiet={Boolean(drag.draggingId)}
				>
					{children}
				</CanvasItemFrame>
			</div>
		</div>
	);
}
