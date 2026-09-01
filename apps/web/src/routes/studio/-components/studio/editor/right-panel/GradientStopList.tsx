import { Minus } from "@phosphor-icons/react";
import type { GradientStop } from "./gradient-helpers";

export type GradientStopListProps = {
	stops: GradientStop[];
	sortedStops: GradientStop[];
	selectedId: string;
	onSelectStop: (id: string) => void;
	onUpdateStop: (id: string, patch: Partial<GradientStop>) => void;
	onRemoveStop: (id: string) => void;
};

export function GradientStopList({
	stops,
	sortedStops,
	selectedId,
	onSelectStop,
	onUpdateStop,
	onRemoveStop,
}: GradientStopListProps) {
	return (
		<div className="space-y-0 rounded-lg border border-border p-0">
			{sortedStops.map((s, i) => {
				const selected = s.id === selectedId;
				const isLast = i === sortedStops.length - 1;
				return (
					<div
						key={s.id}
						className={`flex items-center p-1 transition-colors ${
							isLast ? "" : "pb-0"
						} ${selected ? "bg-muted/30" : "hover:bg-muted/20"}`}
					>
						<button
							type="button"
							onClick={() => onSelectStop(s.id)}
							className={`w-10 shrink-0 pl-1 text-center text-[11px] font-medium ${
								selected ? "text-foreground" : "text-muted-foreground"
							}`}
							aria-label={`Gradient stop at ${s.pos}%`}
						>
							{s.pos}%
						</button>

						<div className="flex h-6 items-stretch overflow-hidden rounded-md border border-border bg-white focus-within:border-foreground">
							<label
								htmlFor={`stop-color-${s.id}`}
								className="relative w-7 shrink-0 cursor-pointer border-r border-border bg-muted-foreground/15"
							>
								<span
									className="absolute inset-0"
									style={{ background: s.color }}
								/>
								<input
									id={`stop-color-${s.id}`}
									type="color"
									value={s.color}
									onChange={(e) =>
										onUpdateStop(s.id, { color: e.target.value.toUpperCase() })
									}
									onClick={(e) => e.stopPropagation()}
									aria-label="Color"
									className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
								/>
							</label>
							<input
								type="text"
								value={s.color.replace("#", "").toUpperCase()}
								onChange={(e) => {
									const v = e.target.value
										.replace(/[^0-9A-Fa-f]/g, "")
										.slice(0, 6);
									if (v.length === 6 || v.length === 3)
										onUpdateStop(s.id, { color: `#${v}` });
									else if (v.length === 0)
										onUpdateStop(s.id, { color: "#000000" });
								}}
								onClick={(e) => e.stopPropagation()}
								className="w-[66px] border-0 bg-transparent px-1.5 text-[11px] font-medium uppercase tracking-wide outline-none placeholder:text-muted-foreground"
								spellCheck={false}
								aria-label="Hex color"
							/>
						</div>

						<div className="ml-1 flex h-6 items-stretch overflow-hidden rounded-md border border-border bg-white focus-within:border-foreground">
							<input
								type="number"
								min={0}
								max={100}
								value={s.opacity}
								onChange={(e) =>
									onUpdateStop(s.id, {
										opacity: Math.max(
											0,
											Math.min(100, Number(e.target.value) || 0),
										),
									})
								}
								onClick={(e) => e.stopPropagation()}
								className="w-10 border-0 bg-transparent px-1 text-center text-[11px] font-medium outline-none placeholder:text-muted-foreground [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
								aria-label="Opacity percent"
							/>
							<span className="flex items-center border-l border-border pr-1.5 pl-1 text-[9px] text-muted-foreground">
								%
							</span>
						</div>

						<button
							type="button"
							onClick={(e) => {
								e.stopPropagation();
								onRemoveStop(s.id);
							}}
							disabled={stops.length <= 2}
							aria-label="Remove stop"
							className="ml-auto rounded p-1 text-muted-foreground/60 transition-colors hover:bg-muted hover:text-foreground disabled:opacity-30"
						>
							<Minus className="size-3.5" weight="bold" />
						</button>
					</div>
				);
			})}
		</div>
	);
}
