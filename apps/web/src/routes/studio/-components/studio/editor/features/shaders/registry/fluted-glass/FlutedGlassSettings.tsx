import { NumberSlider } from "../../../../../common/NumberSlider";
import type { FlutedGlassParams, LensMode } from "./fluted-glass.types";

interface Props {
	value: FlutedGlassParams;
	onChange: (patch: Partial<FlutedGlassParams>) => void;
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

			<NumberSlider
				label="Size"
				value={value.size ?? 20}
				min={2}
				max={64}
				step={1}
				format={(v) => String(v)}
				onChange={(v) => onChange({ size: v })}
			/>
			<NumberSlider
				label="Curvature"
				value={value.curvature ?? 0.1}
				min={0.1}
				max={3.0}
				step={0.1}
				format={(v) => v.toFixed(1)}
				onChange={(v) => onChange({ curvature: v })}
			/>
			<NumberSlider
				label="Blur"
				value={value.blur ?? 0.5}
				min={0.0}
				max={1.0}
				step={0.05}
				format={(v) => v.toFixed(2)}
				onChange={(v) => onChange({ blur: v })}
			/>
			<NumberSlider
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
