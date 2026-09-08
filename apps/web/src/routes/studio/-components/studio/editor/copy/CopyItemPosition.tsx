import {
	AlignCenterHorizontal,
	AlignLeft,
	AlignRight,
} from "@phosphor-icons/react";
import type {
	CopyItemId,
	CopyStyle,
	TemplateElementLayout,
} from "../templates-engine";
import { resolveCopyStyle } from "../templates-engine";
import { PlaceBtn } from "./CopyStyleButtons";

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
							disabled={colSpan === 3 || (colSpan === 2 && id === "center")}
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
						// Fixed meaning regardless of Position: segment N is always
						// "N+1 columns" — it must NOT shift with placement, or the
						// same segment yields a different width depending on which
						// Position button happens to be active (confusing/unpredictable).
						const span = (cell + 1) as 1 | 2 | 3;
						// Cumulative, left-to-right, fixed — NOT tied to placement (that
						// was the original bug). Width is a quantity (1/2/3 columns), so
						// filling up to the selected span reads as "how much" at a
						// glance, unlike Position's mutually-exclusive single highlight.
						const filled = span <= colSpan;
						return (
							<button
								key={cell}
								type="button"
								aria-label={span === 3 ? "Full width" : `${span} columns`}
								title={span === 3 ? "3 columns" : `${span} columns`}
								onClick={() => patch({ colSpan: span })}
								className={`min-w-0 flex-1 rounded-md ${filled ? "bg-[#0A6CFF]" : "bg-[#0A6CFF]/20"}`}
							/>
						);
					})}
				</div>
			</div>
		</div>
	);
}
