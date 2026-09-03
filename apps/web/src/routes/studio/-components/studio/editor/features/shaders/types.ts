import type { GradientStop } from "../../right-panel/gradient-helpers";

export type GradientKind = "linear" | "radial";

/**
 * Structured source background consumed by the shader as a texture.
 * Kept alongside (not replacing) the CSS `backgroundStyle` used for DOM render.
 */
export type BaseBackground =
	| { kind: "solid"; color: string }
	| {
			kind: "gradient";
			gradientType: GradientKind;
			angle: number;
			stops: GradientStop[];
	  }
	| { kind: "image"; url: string };

export interface BackgroundShaderState {
	enabled: boolean;
	activeShaderId: string;
	/** params[activeShaderId] = per-shader parameter object */
	params: Record<string, Record<string, unknown>>;
}

export const DEFAULT_BASE_BACKGROUND: BaseBackground = {
	kind: "solid",
	color: "#000000",
};

export const DEFAULT_SHADER_STATE: BackgroundShaderState = {
	enabled: false,
	activeShaderId: "fluted-glass",
	params: {},
};
