export function TimelineRuler({ durationSec }: { durationSec: number }) {
	const totalSeconds = Math.max(0, Math.floor(durationSec));
	if (totalSeconds <= 0) return null;

	const majorStep = totalSeconds <= 15 ? 1 : totalSeconds <= 30 ? 2 : 5;
	const minorSubdivisions =
		totalSeconds <= 15 ? 13 : totalSeconds <= 30 ? 6 : 2;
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

	// Minor ticks within this many percentage points of a major label are
	// dropped so the label stays legible instead of crowded by tick marks.
	const MAJOR_CLEARANCE_PERCENT = 0.6;
	const majorPercents = markers
		.filter((m) => m.type === "major")
		.map((m) => (m.time / durationSec) * 100);

	return (
		<div className="pointer-events-none absolute inset-0 overflow-hidden">
			{markers.map((m) => {
				const percent = (m.time / durationSec) * 100;
				if (m.type === "major") {
					return (
						<div
							key={`major-${m.time}`}
							className="absolute top-0 -translate-x-1/2 flex h-full items-center leading-none"
							style={{ left: `${percent}%` }}
						>
							<span className="translate-y-[0.5px] text-[9px] font-medium tabular-nums text-muted-foreground/80">
								{m.time}s
							</span>
						</div>
					);
				}
				const nearMajor = majorPercents.some(
					(mp) => Math.abs(mp - percent) < MAJOR_CLEARANCE_PERCENT,
				);
				if (nearMajor) return null;
				return (
					<span
						key={`minor-${m.time}`}
						className="-translate-x-1/2 -translate-y-1/2 absolute top-1/2 h-1.5 w-px bg-muted-foreground/45"
						style={{ left: `${percent}%` }}
					/>
				);
			})}
		</div>
	);
}
