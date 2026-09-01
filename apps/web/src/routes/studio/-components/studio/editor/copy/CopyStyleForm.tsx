import {
	COPY_LINE_HEIGHT_OPTIONS,
	COPY_SIZE_OPTIONS,
	resolveCopyStyle,
} from "../templates-engine/copy-style";
import type {
	CopyDisplay,
	CopyItemId,
	CopyStyle,
	TemplateElementLayout,
} from "../templates-engine/types";
import { CopyItemPosition } from "./CopyItemPosition";
import { SegButton } from "./CopyStyleButtons";
import { CopyStyleSelect } from "./CopyStyleSelect";
import { CopyStyleToggles } from "./CopyStyleToggles";

export function CopyStyleForm({
	itemId,
	layoutConfig,
	onUpdateLayout,
}: {
	itemId: CopyItemId;
	layoutConfig: TemplateElementLayout;
	onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void;
}) {
	const style = resolveCopyStyle(itemId, layoutConfig);
	const showDisplay =
		itemId !== "clipart_badge" &&
		itemId !== "product_headline" &&
		itemId !== "product_desc";

	const patchStyle = (next: Partial<CopyStyle>) => {
		onUpdateLayout({
			copyStyles: {
				...layoutConfig.copyStyles,
				[itemId]: { ...layoutConfig.copyStyles?.[itemId], ...next },
			},
		});
	};

	const label =
		itemId === "title" ? "Headline" : itemId === "cta" ? "CTA" : "Badge";

	const sizeOptions: number[] = (
		COPY_SIZE_OPTIONS as readonly number[]
	).includes(style.fontSize)
		? [...COPY_SIZE_OPTIONS]
		: [...COPY_SIZE_OPTIONS, style.fontSize].sort((a, b) => a - b);

	const lineHeightValue = String(style.lineHeight);
	const lineHeightOptions: Array<{ id: number | "auto"; label: string }> =
		COPY_LINE_HEIGHT_OPTIONS.some(
			(option) => String(option.id) === lineHeightValue,
		)
			? [...COPY_LINE_HEIGHT_OPTIONS]
			: [
					...COPY_LINE_HEIGHT_OPTIONS,
					{
						id: style.lineHeight,
						label:
							style.lineHeight === "auto" ? "Auto" : `${style.lineHeight}×`,
					},
				];

	return (
		<>
			<div className="mb-3">
				<CopyItemPosition
					itemId={itemId}
					layoutConfig={layoutConfig}
					onUpdateLayout={onUpdateLayout}
				/>
			</div>
			<div className="mb-2 flex items-center justify-between gap-2">
				<span className="text-[12px] font-semibold text-foreground">
					Typography
				</span>
				{showDisplay ? (
					<div className="flex rounded-md bg-muted p-0.5">
						<SegButton
							active={style.display === "text"}
							onClick={() => patchStyle({ display: "text" as CopyDisplay })}
							className="px-2"
						>
							Text
						</SegButton>
						<SegButton
							active={style.display === "button"}
							onClick={() => patchStyle({ display: "button" })}
							className="px-2"
						>
							Btn
						</SegButton>
					</div>
				) : (
					<span className="text-[10px] font-medium text-muted-foreground">
						{label}
					</span>
				)}
			</div>
			<div className="space-y-1">
				<CopyStyleSelect
					style={style}
					patchStyle={patchStyle}
					sizeOptions={sizeOptions}
					lineHeightOptions={lineHeightOptions}
				/>
				<CopyStyleToggles
					itemId={itemId}
					style={style}
					layoutConfig={layoutConfig}
					patchStyle={patchStyle}
				/>
			</div>
		</>
	);
}
