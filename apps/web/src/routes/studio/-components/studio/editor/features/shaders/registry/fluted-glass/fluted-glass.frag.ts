// WebGL1 (GLSL ES 1.00) fragment shader. Verified to compile.
export const FLUTED_GLASS_FRAG = `
precision mediump float;
varying vec2 v_uv;
uniform sampler2D u_texture;
uniform vec2 u_resolution;
uniform float u_time;      // reserved for animated shaders
uniform float u_size;      // 2..64
uniform float u_curvature; // 0.1..3.0
uniform float u_distortion;// 0..0.5
uniform float u_blur;      // 0..1
uniform int u_lensMode;    // 0 = cosine, 1 = curved/cylinder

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
	vec2 sampleUV = uv + vec2(normalX * u_distortion * u_curvature, 0.0);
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
	gl_FragColor = color;
}
`;
