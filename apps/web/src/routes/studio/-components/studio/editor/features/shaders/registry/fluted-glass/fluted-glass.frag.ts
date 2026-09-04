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

// The raw groove/rim/curve-shade sum saturates way too fast — u_sheen at 100% was
// hitting the same strength as ~30% felt like it should. Scale the whole thing down
// so the full 0..1 slider range maps to a gentler, more usable curve.
const float SHEEN_SCALE = 0.3;

// Photoshop-style Hard Light: below 0.5 the blend colour multiplies (darkens), above
// 0.5 it screens (lightens) — unlike a flat mix() toward white/black, both ends still
// carry the base pixel's own luminance and hue through, so a bright sheen picks up a
// tint of whatever colour it's sitting on instead of washing out to flat white.
vec3 hardLight(vec3 base, vec3 blend) {
	vec3 low = 2.0 * base * blend;
	vec3 high = 1.0 - 2.0 * (1.0 - base) * (1.0 - blend);
	return mix(low, high, step(0.5, blend));
}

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
	float edgeDist = min(col, 1.0 - col);
	float groove = smoothstep(0.012, 0.0, edgeDist);

	// Rim: one smooth Gaussian bump per shoulder instead of two multiplied hard-edged
	// smoothsteps — the old plateau-then-cutoff shape read as slightly uneven/segmented
	// at the transition; a single bump has no flat top and no kink, and widening
	// rimSpread lets each highlight reach further into the flute body on both sides.
	float rimPeak = 0.09;
	float rimSpread = 0.11;
	float rimDist = edgeDist - rimPeak;
	float rim = exp(-(rimDist * rimDist) / (2.0 * rimSpread * rimSpread));
	rim *= smoothstep(0.0, 0.02, edgeDist); // leave the groove's own centre uncontested

	// Curve shading: sweeps a soft light-to-shadow gradient across the WHOLE flute
	// body (not just the seams above) — the same normalX slope driving the UV warp,
	// so one half of every flute reads as facing the light and the other half as
	// turning away from it. This is what makes the glass read as continuously round
	// instead of flat-with-two-accents. Its strength rides on u_curvature (a rounder/
	// curvier setting should visibly look glassier, not just warp the image more), so
	// "how curvy" and "how lit" move together.
	float curveShade = clamp(normalX * (0.15 + 0.15 * u_curvature), -1.0, 1.0);

	// All three combine into one signed light amount, then apply ONCE through
	// hardLight — sequential mix() toward flat white/black (the old approach) erases
	// the base pixel entirely wherever it's strong. Hard Light instead multiplies/
	// screens against the base, so the sheen keeps reading as a highlight ON the
	// underlying colour rather than a white sticker over it, and right at the seam —
	// where the resampled colour above is discontinuous (normalX flips sign) and can
	// briefly grab a stray texel — the groove term still reliably overrides it because
	// hard-light screening at blend=1 still saturates to white same as before.
	float lightAmt = rim + max(curveShade, 0.0) * 0.4;
	float darkAmt = groove * 0.45 + max(-curveShade, 0.0) * 0.25;
	float glassFactor = clamp((lightAmt - darkAmt) * u_sheen * SHEEN_SCALE, -1.0, 1.0);
	vec3 blend = vec3(0.5 + 0.5 * glassFactor);
	color.rgb = hardLight(color.rgb, blend);

	gl_FragColor = color;
}
`;
