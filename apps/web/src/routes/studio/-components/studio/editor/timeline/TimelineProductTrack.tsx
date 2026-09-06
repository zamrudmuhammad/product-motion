import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuTrigger,
} from "@product-show/ui/components/dropdown-menu";
import type { PointerEvent } from "react";
import type { ProductItemData } from "../templates-engine";
import {
	DEFAULT_XFADE_SEC,
	timelineTrack,
	XFADE_PRESETS_SEC,
} from "../templates-engine";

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
						className={`pointer-events-none absolute top-0.5 bottom-0.5 flex min-w-0 items-center gap-1.5 overflow-hidden rounded-md bg-muted pr-6 ${range.index === 0 ? "pl-0" : "pl-4"}`}
						style={{
							left: `calc(${left}% + 1px)`,
							width: `calc(${width}% - 2px)`,
						}}
					>
						{product.image ? (
							<img
								src={product.image}
								alt=""
								className="pointer-events-none size-6 shrink-0 rounded object-cover"
							/>
						) : (
							<span className="pointer-events-none size-6 shrink-0 rounded bg-border" />
						)}
						<span className="pointer-events-none min-w-0 truncate text-[11px] font-medium leading-none text-foreground/80">
							{name}
						</span>
						<span className="pointer-events-none ml-auto shrink-0 rounded bg-background/70 px-1 text-[10px] font-semibold tabular-nums leading-none text-muted-foreground">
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
									className="pointer-events-auto flex size-full items-center justify-center rounded-md border-0 px-0.5 text-[10px] font-semibold tabular-nums outline-none bg-sky-500/30 text-sky-800 hover:bg-sky-500/40"
									aria-label={`Durasi transisi ${label}`}
									onPointerDown={(event) => event.stopPropagation()}
								>
									<span className={wide ? "" : "sr-only"}>{label}</span>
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
										Global
									</button>
									{XFADE_PRESETS_SEC.map((sec) => {
										const current =
											products[range.index]?.transitionSec ?? DEFAULT_XFADE_SEC;
										const selected = Math.abs(current - sec) < 0.05;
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
