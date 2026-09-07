import { WaveSine } from "@phosphor-icons/react";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuTrigger,
} from "@product-show/ui/components/dropdown-menu";
import type { PointerEvent } from "react";
import type { ProductItemData } from "../templates-engine";
import { timelineTrack, XFADE_PRESETS_SEC } from "../templates-engine";

export interface TimelineProductTrackProps {
	products: ProductItemData[];
	durationSec: number;
	/** Project default from cardTransition — keeps the timeline WYSIWYG. */
	defaultXfadeSecs?: number;
	xfadeMenuIndex: number | null;
	onXfadeMenuChange: (index: number | null) => void;
	handleHoldPointerDown: (
		event: PointerEvent<HTMLButtonElement>,
		boundaryIndex: number,
		mode: "start" | "end",
	) => void;
	applyXfadeSec: (index: number, seconds: number) => void;
	applyGlobalXfade: (index: number) => void;
}

export function TimelineProductTrack({
	products,
	durationSec,
	defaultXfadeSecs,
	xfadeMenuIndex,
	onXfadeMenuChange,
	handleHoldPointerDown,
	applyXfadeSec,
	applyGlobalXfade,
}: TimelineProductTrackProps) {
	const { holdRanges, xfadeRanges } = timelineTrack(products, durationSec, {
		defaultXfadeSecs,
	});

	return (
		<>
			{holdRanges.map((range) => {
				const product = products[range.index];
				if (!product || range.spanSec <= 0) return null;
				const left = (range.startSec / durationSec) * 100;
				const width = (range.spanSec / durationSec) * 100;
				const name = (
					product.description ||
					product.headline ||
					"Produk"
				).trim();
				return (
					<div
						key={product.id}
						className={`pointer-events-none absolute top-0.5 bottom-0.5 flex min-w-0 flex-col justify-center gap-0.5 overflow-hidden rounded-md border border-border/60 bg-white py-1 shadow-xs pr-6 ${range.index === 0 ? "pl-2" : "pl-4"}`}
						style={{
							left: `calc(${left}% + 1px)`,
							width: `calc(${width}% - 2px)`,
						}}
					>
						<div className="pointer-events-none flex min-w-0 items-center gap-1.5">
							{product.image ? (
								<img
									src={product.image}
									alt=""
									className="pointer-events-none size-4 shrink-0 rounded-sm object-cover"
								/>
							) : (
								<span className="pointer-events-none size-4 shrink-0 rounded-sm bg-border" />
							)}
							<span className="pointer-events-none min-w-0 truncate text-[10px] font-medium leading-none text-foreground/90">
								{name}
							</span>
						</div>
						<span className="pointer-events-none truncate pl-0.5 text-[9px] font-semibold tabular-nums leading-none text-muted-foreground">
							{range.spanSec.toFixed(1)}s
						</span>
						{range.index > 0 && (
							<button
								type="button"
								aria-label="Geser awal produk"
								className="pointer-events-auto group/handle absolute inset-y-1 left-0 z-[40] w-3 cursor-ew-resize touch-none border-0 bg-transparent p-0"
								onPointerDown={(event) =>
									handleHoldPointerDown(event, range.index, "start")
								}
							>
								<span className="absolute left-1/2 top-1/2 h-4/5 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-neutral-500 group-hover/handle:bg-neutral-600" />
							</button>
						)}
						{range.index < products.length - 1 && (
							<button
								type="button"
								aria-label="Geser akhir produk"
								className="pointer-events-auto group/handle absolute inset-y-1 right-0 z-[40] w-3 cursor-ew-resize touch-none border-0 bg-transparent p-0"
								onPointerDown={(event) =>
									handleHoldPointerDown(event, range.index, "end")
								}
							>
								<span className="absolute left-1/2 top-1/2 h-4/5 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-neutral-500 group-hover/handle:bg-neutral-600" />
							</button>
						)}
					</div>
				);
			})}
			{xfadeRanges.map((range) => {
				if (range.spanSec <= 0) return null;
				const left = (range.startSec / durationSec) * 100;
				const width = (range.spanSec / durationSec) * 100;
				const label = `${range.spanSec.toFixed(1)}s`;
				const wide = width >= 4;
				return (
					<div key={`xfade-${products[range.index]?.id ?? range.index}`}>
						<div
							className="absolute top-0.5 bottom-0.5 z-[30] overflow-hidden rounded-md"
							style={{
								left: `clamp(0.25rem, ${left + width / 2}%, calc(100% - 0.25rem))`,
								width: `max(${width}%, 0.25rem)`,
								transform: "translateX(-50%)",
							}}
							title={`Transisi ${label}`}
						>
							<DropdownMenu
								open={xfadeMenuIndex === range.index}
								onOpenChange={(open) =>
									onXfadeMenuChange(open ? range.index : null)
								}
							>
								<DropdownMenuTrigger
									className="pointer-events-auto flex size-full flex-col items-center justify-center gap-0.5 rounded-md border border-border/60 bg-white px-0.5 text-[10px] font-semibold tabular-nums text-muted-foreground outline-none hover:bg-muted"
									aria-label={`Durasi transisi ${label}`}
									onPointerDown={(event) => event.stopPropagation()}
								>
									<WaveSine
										className="size-2.5 shrink-0 text-muted-foreground/70"
										aria-hidden
									/>
									<span
										className={`text-[9px] font-semibold leading-none tabular-nums ${wide ? "" : "sr-only"}`}
									>
										{label}
									</span>
								</DropdownMenuTrigger>
								<DropdownMenuContent
									align="center"
									side="top"
									sideOffset={6}
									className="w-24 min-w-24 p-1 text-[11px]"
								>
									<p className="mb-1 px-1 text-[10px] font-medium text-muted-foreground">
										Transisi
									</p>
									<button
										type="button"
										onClick={() => applyGlobalXfade(range.index)}
										className={`w-full rounded-md px-2 py-1 text-[11px] font-medium tabular-nums ${
											products[range.index]?.transitionSec == null
												? "bg-primary text-primary-foreground"
												: "text-foreground hover:bg-muted"
										}`}
									>
										Auto
									</button>
									{((): number[] => {
										// Full slider range + the product's explicit override
										// (slider values land on the 0.05 grid, which the menu
										// list does not fully enumerate).
										const override = products[range.index]?.transitionSec;
										const options: number[] = [...XFADE_PRESETS_SEC];
										if (
											override != null &&
											!options.some(
												(option) => Math.abs(option - override) < 0.001,
											)
										)
											options.push(override);
										return options.sort((a, b) => a - b);
									})().map((sec) => {
										// Only highlight when the product has an explicit
										// override — with Global selected no value chip may
										// light up (the global setting owns the timing).
										const override = products[range.index]?.transitionSec;
										const selected =
											override != null && Math.abs(override - sec) < 0.05;
										return (
											<button
												key={sec}
												type="button"
												onClick={() => applyXfadeSec(range.index, sec)}
												className={`w-full rounded-md px-2 py-1 text-[11px] font-medium tabular-nums ${
													selected
														? "bg-primary text-primary-foreground"
														: "text-foreground hover:bg-muted"
												}`}
											>
												{sec}s
											</button>
										);
									})}
								</DropdownMenuContent>
							</DropdownMenu>
						</div>
					</div>
				);
			})}
		</>
	);
}
