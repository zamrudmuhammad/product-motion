import type { MouseEvent as ReactMouseEvent, RefObject } from "react";
import type { GradientStop } from "./gradient-helpers";

export type GradientBarProps = {
	barRef: RefObject<HTMLDivElement | null>;
	gradientCss: string;
	sortedStops: GradientStop[];
	selectedId: string;
	onBarClick: (e: ReactMouseEvent<HTMLElement>) => void;
	onThumbMouseDown: (id: string) => void;
	onThumbClick: (id: string) => void;
	setSelectedId: (id: string) => void;
};

export function GradientBar({
	barRef,
	gradientCss,
	sortedStops,
	selectedId,
	onBarClick,
	onThumbMouseDown,
	onThumbClick,
	setSelectedId,
}: GradientBarProps) {
	return (
		<div
			ref={barRef}
			className="relative mb-3 h-6 cursor-copy rounded-lg border border-border"
			style={{ background: gradientCss }}
		>
			<button
				type="button"
				onClick={onBarClick}
				onKeyDown={(e) => {
					if (e.key === "Enter" || e.key === " ") {
						e.preventDefault();
						onBarClick(e as unknown as ReactMouseEvent<HTMLElement>);
					}
				}}
				aria-label="Gradient editor bar"
				className="absolute inset-0 z-[1] rounded-lg"
			/>
			<div
				className="pointer-events-none absolute inset-0 z-[2] rounded-lg opacity-0"
				style={{
					backgroundImage:
						"linear-gradient(45deg, #e0e0e0 25%, transparent 25%), linear-gradient(-45deg, #e0e0e0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e0e0e0 75%), linear-gradient(-45deg, transparent 75%, #e0e0e0 75%)",
					backgroundSize: "10px 10px",
					backgroundPosition: "0 0, 0 5px, 5px -5px, -5px 0px",
				}}
			/>
			{sortedStops.map((s) => {
				const selected = s.id === selectedId;
				const clampedLeft = Math.max(5, Math.min(95, s.pos));
				return (
					<button
						key={s.id}
						data-thumb
						type="button"
						onMouseDown={(e) => {
							e.preventDefault();
							setSelectedId(s.id);
							onThumbMouseDown(s.id);
						}}
						onClick={(e) => {
							e.stopPropagation();
							setSelectedId(s.id);
							onThumbClick(s.id);
						}}
						className="absolute top-1/2 z-[2] -translate-y-1/2 -translate-x-1/2 cursor-grab active:cursor-grabbing"
						style={{ left: `${clampedLeft}%` }}
						aria-label={`Stop ${s.pos}%`}
					>
						<div
							className={`size-[18px] rounded-full border-2 transition-all ${
								selected
									? "border-white shadow-[0_0_0_2px_rgba(0,0,0,0.35),0_1px_6px_rgba(0,0,0,0.45)] scale-110"
									: "border-white/80 shadow-[0_1px_6px_rgba(0,0,0,0.35)]"
							}`}
							style={{ background: s.color }}
						/>
					</button>
				);
			})}
		</div>
	);
}
