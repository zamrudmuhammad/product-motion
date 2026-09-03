export function hexToRgb(hex: string): [number, number, number] {
	const clean = hex.replace("#", "");
	const full =
		clean.length === 3
			? clean
					.split("")
					.map((c) => c + c)
					.join("")
			: clean;
	const num = parseInt(full, 16);
	return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function rgbToHex(r: number, g: number, b: number): string {
	const toHex = (n: number) =>
		Math.max(0, Math.min(255, Math.round(n)))
			.toString(16)
			.padStart(2, "0")
			.toUpperCase();
	return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function rgbToHsl(
	r: number,
	g: number,
	b: number,
): [number, number, number] {
	const rn = r / 255;
	const gn = g / 255;
	const bn = b / 255;
	const max = Math.max(rn, gn, bn);
	const min = Math.min(rn, gn, bn);
	const d = max - min;
	let h = 0;
	const l = (max + min) / 2;
	let s = 0;

	if (d !== 0) {
		s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
		switch (max) {
			case rn:
				h = (gn - bn) / d + (gn < bn ? 6 : 0);
				break;
			case gn:
				h = (bn - rn) / d + 2;
				break;
			case bn:
				h = (rn - gn) / d + 4;
				break;
		}
		h /= 6;
	}

	return [h * 360, s, l];
}

export function hslToRgb(
	h: number,
	s: number,
	l: number,
): [number, number, number] {
	const hn = (h % 360) / 360;
	if (s === 0) {
		const val = Math.round(l * 255);
		return [val, val, val];
	}

	const hue2rgb = (p: number, q: number, t: number) => {
		let tn = t;
		if (tn < 0) tn += 1;
		if (tn > 1) tn -= 1;
		if (tn < 1 / 6) return p + (q - p) * 6 * tn;
		if (tn < 1 / 2) return q;
		if (tn < 2 / 3) return p + (q - p) * (2 / 3 - tn) * 6;
		return p;
	};

	const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
	const p = 2 * l - q;
	const r = hue2rgb(p, q, hn + 1 / 3);
	const g = hue2rgb(p, q, hn);
	const b = hue2rgb(p, q, hn - 1 / 3);

	return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

export function lerpRgb(
	c1: [number, number, number],
	c2: [number, number, number],
	t: number,
): [number, number, number] {
	return [
		Math.round(c1[0] + (c2[0] - c1[0]) * t),
		Math.round(c1[1] + (c2[1] - c1[1]) * t),
		Math.round(c1[2] + (c2[2] - c1[2]) * t),
	];
}

export function darkShadeOf(baseHex: string): [number, number, number] {
	const [r, g, b] = hexToRgb(baseHex);
	const [h, s] = rgbToHsl(r, g, b);
	const targetS = Math.min(1, s * 1.05 + 0.05);
	return hslToRgb(h, targetS, 0.1);
}

export function toneAtPos(baseHex: string, t: number): string {
	const [br, bg, bb] = hexToRgb(baseHex);
	const [, s] = rgbToHsl(br, bg, bb);

	if (s < 0.05) {
		const minGray = 18;
		const maxGray = 242;
		const gVal = Math.round(minGray + (maxGray - minGray) * t);
		return rgbToHex(gVal, gVal, gVal);
	}

	const dark = darkShadeOf(baseHex);
	const baseRgb: [number, number, number] = [br, bg, bb];
	const white: [number, number, number] = [255, 255, 255];

	if (t <= 0.5) {
		const k = t / 0.5;
		const rgb = lerpRgb(dark, baseRgb, k);
		return rgbToHex(rgb[0], rgb[1], rgb[2]);
	}

	const k = ((t - 0.5) / 0.5) * 0.82;
	const rgb = lerpRgb(baseRgb, white, k);
	return rgbToHex(rgb[0], rgb[1], rgb[2]);
}

export const GRADIENT_PRESETS = [
	"linear-gradient(135deg, #1e3c72 0%, #2a5298 100%)",
	"linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)",
	"linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)",
	"linear-gradient(135deg, #fad0c4 0%, #ffd1ff 100%)",
	"linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)",
	"linear-gradient(135deg, #ff8177 0%, #b12a5b 100%)",
	"linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)",
	"linear-gradient(135deg, #fa709a 0%, #fee140 100%)",
	"linear-gradient(135deg, #30cfd0 0%, #330867 100%)",
	"linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
	"linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
	"linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
	"linear-gradient(135deg, #0ba360 0%, #3cba92 100%)",
	"linear-gradient(135deg, #0c3483 0%, #a2b6df 100%)",
];

export interface GradientStop {
	id: string;
	pos: number;
	color: string;
	opacity: number;
}

export function buildGradientCss(
	type: "linear" | "radial",
	angle: number,
	stops: GradientStop[],
): string {
	const sorted = [...stops].sort((a, b) => a.pos - b.pos);
	const stopsCss = sorted
		.map((s) => {
			const alpha = s.opacity < 100 ? `, ${s.opacity / 100}` : "";
			const [r, g, b] = hexToRgb(s.color);
			const colorStr = alpha ? `rgba(${r}, ${g}, ${b}${alpha})` : s.color;
			return `${colorStr} ${s.pos}%`;
		})
		.join(", ");
	return type === "linear"
		? `linear-gradient(${angle}deg, ${stopsCss})`
		: `radial-gradient(circle at center, ${stopsCss})`;
}

export function interpolateColor(pos: number, list: GradientStop[]) {
	const sortedList = [...list].sort((a, b) => a.pos - b.pos);
	if (sortedList.length === 0) return "#3A3A3C";
	if (pos <= sortedList[0].pos) return sortedList[0].color;
	if (pos >= sortedList[sortedList.length - 1].pos)
		return sortedList[sortedList.length - 1].color;
	let lower = sortedList[0];
	let upper = sortedList[sortedList.length - 1];
	for (let i = 0; i < sortedList.length - 1; i++) {
		if (pos >= sortedList[i].pos && pos <= sortedList[i + 1].pos) {
			lower = sortedList[i];
			upper = sortedList[i + 1];
			break;
		}
	}
	const span = upper.pos - lower.pos || 1;
	const t = (pos - lower.pos) / span;
	const a = hexToRgb(lower.color);
	const b = hexToRgb(upper.color);
	const blended = lerpRgb(a, b, t);
	return rgbToHex(blended[0], blended[1], blended[2]);
}

/**
 * Best-effort parse of a `linear-gradient(...)` CSS string into structured stops,
 * so presets can also drive the shader texture. Returns null if it can't parse.
 */
export function parseLinearGradientCss(
	css: string,
): { gradientType: "linear"; angle: number; stops: GradientStop[] } | null {
	const m = css.match(/linear-gradient\(([^)]*)\)/i);
	if (!m) return null;
	const parts = m[1].split(",").map((s) => s.trim());
	let angle = 90;
	let start = 0;
	const angleMatch = parts[0]?.match(/^(-?\d+(?:\.\d+)?)deg$/i);
	if (angleMatch) {
		angle = Number.parseFloat(angleMatch[1]);
		start = 1;
	}
	const stops: GradientStop[] = [];
	for (let i = start; i < parts.length; i++) {
		const sm = parts[i].match(/(#[0-9a-fA-F]{3,8})\s+(\d+(?:\.\d+)?)%/);
		if (sm) {
			stops.push({
				id: String(i),
				pos: Number.parseFloat(sm[2]),
				color: sm[1],
				opacity: 100,
			});
		}
	}
	return stops.length >= 2 ? { gradientType: "linear", angle, stops } : null;
}

export function resolveSlot(
	desired: number,
	existing: number[],
	min = 5,
	max = 95,
	minGap = 5,
): number {
	const clamped = Math.max(min, Math.min(max, desired));
	const isOccupied = (p: number) =>
		existing.some((e) => Math.abs(e - p) < minGap);

	if (!isOccupied(clamped)) return clamped;

	for (let offset = minGap; offset <= max - min; offset += minGap) {
		const left = clamped - offset;
		if (left >= min && !isOccupied(left)) return left;
		const right = clamped + offset;
		if (right <= max && !isOccupied(right)) return right;
	}

	return clamped;
}
