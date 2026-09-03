import type { ReactNode } from "react";
import type { LayoutItemId, TemplateElementLayout } from "../types";
import { gridTrack, itemTrack, occupiedStackRows, packRows } from "./grid-pack";

export function PlaceColumns({
	ids,
	layout,
	render,
	className = "",
}: {
	ids: LayoutItemId[];
	layout?: TemplateElementLayout;
	render: (id: LayoutItemId) => ReactNode;
	className?: string;
}) {
	const packed = packRows(ids, layout);
	const rows = Math.max(1, occupiedStackRows(ids, layout));
	return (
		<div
			className={`relative z-[11] grid w-full grid-cols-3 items-center gap-1 ${className}`}
			style={{ gridTemplateRows: `repeat(${rows}, auto)` }}
		>
			{ids.map((id) => {
				const { place, span } = itemTrack(id, layout);
				const row = (packed.get(id) ?? 0) + 1;
				return (
					<div
						key={id}
						className="min-h-0 min-w-0"
						style={{
							gridColumn: gridTrack(place, span),
							gridRow: `${row} / ${row + 1}`,
						}}
					>
						{render(id)}
					</div>
				);
			})}
		</div>
	);
}
