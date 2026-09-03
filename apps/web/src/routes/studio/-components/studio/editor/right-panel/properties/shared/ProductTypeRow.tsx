import type { TemplateElementLayout } from "../../../templates-engine";
import {
	COPY_SIZE_OPTIONS,
	COPY_WEIGHT_OPTIONS,
} from "../../../templates-engine";

export function ProductTypeRow({
	label,
	id,
	layoutConfig,
	inherit,
	onUpdateLayout,
	showColor = true,
	showReset = true,
}: {
	label: string;
	id: "product_headline" | "product_desc" | "clipart_badge" | "logo";
	layoutConfig: TemplateElementLayout;
	inherit: { fontWeight: number; fontSize: number; color: string };
	onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void;
	showColor?: boolean;
	showReset?: boolean;
}) {
	const saved = layoutConfig.copyStyles?.[id];
	const value = { ...inherit, ...saved };
	const patch = (next: {
		fontWeight?: number;
		fontSize?: number;
		color?: string;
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
		</div>
	);
}
