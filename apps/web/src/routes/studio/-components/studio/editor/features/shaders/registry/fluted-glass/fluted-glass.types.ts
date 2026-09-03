export type LensMode = "curved" | "cosine" | "cylinder";

export interface FlutedGlassParams {
	lensMode: LensMode;
	size: number; // 2..64
	curvature: number; // 0.1..3.0
	distortion: number; // 0..0.5
	blur: number; // 0..1
}

export const FLUTED_GLASS_DEFAULT: FlutedGlassParams = {
	lensMode: "cosine",
	size: 8,
	curvature: 1.4,
	distortion: 0.11,
	blur: 0,
};
