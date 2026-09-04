import type { FlutedGlassParams, LensMode } from "./fluted-glass.types";

interface Props {
	value: FlutedGlassParams;
	onChange: (patch: Partial<FlutedGlassParams>) => void;
}

function Slider({
	label,
	value,
	min,
	max,
	step,
	format,
	onChange,
}: {
	label: string;
	value: number;
	min: number;
	max: number;
	step: number;
	format: (v: number) => string;
	onChange: (v: number) => void;
}) {
	return (
		<div className="flex items-center justify-between gap-2">
			<span className="shrink-0 text-[11px] font-medium text-foreground">
				{label}
			</span>
			<div className="flex items-center gap-2">
				<span className="flex h-6 w-9 shrink-0 items-center justify-center rounded-md bg-muted/80 text-[10px] font-semibold text-foreground tabular-nums">
					{format(value)}
				</span>
				<input
					type="range"
					min={min}
					max={max}
					step={step}
					value={value}
					onChange={(e) => onChange(Number(e.target.value))}
					className="h-1.5 w-24 cursor-pointer appearance-none rounded-full bg-muted accent-foreground"
				/>
			</div>
		</div>
	);
}

export default function FlutedGlassSettings({ value, onChange }: Props) {
	return (
		<div className="space-y-2.5 pt-1">
			<div className="flex items-center justify-between gap-2">
				<span className="shrink-0 text-[11px] font-medium text-foreground">
					Lens Mode
				</span>
				<select
					value={value.lensMode ?? "cosine"}
					onChange={(e) => onChange({ lensMode: e.target.value as LensMode })}
					className="h-7 rounded-lg border border-border bg-white px-2.5 pr-7 text-[11px] font-medium text-foreground outline-none transition-colors hover:border-foreground/40 focus:border-foreground"
				>
					<option value="cosine">Cosine</option>
					<option value="curved">Curved</option>
					<option value="cylinder">Cylinder</option>
				</select>
			</div>

			<Slider
				label="Size"
				value={value.size ?? 20}
				min={2}
				max={64}
				step={1}
				format={(v) => String(v)}
				onChange={(v) => onChange({ size: v })}
			/>
			<Slider
				label="Curvature"
				value={value.curvature ?? 0.1}
				min={0.1}
				max={3.0}
				step={0.1}
				format={(v) => v.toFixed(1)}
				onChange={(v) => onChange({ curvature: v })}
			/>
			<Slider
				label="Blur"
				value={value.blur ?? 0.5}
				min={0.0}
				max={1.0}
				step={0.05}
				format={(v) => v.toFixed(2)}
				onChange={(v) => onChange({ blur: v })}
			/>
			<Slider
				label="Sheen"
				value={value.sheen ?? 0.2}
				min={0.0}
				max={1.0}
				step={0.05}
				format={(v) => `${Math.round(v * 100)}%`}
				onChange={(v) => onChange({ sheen: v })}
			/>
		</div>
	);
}
