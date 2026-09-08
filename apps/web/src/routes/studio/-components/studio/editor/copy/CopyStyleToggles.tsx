import {
	AlignLeft,
	AlignRight,
	TextAlignCenter,
	TextAlignJustify,
	TextStrikethrough,
	TextUnderline,
} from "@phosphor-icons/react";
import type {
	CopyCase,
	CopyDecoration,
	CopyItemId,
	CopyStyle,
	TemplateElementLayout,
} from "../templates-engine";
import { resolveButtonFill } from "../templates-engine";
import { SegButton } from "./CopyStyleButtons";

export function CopyStyleToggles({
	itemId,
	style,
	layoutConfig,
	patchStyle,
}: {
	itemId: CopyItemId;
	style: Required<CopyStyle>;
	layoutConfig: TemplateElementLayout;
	patchStyle: (next: Partial<CopyStyle>) => void;
}) {
	return (
		<>
			<div className="flex items-center gap-2">
				<span className="w-14 shrink-0 text-[10px] text-muted-foreground">
					Align
				</span>
				<div className="flex min-w-0 flex-1 rounded-md bg-muted p-0.5">
					{(
						[
							["auto", "Auto", "Auto: ikut posisi kotak (Position) di atas"],
							["left", <AlignLeft key="l" className="size-3.5" />, "Rata kiri"],
							[
								"center",
								<TextAlignCenter key="c" className="size-3.5" />,
								"Rata tengah",
							],
							[
								"right",
								<AlignRight key="r" className="size-3.5" />,
								"Rata kanan",
							],
							[
								"justify",
								<TextAlignJustify key="j" className="size-3.5" />,
								"Rata kiri-kanan — hanya terlihat efeknya pada teks yang membungkus ke banyak baris",
							],
						] as const
					).map(([id, icon, title]) => (
						<SegButton
							key={id}
							active={
								(layoutConfig.copyStyles?.[itemId]?.align ?? "auto") === id
							}
							onClick={() => patchStyle({ align: id })}
							title={title}
						>
							{icon}
						</SegButton>
					))}
				</div>
			</div>

			<div className="flex items-center gap-2">
				<span className="w-14 shrink-0 text-[10px] text-muted-foreground">
					Decor
				</span>
				<div className="flex min-w-0 flex-1 rounded-md bg-muted p-0.5">
					<SegButton
						active={style.decoration === "none"}
						onClick={() => patchStyle({ decoration: "none" })}
					>
						—
					</SegButton>
					<SegButton
						active={style.decoration === "underline"}
						onClick={() =>
							patchStyle({ decoration: "underline" as CopyDecoration })
						}
					>
						<TextUnderline className="size-3.5" />
					</SegButton>
					<SegButton
						active={style.decoration === "line-through"}
						onClick={() => patchStyle({ decoration: "line-through" })}
					>
						<TextStrikethrough className="size-3.5" />
					</SegButton>
				</div>
			</div>

			<div className="flex items-center gap-2">
				<span className="w-14 shrink-0 text-[10px] text-muted-foreground">
					Case
				</span>
				<div className="flex min-w-0 flex-1 rounded-md bg-muted p-0.5">
					{(
						[
							["none", "—"],
							["uppercase", "AG"],
							["lowercase", "ag"],
							["capitalize", "Ag"],
							["small-caps", "ᴀɢ"],
						] as const
					).map(([id, caseLabel]) => (
						<SegButton
							key={id}
							active={style.textCase === id}
							onClick={() => patchStyle({ textCase: id as CopyCase })}
						>
							{caseLabel}
						</SegButton>
					))}
				</div>
			</div>

			<div className="flex items-center gap-2">
				<span className="w-14 shrink-0 text-[10px] text-muted-foreground">
					Color
				</span>
				<div className="flex h-[22px] py-0 min-w-0 flex-1 items-center gap-1.5 rounded-md border border-border/70 px-1.5">
					<input
						type="color"
						value={style.color}
						onChange={(e) => patchStyle({ color: e.target.value })}
						aria-label="Text color"
						className="size-4 cursor-pointer rounded-sm border-0 bg-transparent p-0"
					/>
					<span className="truncate text-[10px] font-medium uppercase text-foreground">
						{style.color}
					</span>
				</div>
			</div>
			{style.display === "button" && (
				<div className="flex items-center gap-2">
					<span className="w-14 shrink-0 text-[10px] text-muted-foreground">
						Fill
					</span>
					<div className="flex h-[22px] py-0 min-w-0 flex-1 items-center gap-1.5 rounded-md border border-border/70 px-1.5">
						<input
							type="color"
							value={resolveButtonFill(style)}
							onChange={(e) => patchStyle({ backgroundColor: e.target.value })}
							aria-label="Button fill"
							className="size-4 cursor-pointer rounded-sm border-0 bg-transparent p-0"
						/>
						<span className="truncate text-[10px] font-medium uppercase text-foreground">
							{style.backgroundColor || `Auto ${resolveButtonFill(style)}`}
						</span>
					</div>
				</div>
			)}
		</>
	);
}
