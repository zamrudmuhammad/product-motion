/**
 * Shared numeric slider row (label + value badge + range input) for the
 * studio panels. Used by shader settings and the Layout panel — add new
 * numeric knobs here instead of re-declaring local slider components.
 */
export function NumberSlider({
	label,
	value,
	min = 0,
	max = 100,
	step = 1,
	steps,
	format = String,
	onChange,
}: {
	label: string;
	value: number;
	min?: number;
	max?: number;
	step?: number;
	/** Snap ladder: slider moves across indices and the value becomes steps[i] (e.g. [2, 4, 8, 16]). */
	steps?: readonly number[];
	format?: (value: number) => string;
	onChange: (value: number) => void;
}) {
	const snap = steps
		? {
				index: steps.reduce(
					(best, v, i) =>
						Math.abs(v - value) < Math.abs(steps[best] - value) ? i : best,
					0,
				),
				ladder: steps,
			}
		: undefined;
	return (
		<div className="flex items-center justify-between gap-2">
			<span className="shrink-0 text-[11px] font-medium text-foreground">
				{label}
			</span>
			<div className="flex items-center gap-2">
				<span className="flex h-6 w-9 shrink-0 items-center justify-center rounded-md bg-muted/80 text-[10px] font-semibold text-foreground tabular-nums">
					{format(snap ? snap.ladder[snap.index] : value)}
				</span>
				<input
					type="range"
					aria-label={label}
					min={snap ? 0 : min}
					max={snap ? snap.ladder.length - 1 : max}
					step={snap ? 1 : step}
					value={snap ? snap.index : value}
					onChange={(e) =>
						onChange(
							snap
								? snap.ladder[Number(e.target.value)]
								: Number(e.target.value),
						)
					}
					className="h-1.5 w-24 cursor-pointer appearance-none rounded-full bg-muted accent-foreground"
				/>
			</div>
		</div>
	);
}
