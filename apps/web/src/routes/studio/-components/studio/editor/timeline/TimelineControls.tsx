import { CaretDown, CaretUp } from "@phosphor-icons/react";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuTrigger,
} from "@product-show/ui/components/dropdown-menu";
import type { Dispatch, SetStateAction } from "react";
import { useState } from "react";
import {
	clampDurationSec,
	DURATION_PRESETS_SEC,
	MIN_DURATION_SEC,
	PREVIEW_FPS_OPTIONS,
	type PreviewFps,
} from "../timeline-constants";

export interface TimelineControlsProps {
	isCollapsed: boolean;
	setIsCollapsed: Dispatch<SetStateAction<boolean>>;
	durationSec: number;
	onDurationChange: (durationSec: number) => void;
	previewFps: PreviewFps;
	onPreviewFpsChange: (fps: PreviewFps) => void;
}

export function TimelineControls({
	isCollapsed,
	setIsCollapsed,
	durationSec,
	onDurationChange,
	previewFps,
	onPreviewFpsChange,
}: TimelineControlsProps) {
	const [durationMenuOpen, setDurationMenuOpen] = useState(false);
	const [durationDraft, setDurationDraft] = useState(String(durationSec));

	const commitDuration = (raw: string) => {
		const parsed = Number.parseInt(raw, 10);
		const next = clampDurationSec(parsed);
		onDurationChange(next);
		setDurationDraft(String(next));
	};

	return (
		<div
			data-timeline="controls"
			className="flex w-14 shrink-0 flex-col items-stretch gap-1.5 border-l border-border/50 px-1 py-2"
		>
			<button
				type="button"
				onClick={() => setIsCollapsed((prev) => !prev)}
				className="inline-flex h-6 w-full items-center justify-center gap-0.5 rounded-md border border-border/60 bg-muted/50 px-1 text-[10px] font-semibold tabular-nums text-foreground outline-none hover:bg-muted"
				aria-label={isCollapsed ? "Buka timeline" : "Tutup timeline"}
				aria-expanded={!isCollapsed}
			>
				{isCollapsed ? (
					<CaretUp className="size-2.5 text-muted-foreground" />
				) : (
					<CaretDown className="size-2.5 text-muted-foreground" />
				)}
			</button>
			<DropdownMenu
				open={durationMenuOpen}
				onOpenChange={(open) => {
					setDurationMenuOpen(open);
					if (open) setDurationDraft(String(durationSec));
				}}
			>
				<DropdownMenuTrigger
					className="inline-flex h-8 w-full items-center justify-center gap-0.5 rounded-md border border-border/60 bg-muted/50 px-1 text-[10px] font-semibold tabular-nums text-foreground outline-none hover:bg-muted"
					aria-label="Pilih durasi"
				>
					{durationSec}s
					<CaretDown className="size-2.5 text-muted-foreground" />
				</DropdownMenuTrigger>
				<DropdownMenuContent
					align="end"
					side="left"
					sideOffset={8}
					className="w-24 min-w-24 p-1 text-[11px]"
				>
					<p className="mb-1 px-1 text-[10px] font-medium text-muted-foreground">
						Durasi
					</p>
					<div className="flex flex-col gap-px">
						{DURATION_PRESETS_SEC.map((sec) => {
							const selected = durationSec === sec;
							return (
								<button
									key={sec}
									type="button"
									onClick={() => {
										onDurationChange(sec);
										setDurationDraft(String(sec));
										setDurationMenuOpen(false);
									}}
									className={`w-full rounded-md px-2 py-1 text-[11px] font-medium tabular-nums transition-colors ${
										selected
											? "bg-primary text-primary-foreground"
											: "text-foreground hover:bg-muted"
									}`}
								>
									{sec}s
								</button>
							);
						})}
					</div>
					<div
						className="mt-1.5 border-t border-border/50 pt-1.5"
						onPointerDown={(event) => event.stopPropagation()}
					>
						<div className="flex items-center gap-1 rounded-md border border-border bg-background px-1.5">
							<input
								type="text"
								inputMode="numeric"
								pattern="[0-9]*"
								aria-label="Durasi custom (detik)"
								value={durationDraft}
								onChange={(event) => {
									const digits = event.target.value
										.replace(/[^\d]/g, "")
										.slice(0, 2);
									setDurationDraft(digits);
									const parsed = Number.parseInt(digits, 10);
									if (Number.isFinite(parsed) && parsed >= MIN_DURATION_SEC) {
										onDurationChange(clampDurationSec(parsed));
									}
								}}
								onBlur={() => commitDuration(durationDraft)}
								onKeyDown={(event) => {
									event.stopPropagation();
									if (event.key === "Enter") {
										commitDuration(durationDraft);
										setDurationMenuOpen(false);
									}
								}}
								className="h-7 min-w-0 flex-1 bg-transparent text-center text-[11px] font-medium tabular-nums outline-none"
							/>
							<span className="text-[10px] font-semibold text-muted-foreground">
								s
							</span>
						</div>
					</div>
				</DropdownMenuContent>
			</DropdownMenu>
			<p className="text-center text-[8px] font-medium uppercase tracking-wide text-muted-foreground">
				FPS
			</p>
			<div className="flex flex-col gap-0.5 rounded-md border border-border/60 bg-muted/50 p-0.5">
				{PREVIEW_FPS_OPTIONS.map((fps) => (
					<button
						key={fps}
						type="button"
						onClick={() => onPreviewFpsChange(fps)}
						className={`rounded px-1 py-1 text-[9px] font-semibold tabular-nums transition-all ${
							previewFps === fps
								? "bg-white text-foreground shadow-xs"
								: "text-muted-foreground hover:text-foreground"
						}`}
					>
						{fps}
					</button>
				))}
			</div>
		</div>
	);
}
