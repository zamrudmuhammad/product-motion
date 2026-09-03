import type { PlaceSide } from "./types";
import { PLACE_SIDES } from "./types";

export function PlaceLanes({
	show,
	activeCols,
	lit,
	tone,
}: {
	show: boolean;
	activeCols: PlaceSide[];
	lit: boolean;
	tone: "light" | "dark";
}) {
	if (!show) return null;
	const idle = tone === "dark" ? "border-black/25" : "border-white/40";
	const hot = "border-sky-400 bg-sky-400/20";
	return (
		<div className="pointer-events-none absolute inset-0 z-10 flex gap-1 p-0.5">
			{PLACE_SIDES.map((col) => (
				<span
					key={col}
					aria-hidden
					className={`min-h-full min-w-0 flex-1 rounded-md border border-dashed ${
						lit && activeCols.includes(col) ? hot : idle
					}`}
				/>
			))}
		</div>
	);
}
