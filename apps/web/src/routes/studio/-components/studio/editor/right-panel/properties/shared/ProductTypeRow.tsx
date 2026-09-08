import { Eye, EyeSlash } from "@phosphor-icons/react";
import { SegButton } from "../../../copy/CopyStyleButtons";
import type {
	CopyCase,
	TemplateElementLayout,
} from "../../../templates-engine";
import {
	COPY_SIZE_OPTIONS,
	COPY_WEIGHT_OPTIONS,
	resolveCopyStyle,
} from "../../../templates-engine";

const CASE_OPTIONS = [
	["none", "—"],
	["uppercase", "AG"],
	["lowercase", "ag"],
	["capitalize", "Ag"],
	["small-caps", "ᴀɢ"],
] as const;

export function ProductTypeRow({
	label,
	id,
	layoutConfig,
	inherit,
	onUpdateLayout,
	showColor = true,
	showReset = true,
	showCase = false,
	hidden,
	onToggleHidden,
}: {
	label: string;
	id:
		| "product_headline"
		| "product_desc"
		| "product_price"
		| "clipart_badge"
		| "logo";
	layoutConfig: TemplateElementLayout;
	inherit: { fontWeight: number; fontSize: number; color: string };
	onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void;
	showColor?: boolean;
	showReset?: boolean;
	/** Adds a Case (uppercase/lowercase/capitalize/small-caps) toggle row — only Name/Desc/Price opt in, not badge/logo. */
	showCase?: boolean;
	/** When passed together with onToggleHidden, shows a show/hide eye toggle in the row header. */
	hidden?: boolean;
	onToggleHidden?: () => void;
}) {
	const saved = layoutConfig.copyStyles?.[id];
	// textCase's own default (e.g. Name defaults to uppercase, Desc/Price to
	// none) lives in COPY_STYLE_DEFAULTS via resolveCopyStyle, same source the
	// actual render (ProductInfoBlock) reads from — so the toggle shown here
	// always matches what's really on screen.
	const value = {
		...inherit,
		textCase: resolveCopyStyle(id, layoutConfig).textCase,
		...saved,
	};
	const patch = (next: {
		fontWeight?: number;
		fontSize?: number;
		color?: string;
		textCase?: CopyCase;
	}) => {
		onUpdateLayout({
			copyStyles: {
				...layoutConfig.copyStyles,
				[id]: { ...saved, ...next },
			},
		});
	};
	const reset = () => {
		const copyStyles = { ...layoutConfig.copyStyles };
		delete copyStyles[id];
		onUpdateLayout({ copyStyles });
	};
	const sizes = [...new Set([value.fontSize, ...COPY_SIZE_OPTIONS])].sort(
		(a, b) => a - b,
	);
	return (
		<div className="space-y-1">
			<div className="flex items-center justify-between">
				<span className="text-[10px] font-semibold text-muted-foreground">
					{label}
				</span>
				<div className="flex items-center gap-2">
					{onToggleHidden && (
						<button
							type="button"
							onClick={onToggleHidden}
							className={`inline-flex size-5 shrink-0 items-center justify-center rounded-sm ${
								hidden
									? "text-rose-400"
									: "text-muted-foreground hover:text-foreground"
							}`}
							aria-label={
								hidden ? `Tampilkan ${label}` : `Sembunyikan ${label}`
							}
						>
							{hidden ? (
								<EyeSlash className="size-3.5" />
							) : (
								<Eye className="size-3.5" />
							)}
						</button>
					)}
					{showReset && (
						<button
							type="button"
							onClick={reset}
							disabled={!saved}
							className="text-[10px] font-medium text-muted-foreground hover:text-foreground disabled:opacity-30"
						>
							Reset
						</button>
					)}
				</div>
			</div>
			<div
				className={`grid gap-1 ${showColor ? "grid-cols-[1fr_44px_28px]" : "grid-cols-[1fr_44px]"}`}
			>
				<select
					value={value.fontWeight}
					onChange={(e) => patch({ fontWeight: Number(e.target.value) })}
					aria-label="Font weight"
					className="h-7 rounded-md border border-border/70 bg-white px-1 text-[10px] outline-none"
				>
					{COPY_WEIGHT_OPTIONS.map((weight) => (
						<option key={weight.id} value={weight.id}>
							{weight.label}
						</option>
					))}
				</select>
				<select
					value={value.fontSize}
					onChange={(e) => patch({ fontSize: Number(e.target.value) })}
					aria-label="Font size"
					className="h-7 rounded-md border border-border/70 bg-white px-1 text-[10px] outline-none"
				>
					{sizes.map((size) => (
						<option key={size} value={size}>
							{size}
						</option>
					))}
				</select>
				{showColor && (
					<input
						type="color"
						value={value.color.slice(0, 7)}
						onChange={(e) => patch({ color: e.target.value })}
						aria-label="Color"
						className="size-7 cursor-pointer rounded-sm border-0 bg-transparent p-0"
					/>
				)}
			</div>
			{showCase && (
				<div className="flex min-w-0 rounded-md bg-muted p-0.5">
					{CASE_OPTIONS.map(([caseId, caseLabel]) => (
						<SegButton
							key={caseId}
							active={value.textCase === caseId}
							onClick={() => patch({ textCase: caseId as CopyCase })}
						>
							{caseLabel}
						</SegButton>
					))}
				</div>
			)}
		</div>
	);
}
