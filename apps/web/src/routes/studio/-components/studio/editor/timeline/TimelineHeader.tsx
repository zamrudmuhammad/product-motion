import {
	Image as ImageIcon,
	Plus,
	Pulse,
	Stack,
	TextT,
} from "@phosphor-icons/react";
import type { RefObject } from "react";
import { TimelineResetMenu } from "./TimelineResetMenu";

export interface TimelineHeaderProps {
	addOpen: boolean;
	setAddOpen: (value: boolean | ((prev: boolean) => boolean)) => void;
	addMenuRef: RefObject<HTMLDivElement | null>;
	productClipOnly: boolean;
	addItem: (kind: "text" | "image") => void;
	onResetStyle: () => void;
	onResetText: () => void;
	onResetItems: () => void;
	onResetClipDuration: () => void;
	onOpenLayers?: () => void;
	/** Label of the currently-active card transition preset, or undefined
	 * when none is set (project default) — see `resolveActiveCardPresetId`. */
	activeCardPresetLabel?: string;
	/** Opens the right panel's Motion tab so the preset can be tuned. */
	onOpenMotion?: () => void;
}

export function TimelineHeader({
	addOpen,
	setAddOpen,
	addMenuRef,
	productClipOnly,
	addItem,
	onResetStyle,
	onResetText,
	onResetItems,
	onResetClipDuration,
	onOpenLayers,
	activeCardPresetLabel,
	onOpenMotion,
}: TimelineHeaderProps) {
	return (
		<div className="flex items-center gap-2">
			<div className="flex items-center gap-2">
				<div ref={addMenuRef} className="relative">
					<button
						type="button"
						onClick={() => setAddOpen((open) => !open)}
						className="inline-flex h-7 items-center gap-1 rounded-md border border-transparent bg-white px-2 text-[11px] font-medium text-foreground hover:border-border/60 hover:bg-muted"
					>
						<Plus className="size-3.5" />
						Add item
					</button>
					{addOpen && (
						<div className="absolute left-0 top-8 z-30 w-36 overflow-hidden rounded-md border border-border/60 bg-popover py-1 shadow-md">
							<button
								type="button"
								onClick={() => addItem("text")}
								className="flex w-full items-center gap-2 px-2 py-1.5 text-left text-[11px] hover:bg-muted"
							>
								<TextT className="size-3.5" /> Text
							</button>
							<button
								type="button"
								onClick={() => addItem("image")}
								className="flex w-full items-center gap-2 px-2 py-1.5 text-left text-[11px] hover:bg-muted"
							>
								<ImageIcon className="size-3.5" /> Image
							</button>
						</div>
					)}
				</div>
				<TimelineResetMenu
					onResetStyle={onResetStyle}
					onResetText={onResetText}
					onResetItems={onResetItems}
					onResetClipDuration={onResetClipDuration}
				/>
				{productClipOnly && (
					<button
						type="button"
						onClick={onOpenLayers}
						className="inline-flex h-7 items-center gap-1 rounded-md border border-transparent bg-white px-2 text-[11px] font-medium text-foreground hover:border-border/60 hover:bg-muted"
						aria-label="Buka panel Layers"
					>
						<Stack className="size-3.5 text-muted-foreground" />
						Layer
					</button>
				)}
				<button
					type="button"
					onClick={onOpenMotion}
					className="inline-flex h-7 items-center gap-1 rounded-md border border-transparent bg-white px-2 text-[11px] font-medium text-foreground hover:border-border/60 hover:bg-muted"
					aria-label={
						activeCardPresetLabel
							? `Transisi kartu: ${activeCardPresetLabel}, buka Motion untuk menyetel`
							: "Buka panel Motion untuk menyetel transisi kartu"
					}
					title="Buka Motion"
				>
					<Pulse className="size-3.5 text-muted-foreground" />
					{activeCardPresetLabel ?? "Transisi"}
				</button>
			</div>
		</div>
	);
}
