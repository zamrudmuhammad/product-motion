export function TimelineRuler({ durationSec }: { durationSec: number }) {
	const totalSeconds = Math.max(0, Math.floor(durationSec));
	if (totalSeconds <= 0) return null;

	const majorStep = totalSeconds <= 15 ? 1 : totalSeconds <= 30 ? 2 : 5;
	const minorSubdivisions = totalSeconds <= 15 ? 4 : totalSeconds <= 30 ? 2 : 1;
	const minorStep = 1 / minorSubdivisions;

	const markers: { time: number; type: "major" | "minor" }[] = [];

	const minorCount = Math.floor(totalSeconds / minorStep);
	for (let i = 1; i < minorCount; i++) {
		const t = Math.round(i * minorStep * 100) / 100;
		if (t <= 0 || t >= totalSeconds) continue;
		const majorIndex = Math.round(t);
		if (
			Math.abs(t - majorIndex) < 1e-6 &&
			majorIndex % majorStep === 0 &&
			majorIndex > 0 &&
			majorIndex < totalSeconds
		) {
			continue;
		}
		markers.push({ time: t, type: "minor" });
	}

	for (let sec = majorStep; sec < totalSeconds; sec += majorStep) {
		const rounded = Math.round(sec);
		if (rounded > 0 && rounded < totalSeconds) {
			markers.push({ time: rounded, type: "major" });
		}
	}

	markers.sort((a, b) => a.time - b.time);

	return (
		<div className="pointer-events-none absolute inset-0 overflow-hidden">
			{markers.map((m) => (
				<div
					key={`${m.type}-${m.time}`}
					className="absolute top-0 -translate-x-1/2 flex h-full items-center leading-none"
					style={{ left: `${(m.time / durationSec) * 100}%` }}
				>
					<span
						className={`text-[9px] font-medium tabular-nums ${
							m.type === "major"
								? "translate-y-[0.5px] text-muted-foreground/80"
								: "text-muted-foreground/40"
						}`}
					>
						{m.type === "major" ? `${m.time}s` : "\u2022"}
					</span>
				</div>
			))}
		</div>
	);
}
