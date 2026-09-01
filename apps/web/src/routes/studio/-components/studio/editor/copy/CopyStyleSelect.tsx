import {
	COPY_FONT_OPTIONS,
	COPY_WEIGHT_OPTIONS,
} from "../templates-engine/copy-style";
import type { CopyStyle } from "../templates-engine/types";

export function CopyStyleSelect({
	style,
	patchStyle,
	sizeOptions,
	lineHeightOptions,
}: {
	style: Required<CopyStyle>;
	patchStyle: (next: Partial<CopyStyle>) => void;
	sizeOptions: number[];
	lineHeightOptions: Array<{ id: number | "auto"; label: string }>;
}) {
	const lineHeightValue = String(style.lineHeight);

	return (
		<>
			<select
				value={style.fontFamily}
				onChange={(e) => patchStyle({ fontFamily: e.target.value })}
				aria-label="Font family"
				className="h-[22px] py-0 w-full rounded-md border border-border/70 bg-white px-2 text-[11px] outline-none"
			>
				{COPY_FONT_OPTIONS.map((font) => (
					<option key={font.id} value={font.id}>
						{font.label}
					</option>
				))}
			</select>

			<div className="grid grid-cols-[1fr_64px] gap-1">
				<select
					value={style.fontWeight}
					onChange={(e) => patchStyle({ fontWeight: Number(e.target.value) })}
					aria-label="Font weight"
					className="h-[22px] py-0 w-full rounded-md border border-border/70 bg-white px-2 text-[11px] outline-none"
				>
					{COPY_WEIGHT_OPTIONS.map((weight) => (
						<option key={weight.id} value={weight.id}>
							{weight.label}
						</option>
					))}
				</select>
				<select
					value={style.fontSize}
					onChange={(e) => patchStyle({ fontSize: Number(e.target.value) })}
					className="h-[22px] py-0 w-full rounded-md border border-border/70 bg-white px-1.5 text-[11px] outline-none"
					aria-label="Font size"
				>
					{sizeOptions.map((size) => (
						<option key={size} value={size}>
							{size}
						</option>
					))}
				</select>
			</div>

			<div className="grid grid-cols-2 gap-1">
				<select
					value={lineHeightValue}
					onChange={(e) => {
						const value = e.target.value;
						patchStyle({
							lineHeight: value === "auto" ? "auto" : Number(value),
						});
					}}
					className="h-[22px] py-0 rounded-md border border-border/70 bg-white px-2 text-[11px] outline-none"
					aria-label="Line height"
				>
					{lineHeightOptions.map((option) => (
						<option key={String(option.id)} value={option.id}>
							{option.label}
						</option>
					))}
				</select>
				<input
					type="number"
					value={style.letterSpacingPct}
					onChange={(e) =>
						patchStyle({ letterSpacingPct: Number(e.target.value) || 0 })
					}
					className="h-[22px] py-0 rounded-md border border-border/70 bg-white px-2 text-[10px] outline-none"
					placeholder="LS %"
					aria-label="Letter spacing"
				/>
			</div>
		</>
	);
}
