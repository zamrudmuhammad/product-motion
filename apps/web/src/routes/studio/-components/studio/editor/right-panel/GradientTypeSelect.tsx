import { ArrowsClockwise, ArrowsLeftRight, Plus } from "@phosphor-icons/react";

export type GradientType = "linear" | "radial";

export type GradientTypeSelectProps = {
	type: GradientType;
	angle: number;
	onTypeChange: (type: GradientType) => void;
	onRotate: () => void;
	onReverse: () => void;
	onAddStop: () => void;
};

export function GradientTypeSelect({
	type,
	angle,
	onTypeChange,
	onRotate,
	onReverse,
	onAddStop,
}: GradientTypeSelectProps) {
	return (
		<div className="flex items-center justify-between">
			<select
				value={type}
				onChange={(e) => onTypeChange(e.target.value as GradientType)}
				aria-label="Gradient type"
				className="h-7 rounded-md border border-border bg-white px-2 text-[11px] font-medium text-foreground outline-none focus:border-foreground"
			>
				<option value="linear">Linear</option>
				<option value="radial">Radial</option>
			</select>

			<div className="flex items-center gap-1">
				{type === "linear" && (
					<button
						type="button"
						onClick={onRotate}
						aria-label={`Rotate angle (${angle}°)`}
						title={`Rotate angle (${angle}°)`}
						className="flex size-7 items-center justify-center rounded-md border border-border bg-white text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
					>
						<ArrowsClockwise className="size-3.5" />
					</button>
				)}
				<button
					type="button"
					onClick={onReverse}
					aria-label="Reverse gradient"
					title="Reverse gradient"
					className="flex size-7 items-center justify-center rounded-md border border-border bg-white text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
				>
					<ArrowsLeftRight className="size-3.5" />
				</button>
				<button
					type="button"
					onClick={onAddStop}
					aria-label="Add color stop"
					title="Add color stop"
					className="ml-1 flex size-7 items-center justify-center rounded-md border border-border bg-white text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
				>
					<Plus className="size-3.5" />
				</button>
			</div>
		</div>
	);
}
