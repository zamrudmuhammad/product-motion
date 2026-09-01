import {
	AlignCenterHorizontal,
	AlignLeft,
	AlignRight,
} from "@phosphor-icons/react";
import { resolveCopyStyle } from "../templates-engine/copy-style";
import type {
	CopyItemId,
	CopyStyle,
	TemplateElementLayout,
} from "../templates-engine/types";
import { PlaceBtn } from "./CopyStyleButtons";

function spanFill(place: "left" | "center" | "right", span: 1 | 2 | 3) {
	if (span === 3) return [true, true, true];
	if (place === "left") return [true, span === 2, false];
	if (place === "right") return [false, span === 2, true];
	return span === 2 ? [true, true, false] : [false, true, false];
}

function spanFromCell(
	place: "left" | "center" | "right",
	cell: 0 | 1 | 2,
): 1 | 2 | 3 {
	if (place === "left") return (cell + 1) as 1 | 2 | 3;
	if (place === "right") return (3 - cell) as 1 | 2 | 3;
	if (cell === 1) return 1;
	if (cell === 0) return 2;
	return 3;
}

export function CopyItemPosition({
	itemId,
	layoutConfig,
	onUpdateLayout,
}: {
	itemId: CopyItemId;
	layoutConfig: TemplateElementLayout;
	onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void;
}) {
	const styleId = itemId === "product_info" ? "product_headline" : itemId;
	const style = resolveCopyStyle(styleId, layoutConfig);
	const placement =
		style.placement === "right" || style.placement === "center"
			? style.placement
			: "left";
	const colSpan =
		style.colSpan === 1 || style.colSpan === 3 ? style.colSpan : 2;
	const fill = spanFill(placement, colSpan);
	const patch = (next: Partial<CopyStyle>) => {
		onUpdateLayout({
			copyStyles: {
				...layoutConfig.copyStyles,
				[styleId]: { ...layoutConfig.copyStyles?.[styleId], ...next },
			},
		});
	};
	return (
		<div
			onPointerDown={(event) => event.stopPropagation()}
			className="grid grid-cols-2 gap-2"
		>
			<div className="space-y-0.5">
				<div className="text-[10px] font-medium text-muted-foreground">
					Position
				</div>
				<div className="flex gap-0.5">
					{(
						[
							[
								"left",
								<AlignLeft key="l" className="size-3.5" />,
								"Align left",
							],
							[
								"center",
								<AlignCenterHorizontal key="c" className="size-3.5" />,
								"Align center",
							],
							[
								"right",
								<AlignRight key="r" className="size-3.5" />,
								"Align right",
							],
						] as const
					).map(([id, icon, label]) => (
						<PlaceBtn
							key={id}
							active={placement === id}
							onClick={() => patch({ placement: id })}
							label={label}
						>
							{icon}
						</PlaceBtn>
					))}
				</div>
			</div>
			<div className="space-y-0.5">
				<div className="text-[10px] font-medium text-muted-foreground">
					Width
				</div>
				<div className="flex h-[22px] gap-0.5 rounded-lg bg-[#E0F1FF] p-0.5">
					{([0, 1, 2] as const).map((cell) => {
						const span = spanFromCell(placement, cell);
						return (
							<button
								key={cell}
								type="button"
								aria-label={span === 3 ? "Full width" : `${span} columns`}
								title={span === 3 ? "3 columns" : `${span} columns`}
								onClick={() => patch({ colSpan: span })}
								className={`min-w-0 flex-1 rounded-md ${fill[cell] ? "bg-[#0A6CFF]" : "bg-[#0A6CFF]/20"} ${
									colSpan === span ? "outline outline-1 outline-[#0A6CFF]" : ""
								}`}
							/>
						);
					})}
				</div>
			</div>
		</div>
	);
}
