import { useEffect, useState } from "react";
import { parseStored, serialize } from "../storage";
import { clampDurationSec, type PreviewFps } from "./timeline-constants";

const STORAGE_KEY_PREVIEW_FPS = "product_show_studio_preview_fps";

function readPreviewFps(): PreviewFps {
	if (typeof window === "undefined") return 60;
	const { data, error } = parseStored<number>(
		localStorage.getItem(STORAGE_KEY_PREVIEW_FPS),
	);
	if (error) {
		console.warn("Gagal membaca preview FPS:", error);
		return 60;
	}
	return data === 30 ? 30 : 60;
}

export function usePlayback(initialDurationSec: number) {
	const [currentTimeSec, setCurrentTimeSec] = useState(0);
	const [isPlaying, setIsPlaying] = useState(false);
	const [previewFps, setPreviewFps] = useState<PreviewFps>(readPreviewFps);
	const [durationSec, setDurationSec] = useState(initialDurationSec);
	// Set once the user (not a template default) explicitly picks a duration —
	// after that, switching templates must never silently override it.
	const [hasUserSetDuration, setHasUserSetDuration] = useState(false);

	useEffect(() => {
		try {
			localStorage.setItem(STORAGE_KEY_PREVIEW_FPS, serialize(previewFps));
		} catch (e) {
			console.warn("Gagal menyimpan preview FPS ke LocalStorage", e);
		}
	}, [previewFps]);

	// Timeline Playback Loop
	useEffect(() => {
		if (!isPlaying) return;

		const frameDur = 1 / previewFps;
		let rafId = 0;
		let lastMs = performance.now();
		let carrySec = 0;

		const tick = (nowMs: number) => {
			const elapsed = Math.min(0.1, (nowMs - lastMs) / 1000);
			lastMs = nowMs;
			carrySec += elapsed;

			if (carrySec >= frameDur) {
				const steps = Math.floor(carrySec / frameDur);
				carrySec -= steps * frameDur;
				const delta = steps * frameDur;
				setCurrentTimeSec((prev) => {
					const next = prev + delta;
					return next >= durationSec ? next % durationSec : next;
				});
			}

			rafId = requestAnimationFrame(tick);
		};

		rafId = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(rafId);
	}, [isPlaying, durationSec, previewFps]);

	const applyDuration = (next: number) => {
		const duration = clampDurationSec(next);
		setDurationSec(duration);
		setCurrentTimeSec((prev) => (prev >= duration ? 0 : prev));
	};

	const handleTogglePlay = () => {
		setIsPlaying((playing) => !playing);
	};

	const handleSeek = (time: number) => {
		setCurrentTimeSec(time);
	};

	const handlePreviewFpsChange = (fps: PreviewFps) => {
		setPreviewFps(fps);
	};

	const handleDurationChange = (next: number) => {
		setHasUserSetDuration(true);
		applyDuration(next);
	};

	/** Template-driven duration change — a no-op once the user has explicitly
	 * chosen a duration, so switching templates never resets their choice. */
	const applyTemplateDuration = (next: number) => {
		if (hasUserSetDuration) return;
		applyDuration(next);
	};

	return {
		currentTimeSec,
		isPlaying,
		previewFps,
		durationSec,
		hasUserSetDuration,
		applyDuration,
		applyTemplateDuration,
		handleTogglePlay,
		handleSeek,
		handlePreviewFpsChange,
		handleDurationChange,
	};
}
