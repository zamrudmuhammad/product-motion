import type { CSSProperties } from "react";
import type { BaseBackground } from "../../features/shaders/types";

/**
 * Deterministic copy-contrast adaptation (backlog/adaptive-copy-contrast.md).
 * Pure math, no DOM, no state — safe for SSR. The USER's color is never
 * mutated/persisted; `adaptColorToContrast` derives an effective color at
 * render time and the clamp is idempotent (reversible for free).
 */

/** sRGB channel (0–255) → linear (0–1), per WCAG. */
function srgbToLinear(channel: number): number {
	const c = channel / 255;
	return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** WCAG relative luminance (0–1). Accepts #rgb/#rgba/#rrggbb/#rrggbbaa hex. Null = unparsable. */
export function hexLuminance(color: string): number | null {
	const hex = color.trim().replace(/^#/, "");
	const full =
		hex.length === 3 || hex.length === 4
			? [...hex].map((c) => c + c).join("")
			: hex;
	if (!/^[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(full)) return null;
	const int = Number.parseInt(full.slice(0, 6), 16);
	const r = (int >> 16) & 255;
	const g = (int >> 8) & 255;
	const b = int & 255;
	return (
		0.2126 * srgbToLinear(r) +
		0.7152 * srgbToLinear(g) +
		0.0722 * srgbToLinear(b)
	);
}

/** WCAG contrast ratio (1–21) between two luminances. */
export function contrastRatio(a: number, b: number): number {
	const [hi, lo] = a >= b ? [a, b] : [b, a];
	return (hi + 0.05) / (lo + 0.05);
}

type Lab = { L: number; a: number; b: number };
type Rgb = { r: number; g: number; b: number };

/** Linear sRGB (0–1) → OKLab (Björn Ottosson's constants). */
function linearSrgbToOklab({ r, g, b }: Rgb): Lab {
	const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
	const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
	const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;
	const l_ = Math.cbrt(l);
	const m_ = Math.cbrt(m);
	const s_ = Math.cbrt(s);
	return {
		L: 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_,
		a: 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_,
		b: 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_,
	};
}

/** OKLab → linear sRGB (0–1). */
function oklabToLinearSrgb({ L, a, b }: Lab): Rgb {
	const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
	const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
	const s_ = L - 0.0894841775 * a - 1.291485548 * b;
	const l = l_ ** 3;
	const m = m_ ** 3;
	const s = s_ ** 3;
	return {
		r: 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
		g: -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
		b: -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
	};
}

function hexToLinearRgb(color: string): Rgb | null {
	const hex = color.trim().replace(/^#/, "");
	const full =
		hex.length === 3 || hex.length === 4
			? [...hex].map((c) => c + c).join("")
			: hex;
	if (!/^[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(full)) return null;
	const int = Number.parseInt(full.slice(0, 6), 16);
	return {
		r: srgbToLinear((int >> 16) & 255),
		g: srgbToLinear((int >> 8) & 255),
		b: srgbToLinear(int & 255),
	};
}
function linearRgbToHex({ r, g, b }: Rgb): string {
	// Linear sRGB must be ENCODED back through the transfer function before
	// scaling to 255 — skipping this darkened every adapted color and broke
	// idempotence (the clamp could never converge).
	const toSrgb = (v: number) =>
		v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;
	const to255 = (v: number) =>
		Math.max(0, Math.min(255, Math.round(toSrgb(v) * 255)));
	return `#${[to255(r), to255(g), to255(b)]
		.map((v) => v.toString(16).padStart(2, "0"))
		.join("")}`;
}

function luminanceOfLinearRgb({ r, g, b }: Rgb): number {
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Luminance of an OKLab color, back through sRGB. */
function oklabLuminance(lab: Lab): number {
	const rgb = oklabToLinearSrgb(lab);
	const clamped = {
		r: Math.min(1, Math.max(0, rgb.r)),
		g: Math.min(1, Math.max(0, rgb.g)),
		b: Math.min(1, Math.max(0, rgb.b)),
	};
	return luminanceOfLinearRgb(clamped);
}

/** Readable bands (OKLab L) per background tone. Kept in sync with the backlog spec. */
const DARK_BG_BAND: [number, number] = [0.82, 1];
const LIGHT_BG_BAND: [number, number] = [0, 0.45];
/** Colors below this chroma are treated as intentionally muted (never boosted). */
const CHROMA_FLOOR = 0.06;
const IN_GAMUT_EPSILON = 0.0005;

/** Reduces chroma just enough to fit sRGB gamut, but never below the floor for colored inputs. */
function withGamutMapping(lab: Lab, maxChromaDrop: boolean): Lab {
	const { L, a, b } = lab;
	const chroma = Math.hypot(a, b);
	const floor = chroma >= CHROMA_FLOOR ? CHROMA_FLOOR : 0;
	const inGamut = (c: number) => {
		const scale = chroma === 0 ? 0 : c / chroma;
		const rgb = oklabToLinearSrgb({ L, a: a * scale, b: b * scale });
		return (
			rgb.r >= -IN_GAMUT_EPSILON &&
			rgb.r <= 1 + IN_GAMUT_EPSILON &&
			rgb.g >= -IN_GAMUT_EPSILON &&
			rgb.g <= 1 + IN_GAMUT_EPSILON &&
			rgb.b >= -IN_GAMUT_EPSILON &&
			rgb.b <= 1 + IN_GAMUT_EPSILON
		);
	};
	if (inGamut(chroma)) return lab;
	let lo = maxChromaDrop ? floor : 0;
	let hi = chroma;
	for (let i = 0; i < 12; i++) {
		const mid = (lo + hi) / 2;
		if (inGamut(mid)) lo = mid;
		else hi = mid;
	}
	const scale = chroma === 0 ? 0 : lo / chroma;
	return { L, a: a * scale, b: b * scale };
}

/**
 * Derives the effective on-canvas color: clamps OKLab L into the readable
 * band for the background tone, keeps hue EXACTLY, maps gamut without
 * washing out colored inputs, and verifies WCAG 4.5:1 (falls back to a full
 * L inversion when the band still fails). Idempotent for colors already in
 * the band — that is what makes reverting to the original automatic.
 */
export function adaptColorToContrast(
	color: string,
	bgLuminance: number,
): string {
	const userRgb = hexToLinearRgb(color);
	if (!userRgb) return color;
	const user = linearSrgbToOklab(userRgb);
	const midGray = bgLuminance >= 0.4 && bgLuminance <= 0.6;

	const adaptToBand = (band: [number, number]): Lab => {
		const L = Math.min(band[1], Math.max(band[0], user.L));
		const gamutMapped = withGamutMapping({ L, a: user.a, b: user.b }, true);
		if (midGray) return gamutMapped;
		const ratio = contrastRatio(oklabLuminance(gamutMapped), bgLuminance);
		if (ratio >= 4.5) return gamutMapped;
		// Rare band failure: invert L fully, hue and chroma unchanged.
		return withGamutMapping(
			{ L: 1 - gamutMapped.L, a: gamutMapped.a, b: gamutMapped.b },
			false,
		);
	};

	const chosen = midGray
		? contrastRatio(oklabLuminance(adaptToBand(DARK_BG_BAND)), bgLuminance) >=
			contrastRatio(oklabLuminance(adaptToBand(LIGHT_BG_BAND)), bgLuminance)
			? adaptToBand(DARK_BG_BAND)
			: adaptToBand(LIGHT_BG_BAND)
		: adaptToBand(bgLuminance < 0.5 ? DARK_BG_BAND : LIGHT_BG_BAND);

	return linearRgbToHex(oklabToLinearSrgb(chosen));
}

/**
 * Perceived background luminance for copy adaptation. Solid → direct;
 * gradient → area-weighted stop luminance; image → null (v1 skips pixel
 * sampling — SSR-safe); CSS background string → averaged hex stops.
 * Null = unknown → callers must render raw user colors untouched.
 */
export function backgroundLuminanceFrom(
	baseBackground?: BaseBackground | null,
	backgroundStyle?: CSSProperties | null,
): number | null {
	if (baseBackground) {
		if (baseBackground.kind === "solid")
			return hexLuminance(baseBackground.color);
		if (baseBackground.kind === "gradient") {
			const stops = [...baseBackground.stops].sort((a, b) => a.pos - b.pos);
			let total = 0;
			let weight = 0;
			for (let i = 0; i < stops.length - 1; i++) {
				const from = hexLuminance(stops[i].color);
				const to = hexLuminance(stops[i + 1].color);
				if (from == null || to == null) continue;
				const span = Math.max(0, stops[i + 1].pos - stops[i].pos);
				// The gradient's average color over a span is its midpoint.
				total += ((from + to) / 2) * span;
				weight += span;
			}
			if (weight > 0) return total / weight;
			return hexLuminance(stops[0]?.color ?? "");
		}
		return null;
	}
	const raw = backgroundStyle?.background;
	if (typeof raw !== "string") return null;
	const hexes = raw.match(
		/#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3}(?:[0-9a-fA-F]{2})?)?/g,
	);
	if (!hexes?.length) return null;
	const lums = hexes
		.map(hexLuminance)
		.filter((lum): lum is number => lum != null);
	return lums.length
		? lums.reduce((sum, lum) => sum + lum, 0) / lums.length
		: null;
}
