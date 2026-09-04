import {
	forwardRef,
	useCallback,
	useEffect,
	useImperativeHandle,
	useRef,
} from "react";
import { SHADER_REGISTRY } from "../registry/registry";
import type { BaseBackground } from "../types";
import { BASE_VERT } from "./base.vert";
import { rasterizeBaseBackground } from "./texture-loader";
import { WebGLPipeline } from "./WebGLPipeline";

export interface ShaderBackgroundCanvasHandle {
	/** Render one deterministic frame at an arbitrary size (export readiness). */
	renderFrame: (
		t: number,
		w: number,
		h: number,
	) => Promise<HTMLCanvasElement | null>;
}

interface Props {
	baseBackground: BaseBackground;
	shaderId: string;
	params: Record<string, unknown>;
	currentTimeSec: number;
	width: number;
	height: number;
}

const dpr = () =>
	Math.min(2, typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1);

const ShaderBackgroundCanvas = forwardRef<ShaderBackgroundCanvasHandle, Props>(
	function ShaderBackgroundCanvas(
		{ baseBackground, shaderId, params, currentTimeSec, width, height },
		ref,
	) {
		const canvasRef = useRef<HTMLCanvasElement | null>(null);
		const pipelineRef = useRef<WebGLPipeline | null>(null);
		const readyRef = useRef(false);

		const mod = SHADER_REGISTRY[shaderId] ?? SHADER_REGISTRY["fluted-glass"];

		// Latest props for the imperative draw() (kept off the effect dep graph).
		const latest = useRef({ params, width, height, currentTimeSec, mod });
		useEffect(() => {
			latest.current = { params, width, height, currentTimeSec, mod };
		}, [params, width, height, currentTimeSec, mod]);

		const draw = useCallback(() => {
			const p = pipelineRef.current;
			const { params, width, height, currentTimeSec, mod } = latest.current;
			if (!p || !p.ok || !readyRef.current) return;
			const scale = dpr();
			const w = Math.round(width * scale);
			const h = Math.round(height * scale);
			p.resize(w, h);
			p.render(mod.toUniforms(params, w, h, currentTimeSec));
		}, []);

		// Create the pipeline once; dispose on unmount.
		useEffect(() => {
			const canvas = canvasRef.current;
			if (!canvas) return;
			pipelineRef.current = new WebGLPipeline(canvas);
			return () => {
				pipelineRef.current?.dispose();
				pipelineRef.current = null;
				readyRef.current = false;
			};
		}, []);

		// Compile / swap program when the shader changes.
		useEffect(() => {
			const p = pipelineRef.current;
			if (!p) return;
			const ok = p.setProgram(BASE_VERT, mod.frag);
			if (!ok) console.error("[shader] setProgram failed:", shaderId);
			if (readyRef.current) draw();
		}, [shaderId, mod, draw]);

		// Rasterize the base background into the texture (only on base/size change).
		useEffect(() => {
			let cancelled = false;
			const scale = dpr();
			rasterizeBaseBackground(
				baseBackground,
				Math.round(width * scale),
				Math.round(height * scale),
			)
				.then((tex) => {
					if (cancelled) return;
					const p = pipelineRef.current;
					if (!p) return;
					p.setTexture(tex);
					readyRef.current = true;
					draw();
				})
				.catch((e) => console.error("[shader] rasterize failed:", e));
			return () => {
				cancelled = true;
			};
		}, [baseBackground, width, height, draw]);

		// Re-render when parameters or dimensions change.
		// biome-ignore lint/correctness/useExhaustiveDependencies: params/width/height are intentional redraw triggers; draw reads latest via ref
		useEffect(() => {
			draw();
		}, [draw, params, width, height]);

		// Continuous time-driven render only for animated shaders.
		// biome-ignore lint/correctness/useExhaustiveDependencies: currentTimeSec is an intentional redraw trigger for animated shaders
		useEffect(() => {
			if (mod.animated) draw();
		}, [draw, mod.animated, currentTimeSec]);

		useImperativeHandle(
			ref,
			() => ({
				renderFrame: async (t, w, h) => {
					const p = pipelineRef.current;
					const canvas = canvasRef.current;
					if (!p || !canvas) return null;
					const tex = await rasterizeBaseBackground(baseBackground, w, h);
					p.setTexture(tex);
					p.resize(w, h);
					p.render(mod.toUniforms(params, w, h, t));
					return canvas;
				},
			}),
			[baseBackground, params, mod],
		);

		return (
			<canvas
				ref={canvasRef}
				className="pointer-events-none absolute inset-0 h-full w-full"
			/>
		);
	},
);

export default ShaderBackgroundCanvas;
