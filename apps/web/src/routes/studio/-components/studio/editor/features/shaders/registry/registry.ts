import { type ComponentType, type LazyExoticComponent, lazy } from "react";
import type { UniformSpec } from "../gl-engine/WebGLPipeline";
import { FLUTED_GLASS_FRAG } from "./fluted-glass/fluted-glass.frag";
import { FLUTED_GLASS_DEFAULT } from "./fluted-glass/fluted-glass.types";

export interface ShaderModule {
	id: string;
	label: string;
	frag: string;
	/** true = needs a continuous render loop driven by time */
	animated: boolean;
	defaultParams: Record<string, unknown>;
	Settings: LazyExoticComponent<
		ComponentType<{
			value: Record<string, unknown>;
			onChange: (patch: Record<string, unknown>) => void;
		}>
	>;
	toUniforms: (
		p: Record<string, unknown>,
		w: number,
		h: number,
		t: number,
	) => Record<string, UniformSpec>;
}

const num = (v: unknown, fallback: number): number => {
	const n = Number(v);
	return Number.isFinite(n) ? n : fallback;
};

export const SHADER_REGISTRY: Record<string, ShaderModule> = {
	"fluted-glass": {
		id: "fluted-glass",
		label: "Fluted Glass",
		frag: FLUTED_GLASS_FRAG,
		animated: false,
		defaultParams: FLUTED_GLASS_DEFAULT as unknown as Record<string, unknown>,
		Settings: lazy(
			() => import("./fluted-glass/FlutedGlassSettings"),
		) as unknown as ShaderModule["Settings"],
		toUniforms: (p, w, h, t) => ({
			u_resolution: { t: "2f", v: [w, h] },
			u_time: { t: "f", v: t },
			u_size: { t: "f", v: num(p.size, 8) },
			u_curvature: { t: "f", v: num(p.curvature, 1.4) },
			u_distortion: { t: "f", v: num(p.distortion, 0.11) },
			u_blur: { t: "f", v: num(p.blur, 0) },
			u_lensMode: { t: "i", v: p.lensMode === "cosine" ? 0 : 1 },
		}),
	},
};

export const SHADER_LIST = Object.values(SHADER_REGISTRY);
