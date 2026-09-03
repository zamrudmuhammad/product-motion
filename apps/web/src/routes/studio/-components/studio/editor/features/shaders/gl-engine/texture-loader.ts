import { hexToRgb } from "../../../right-panel/gradient-helpers";
import type { BaseBackground } from "../types";

function rgba(hex: string, opacity = 100): string {
	const [r, g, b] = hexToRgb(hex);
	const a = Math.max(0, Math.min(1, opacity / 100));
	return `rgba(${r}, ${g}, ${b}, ${a})`;
}

/** Raster the structured base background onto a 2D canvas usable as a GL texture. */
export function rasterizeBaseBackground(
	base: BaseBackground,
	w: number,
	h: number,
): Promise<HTMLCanvasElement> {
	const canvas = document.createElement("canvas");
	canvas.width = Math.max(1, Math.round(w));
	canvas.height = Math.max(1, Math.round(h));
	const ctx = canvas.getContext("2d");
	if (!ctx) return Promise.resolve(canvas);

	if (base.kind === "solid") {
		ctx.fillStyle = base.color || "#000000";
		ctx.fillRect(0, 0, canvas.width, canvas.height);
		return Promise.resolve(canvas);
	}

	if (base.kind === "gradient") {
		const cx = canvas.width / 2;
		const cy = canvas.height / 2;
		let g: CanvasGradient;
		if (base.gradientType === "radial") {
			g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(cx, cy));
		} else {
			// CSS angle: 0deg -> up, 90deg -> right, clockwise.
			const rad = ((base.angle ?? 90) * Math.PI) / 180;
			const dx = Math.sin(rad);
			const dy = -Math.cos(rad);
			const len = Math.abs(canvas.width * dx) + Math.abs(canvas.height * dy);
			g = ctx.createLinearGradient(
				cx - (dx * len) / 2,
				cy - (dy * len) / 2,
				cx + (dx * len) / 2,
				cy + (dy * len) / 2,
			);
		}
		const stops = [...(base.stops ?? [])].sort((a, b) => a.pos - b.pos);
		if (stops.length === 0) {
			g.addColorStop(0, "#000000");
			g.addColorStop(1, "#ffffff");
		} else {
			for (const s of stops) {
				g.addColorStop(
					Math.max(0, Math.min(1, s.pos / 100)),
					rgba(s.color, s.opacity),
				);
			}
		}
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, canvas.width, canvas.height);
		return Promise.resolve(canvas);
	}

	// image
	return new Promise((resolve) => {
		const img = new Image();
		img.crossOrigin = "anonymous";
		img.onload = () => {
			const scale = Math.max(
				canvas.width / img.naturalWidth,
				canvas.height / img.naturalHeight,
			);
			const sw = img.naturalWidth * scale;
			const sh = img.naturalHeight * scale;
			ctx.drawImage(
				img,
				(canvas.width - sw) / 2,
				(canvas.height - sh) / 2,
				sw,
				sh,
			);
			resolve(canvas);
		};
		img.onerror = () => {
			ctx.fillStyle = "#000000";
			ctx.fillRect(0, 0, canvas.width, canvas.height);
			resolve(canvas);
		};
		img.src = base.url;
	});
}
