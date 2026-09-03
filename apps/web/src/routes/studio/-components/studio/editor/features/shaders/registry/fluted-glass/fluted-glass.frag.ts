// WebGL1 (GLSL ES 1.00) fragment shader. Verified to compile.
export const FLUTED_GLASS_FRAG = `
precision mediump float;
varying vec2 v_uv;
uniform sampler2D u_texture;
uniform vec2 u_resolution;
uniform float u_time;      // reserved for animated shaders
uniform float u_size;      // 2..64
uniform float u_curvature; // 0.1..3.0
uniform float u_blur;      // 0..1
uniform int u_lensMode;    // 0 = cosine, 1 = curved/cylinder
uniform float u_sheen;     // 0..1 — lighting highlight opacity, independent of u_texture content

// Fixed flute depth: how far a flute's edge samples from its center, scaled by
// u_curvature below. Used to be a separate "Distortion" knob; folded in as a
// constant since it only duplicated what Curvature already controlled.
const float FLUTE_DEPTH = 0.11;

void main() {
	vec2 uv = v_uv;
	float col = fract(uv.x * u_size);
	float normalX;
	if (u_lensMode == 0) {
		normalX = -sin(col * 3.14159265 - 1.57079632);
	} else {
		float x = (col - 0.5) * 2.0;
		normalX = x / sqrt(max(0.001, 1.0 - x * x * 0.5));
	}
	vec2 sampleUV = uv + vec2(normalX * FLUTE_DEPTH * u_curvature, 0.0);
	vec4 color;
	if (u_blur > 0.001) {
		vec4 acc = vec4(0.0);
		float total = 0.0;
		for (int i = -4; i <= 4; i++) {
			float off = float(i) / 4.0;
			float w = 1.0 - abs(off);
			vec2 o = sampleUV + vec2(0.0, off * u_blur * 0.03);
			acc += texture2D(u_texture, clamp(o, 0.0, 1.0)) * w;
			total += w;
		}
		color = acc / total;
	} else {
		color = texture2D(u_texture, clamp(sampleUV, 0.0, 1.0));
	}

	// Sheen: models where two half-cylinder flutes physically meet. At the seam
	// itself (edgeDist == 0) real fluted glass shows a thin dark groove/crease, not
	// light — the two curved shoulders on either side of it are what catch the
	// light, so the highlight is a pair of bright lines flanking a dark centre line,
	// not one broad glow. col is the same per-flute coordinate (0..1) that drives
	// normalX above. This is independent of u_texture — the resample above is a
	// no-op on a flat colour, so this is what makes the effect read on solid/
	// gradient sources.
	// Both layers use mix (not add): right at the seam the resampled colour above is
	// discontinuous (normalX flips sign), which briefly grabs a stray texel —
	// additive light can't reliably cover that, so blend toward an explicit target
	// colour instead, which does.
	float edgeDist = min(col, 1.0 - col);
	float groove = smoothstep(0.012, 0.0, edgeDist);
	float rim = smoothstep(0.22, 0.06, edgeDist) * smoothstep(0.012, 0.05, edgeDist);
	color.rgb = mix(color.rgb, vec3(0.0), groove * u_sheen * 0.45);
	color.rgb = mix(color.rgb, vec3(1.0), rim * u_sheen);

	gl_FragColor = color;
}
`;
