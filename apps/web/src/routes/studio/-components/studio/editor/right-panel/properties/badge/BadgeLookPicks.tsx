import { type ReactNode, useEffect, useRef, useState } from "react";
import {
	autoButtonFill,
	BADGE_ICON_OPTIONS,
	BADGE_SHAPE_OPTIONS,
	type BadgeIcon,
	BadgeIconMark,
	type BadgeShape,
	BadgeShapeThumb,
} from "../../../templates-engine";

function ThumbPick({
	label,
	open,
	onOpen,
	onClose,
	trigger,
	menuClassName,
	children,
}: {
	label: string;
	open: boolean;
	onOpen: () => void;
	onClose: () => void;
	trigger: ReactNode;
	menuClassName?: string;
	children: ReactNode;
}) {
	const ref = useRef<HTMLDivElement>(null);
	const onCloseRef = useRef(onClose);
	useEffect(() => {
		onCloseRef.current = onClose;
	}, [onClose]);
	useEffect(() => {
		if (!open) return;
		const onPtr = (event: PointerEvent) => {
			if (ref.current?.contains(event.target as Node)) return;
			onCloseRef.current();
		};
		document.addEventListener("pointerdown", onPtr);
		return () => document.removeEventListener("pointerdown", onPtr);
	}, [open]);
	return (
		<div ref={ref} className="relative shrink-0">
			<button
				type="button"
				aria-label={label}
				aria-expanded={open}
				onClick={() => (open ? onClose() : onOpen())}
				className="inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-border bg-white px-1 text-muted-foreground"
			>
				{trigger}
			</button>
			{open && (
				<div
					className={`absolute right-0 top-[calc(100%+4px)] z-20 rounded-md border border-border bg-white p-1 shadow-md ${menuClassName ?? ""}`}
				>
					{children}
				</div>
			)}
		</div>
	);
}

export function BadgeLookPicks({
	icon,
	shape,
	bg,
	color,
	onIcon,
	onShape,
	onBg,
	onColor,
}: {
	icon: BadgeIcon;
	shape: BadgeShape;
	bg: string;
	color: string;
	onIcon: (icon: BadgeIcon) => void;
	onShape: (shape: BadgeShape) => void;
	onBg: (bg: string) => void;
	onColor: (color: string) => void;
}) {
	const [open, setOpen] = useState<null | "icon" | "shape">(null);
	return (
		<div className="flex shrink-0 items-center gap-1">
			<ThumbPick
				label="Icon"
				open={open === "icon"}
				onOpen={() => setOpen("icon")}
				onClose={() => setOpen(null)}
				trigger={
					icon === "none" ? (
						<span className="text-[9px] font-semibold">—</span>
					) : (
						<BadgeIconMark id={icon} className="size-3" />
					)
				}
				menuClassName="flex w-[132px] flex-wrap gap-0.5"
			>
				{BADGE_ICON_OPTIONS.map((id) => (
					<button
						key={id}
						type="button"
						title={id}
						onClick={() => {
							onIcon(id);
							setOpen(null);
						}}
						className={`inline-flex size-6 items-center justify-center rounded-md ${
							icon === id
								? "bg-muted text-foreground"
								: "text-muted-foreground hover:bg-muted/70"
						}`}
					>
						{id === "none" ? (
							<span className="text-[9px] font-semibold">—</span>
						) : (
							<BadgeIconMark id={id} className="size-3.5" />
						)}
					</button>
				))}
			</ThumbPick>
			<ThumbPick
				label="Shape"
				open={open === "shape"}
				onOpen={() => setOpen("shape")}
				onClose={() => setOpen(null)}
				trigger={
					<BadgeShapeThumb
						shape={shape}
						fill="currentColor"
						className="h-3.5 w-5"
					/>
				}
				menuClassName="flex w-[148px] flex-wrap gap-0.5"
			>
				{BADGE_SHAPE_OPTIONS.map((opt) => (
					<button
						key={opt.id}
						type="button"
						title={opt.label}
						onClick={() => {
							onShape(opt.id);
							setOpen(null);
						}}
						className={`inline-flex h-8 w-9 items-center justify-center rounded-md ${
							shape === opt.id
								? "bg-muted text-foreground"
								: "text-muted-foreground hover:bg-muted/70"
						}`}
					>
						<BadgeShapeThumb
							shape={opt.id}
							fill="currentColor"
							className="h-5 w-7"
						/>
					</button>
				))}
			</ThumbPick>
			<span className="flex items-center gap-1">
				<label
					htmlFor="badge-color"
					title="Badge color"
					className="relative size-6 shrink-0 cursor-pointer overflow-hidden rounded-md border border-border"
					style={{ backgroundColor: bg }}
				>
					<input
						id="badge-color"
						type="color"
						value={bg}
						onChange={(e) => onBg(e.target.value.toUpperCase())}
						aria-label="Badge color"
						className="absolute inset-0 cursor-pointer opacity-0"
					/>
				</label>
				<label
					htmlFor="badge-text-color"
					title="Text color"
					className="relative size-6 shrink-0 cursor-pointer overflow-hidden rounded-md border border-border"
					style={{ backgroundColor: autoButtonFill(color) }}
				>
					<span
						className="pointer-events-none absolute inset-0 flex items-center justify-center text-[9px] font-bold leading-none"
						style={{ color }}
					>
						Aa
					</span>
					<input
						id="badge-text-color"
						type="color"
						value={color}
						onChange={(e) => onColor(e.target.value.toUpperCase())}
						aria-label="Text color"
						className="absolute inset-0 z-10 cursor-pointer opacity-0"
					/>
				</label>
			</span>
		</div>
	);
}
