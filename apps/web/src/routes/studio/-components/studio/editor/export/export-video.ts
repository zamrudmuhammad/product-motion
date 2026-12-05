import { getFontEmbedCSS, toCanvas } from "html-to-image";
import {
	BufferTarget,
	CanvasSource,
	canEncodeVideo,
	Mp4OutputFormat,
	Output,
	Quality,
} from "mediabunny";

export const EXPORT_STAGE_ATTR = "data-export-stage";

// Explicit bitrate matching the reference export (~1.65 Mbps). Using a
// numeric bitrate instead of a quality level keeps size predictable.
const VIDEO_QUALITY = new Quality({ bitrate: 1_650_000 });

export type ExportHeight = 720 | 1080;
export type ExportFps = 30 | 60;

export interface ExportVideoOptions {
	/** Unscaled stage element; its layout size is the template's base size. */
	stage: HTMLElement;
	targetHeight: ExportHeight;
	fps: ExportFps;
	durationSec: number;
	/** Moves the timeline to `timeSec` and resolves once the frame is painted. */
	seek: (timeSec: number) => Promise<void>;
	onProgress?: (done: number, total: number) => void;
	signal?: AbortSignal;
}

export async function exportStageToMp4({
	stage,
	targetHeight,
	fps,
	durationSec,
	seek,
	onProgress,
	signal,
}: ExportVideoOptions): Promise<Blob> {
	const baseWidth = stage.offsetWidth;
	const baseHeight = stage.offsetHeight;
	if (!baseWidth || !baseHeight) {
		throw new Error("Preview belum siap, coba lagi.");
	}

	const scale = targetHeight / baseHeight;
	// H.264 with yuv420p needs even dimensions.
	const width = Math.max(2, Math.round((baseWidth * scale) / 2) * 2);
	const height = targetHeight;

	if (
		!(await canEncodeVideo("avc", {
			width,
			height,
			quality: VIDEO_QUALITY,
		}))
	) {
		throw new Error(
			`Browser ini tidak bisa mengencode H.264 ${width}×${height}.`,
		);
	}

	const canvas = document.createElement("canvas");
	canvas.width = width;
	canvas.height = height;
	const ctx = canvas.getContext("2d");
	if (!ctx) throw new Error("Canvas 2D tidak tersedia.");

	const target = new BufferTarget();
	const output = new Output({
		format: new Mp4OutputFormat({ fastStart: "in-memory" }),
		target,
	});
	const source = new CanvasSource(canvas, {
		codec: "avc",
		quality: VIDEO_QUALITY,
	});
	output.addVideoTrack(source, { frameRate: fps });
	await output.start();

	const total = Math.max(1, Math.round(durationSec * fps));
	try {
		// Font CSS is identical for every frame; embedding it once avoids
		// re-reading every @font-face rule per frame.
		const fontEmbedCSS = await getFontEmbedCSS(stage);
		for (let i = 0; i < total; i++) {
			if (signal?.aborted) throw new DOMException("Dibatalkan", "AbortError");
			const timeSec = i / fps;
			await seek(timeSec);
			const snapshot = await toCanvas(stage, {
				pixelRatio: scale,
				style: { transform: "none" },
				fontEmbedCSS,
			});
			ctx.drawImage(snapshot, 0, 0, width, height);
			await source.add(timeSec, 1 / fps);
			onProgress?.(i + 1, total);
		}
		await output.finalize();
	} catch (error) {
		await output.cancel();
		throw error;
	}

	if (!target.buffer) throw new Error("Hasil video kosong.");
	return new Blob([target.buffer], { type: "video/mp4" });
}
