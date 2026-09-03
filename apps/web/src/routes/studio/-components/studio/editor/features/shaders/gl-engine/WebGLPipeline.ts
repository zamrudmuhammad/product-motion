// Explicitly-typed uniform value so float uniforms are never set via uniform1i.
export type UniformSpec =
	| { t: "f"; v: number }
	| { t: "i"; v: number }
	| { t: "2f"; v: [number, number] };

/**
 * Minimal WebGL1 pipeline: one full-screen quad + one texture + one program.
 * Renders on demand; no internal animation loop.
 */
export class WebGLPipeline {
	private gl: WebGLRenderingContext | null = null;
	private program: WebGLProgram | null = null;
	private quadBuffer: WebGLBuffer | null = null;
	private texture: WebGLTexture | null = null;
	private uniformLocations = new Map<string, WebGLUniformLocation | null>();
	private aPositionLoc = -1;

	constructor(canvas: HTMLCanvasElement) {
		this.gl = canvas.getContext("webgl", {
			preserveDrawingBuffer: true,
			premultipliedAlpha: false,
			antialias: true,
		});
		if (!this.gl) {
			console.error("[shader] WebGL1 not supported");
		}
	}

	get ok(): boolean {
		return !!this.gl && !this.gl.isContextLost() && !!this.program;
	}

	setProgram(vertSrc: string, fragSrc: string): boolean {
		const gl = this.gl;
		if (!gl) return false;

		const vert = this.compile(gl.VERTEX_SHADER, vertSrc);
		const frag = this.compile(gl.FRAGMENT_SHADER, fragSrc);
		if (!vert || !frag) return false;

		const program = gl.createProgram();
		if (!program) return false;
		gl.attachShader(program, vert);
		gl.attachShader(program, frag);
		gl.linkProgram(program);
		gl.deleteShader(vert);
		gl.deleteShader(frag);

		if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
			console.error("[shader] link error:", gl.getProgramInfoLog(program));
			gl.deleteProgram(program);
			return false;
		}

		if (this.program) gl.deleteProgram(this.program);
		this.program = program;
		this.uniformLocations.clear();

		if (!this.quadBuffer) this.quadBuffer = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
		gl.bufferData(
			gl.ARRAY_BUFFER,
			new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
			gl.STATIC_DRAW,
		);
		this.aPositionLoc = gl.getAttribLocation(program, "a_position");
		return true;
	}

	private compile(type: number, src: string): WebGLShader | null {
		const gl = this.gl;
		if (!gl) return null;
		const shader = gl.createShader(type);
		if (!shader) return null;
		gl.shaderSource(shader, src);
		gl.compileShader(shader);
		if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
			console.error(
				"[shader] compile error:",
				gl.getShaderInfoLog(shader) || "(no log)",
				"\nsource length:",
				src.length,
			);
			gl.deleteShader(shader);
			return null;
		}
		return shader;
	}

	private loc(name: string): WebGLUniformLocation | null {
		if (this.uniformLocations.has(name)) {
			return this.uniformLocations.get(name) ?? null;
		}
		const gl = this.gl;
		if (!gl || !this.program) return null;
		const l = gl.getUniformLocation(this.program, name);
		this.uniformLocations.set(name, l);
		return l;
	}

	setTexture(source: TexImageSource): void {
		const gl = this.gl;
		if (!gl) return;
		if (!this.texture) this.texture = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_2D, this.texture);
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
	}

	resize(w: number, h: number): void {
		const gl = this.gl;
		if (!gl) return;
		const canvas = gl.canvas as HTMLCanvasElement;
		if (canvas.width !== w || canvas.height !== h) {
			canvas.width = w;
			canvas.height = h;
		}
		gl.viewport(0, 0, w, h);
	}

	render(uniforms: Record<string, UniformSpec>): void {
		const gl = this.gl;
		if (!gl || !this.program || gl.isContextLost()) return;

		// biome-ignore lint/correctness/useHookAtTopLevel: gl.useProgram is a WebGL call, not a React hook
		gl.useProgram(this.program);

		if (this.quadBuffer && this.aPositionLoc >= 0) {
			gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
			gl.enableVertexAttribArray(this.aPositionLoc);
			gl.vertexAttribPointer(this.aPositionLoc, 2, gl.FLOAT, false, 0, 0);
		}

		if (this.texture) {
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D, this.texture);
			const tl = this.loc("u_texture");
			if (tl) gl.uniform1i(tl, 0);
		}

		for (const [name, u] of Object.entries(uniforms)) {
			const l = this.loc(name);
			if (!l) continue;
			if (u.t === "f") gl.uniform1f(l, u.v);
			else if (u.t === "i") gl.uniform1i(l, u.v);
			else gl.uniform2f(l, u.v[0], u.v[1]);
		}

		gl.drawArrays(gl.TRIANGLES, 0, 6);
	}

	dispose(): void {
		const gl = this.gl;
		if (!gl) return;
		// Delete owned resources. Do NOT force WEBGL_lose_context here — the canvas
		// is being unmounted by React and the context is released with it; forcing
		// loss can poison a reused canvas element.
		if (this.texture) gl.deleteTexture(this.texture);
		if (this.quadBuffer) gl.deleteBuffer(this.quadBuffer);
		if (this.program) gl.deleteProgram(this.program);
		this.texture = null;
		this.quadBuffer = null;
		this.program = null;
		this.uniformLocations.clear();
		this.gl = null;
	}
}
