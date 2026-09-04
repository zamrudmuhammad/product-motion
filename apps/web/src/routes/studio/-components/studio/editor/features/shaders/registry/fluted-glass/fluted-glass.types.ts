export type LensMode = "curved" | "cosine" | "cylinder";

export interface FlutedGlassParams {
	lensMode: LensMode;
	size: number; // 2..64
	curvature: number; // 0.1..3.0
	blur: number; // 0..1
	sheen: number; // 0..1 — lighting-based highlight opacity, visible on any source colour
}

export const FLUTED_GLASS_DEFAULT: FlutedGlassParams = {
	lensMode: "cosine",
	size: 20,
	curvature: 0.1,
	blur: 0.5,
	sheen: 0.2,
};
