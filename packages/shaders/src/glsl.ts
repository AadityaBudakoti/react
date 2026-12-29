/** Fragment bodies for the ready-made effects. All original; each runs after `shaderHeader`. */

export const meshGradientGlsl = /* glsl */ `
uniform float uWarp;
void main() {
  vec2 a = aspect(), p = (vUv - 0.5) * a;
  float t = uTime * 0.16;
  p += uWarp * 0.28 * (vec2(noise(p * 1.7 + t), noise(p * 1.7 - t + 9.0)) - 0.5);
  vec3 col = vec3(0.0); float sum = 0.0;
  for (int i = 0; i < 5; i++) {
    float k = float(i);
    vec2 c = 0.46 * a * vec2(sin(t * (0.7 + k * 0.13) + k * 2.4), cos(t * (0.55 + k * 0.17) + k * 1.7 + 0.6));
    float w = 1.0 / (pow(length(p - c), 3.2) + 0.012);
    col += w * uColors[i]; sum += w;
  }
  gl_FragColor = vec4(dither(col / sum), 1.0);
}`;

export const silkGlsl = /* glsl */ `
uniform float uFolds;
void main() {
  vec2 p = (vUv - 0.5) * aspect();
  float t = uTime * 0.14;
  p = mat2(0.88, -0.47, 0.47, 0.88) * p;
  float bend = 0.34 * sin(p.x * 1.9 + t) + 0.16 * sin(p.x * 3.7 - t * 1.4 + p.y * 2.0) + 0.5 * noise(p * 1.4 + t * 0.4);
  float x = (p.y + bend) * uFolds;
  float f = 0.5 + 0.5 * sin(x);
  // The derivative of the fold tells which side faces the light.
  float lit = 0.5 + 0.5 * cos(x + 0.7);
  float thread = 0.994 + 0.006 * sin((p.x + bend * 0.2) * uRes.y * 0.9);
  vec3 col = mix(uColors[0], uColors[1], smoothstep(0.0, 0.75, f));
  col = mix(col, uColors[2], smoothstep(0.45, 1.0, f * (0.6 + 0.6 * noise(p * 1.1 - t))));
  col = mix(col, uColors[3], 0.55 * pow(lit, 5.0));
  col += uColors[4] * 0.24 * pow(lit, 22.0);
  gl_FragColor = vec4(dither(col * thread), 1.0);
}`;

export const fogGlsl = /* glsl */ `
uniform float uDensity;
void main() {
  vec2 p = (vUv - 0.5) * aspect() * 2.2;
  float t = uTime * 0.05;
  vec2 q = vec2(fbm(p + t), fbm(p - t + 5.2));
  float f = fbm(p + 1.8 * q + vec2(t * 1.6, 0.0));
  float a = smoothstep(0.52 - uDensity * 0.42, 1.08 - uDensity * 0.3, f + 0.12 * q.x);
  vec3 col = mix(uColors[3], uColors[4], smoothstep(0.3, 0.8, f));
  a *= 0.92;
  gl_FragColor = vec4(dither(col) * a, a);
}`;

export const causticsGlsl = /* glsl */ `
uniform float uScale;
float cell(vec2 p, float t) {
  vec2 i = floor(p), f = fract(p);
  float a = 8.0, b = 8.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y));
    vec2 h = hash2(i + g);
    vec2 d = g + 0.5 + 0.42 * sin(t + 6.283 * h) - f;
    float l = dot(d, d);
    if (l < a) { b = a; a = l; } else if (l < b) b = l;
  }
  return sqrt(b) - sqrt(a); // 0 on the borders between cells: that is where light gathers
}
void main() {
  vec2 p = (vUv - 0.5) * aspect() * uScale;
  float t = uTime * 0.55;
  p += 0.22 * vec2(noise(p * 1.3 + t * 0.4), noise(p * 1.3 - t * 0.4 + 4.0));
  float l1 = pow(1.0 - clamp(cell(p, t), 0.0, 1.0), 7.0);
  float l2 = pow(1.0 - clamp(cell(p * 1.37 + 3.1, t * 1.2), 0.0, 1.0), 7.0);
  float l = l1 * 0.75 + l2 * 0.5 + l1 * l2 * 0.9;
  vec3 col = mix(uColors[1], uColors[0], smoothstep(0.0, 1.0, 1.0 - vUv.y));
  col = mix(col, uColors[2], 0.45 * noise(p * 0.5 + t * 0.2));
  col += (uColors[3] * 0.55 + uColors[4] * 0.35 * l) * l;
  gl_FragColor = vec4(dither(min(col, 1.0)), 1.0);
}`;

export const metaballsGlsl = /* glsl */ `
uniform float uSize;
void main() {
  vec2 a = aspect(), p = (vUv - 0.5) * a;
  float t = uTime * 0.4, sum = 0.0;
  vec3 col = vec3(0.0); vec2 g = vec2(0.0);
  for (int i = 0; i < 7; i++) {
    float k = float(i);
    vec2 c = 0.33 * a * vec2(sin(t * (0.5 + k * 0.09) + k * 1.9), cos(t * (0.62 - k * 0.05) + k * 2.7));
    float r = uSize * (0.105 + 0.045 * sin(k * 3.1));
    if (i == 6) { c = mix(c, (uPointer - 0.5) * a, uHover); r = uSize * 0.13; }
    vec2 d = p - c;
    float w = r * r / (dot(d, d) + 0.0006);
    vec3 ck = i < 3 ? mix(uColors[1], uColors[2], k * 0.5) : mix(uColors[2], uColors[3], (k - 3.0) / 3.0);
    col += ck * w; sum += w; g -= 2.0 * d * w / (dot(d, d) + 0.0006);
  }
  float e = 1.6 * fwidth_(sum);
  float m = smoothstep(1.0 - e, 1.0 + e, sum);
  // 1 - 1/sum is a sphere's height squared for a single ball, so each blob is round and joins stay smooth.
  float hgt = sqrt(max(1.0 - 1.0 / max(sum, 1.0), 0.02));
  vec3 n = normalize(vec3(-g * uSize * 0.11 / (2.0 * hgt * sum * sum), 1.0));
  vec3 L = normalize(vec3(-0.45, 0.65, 0.75));
  float spec = pow(max(dot(reflect(-L, n), vec3(0, 0, 1)), 0.0), 26.0);
  vec3 body = col / sum;
  body *= 0.82 + 0.3 * max(dot(n, L), 0.0);
  body += uColors[4] * 0.75 * spec + 0.14 * pow(1.0 - n.z, 2.0);
  gl_FragColor = vec4(min(body, 1.0) * m, m);
}`.replace("void main", "float fwidth_(float v) { return clamp(v * 6.0 / min(uRes.x, uRes.y), 0.004, 0.2); }\nvoid main");

export const thermalGlsl = /* glsl */ `
uniform float uHeat;
void main() {
  vec2 a = aspect(), p = (vUv - 0.5) * a;
  float t = uTime * 0.09;
  float f = fbm(p * 1.5 + vec2(t, -t * 1.6) + 0.9 * fbm(p * 2.0 - t));
  f = smoothstep(0.18, 0.86, f) * (0.75 + 0.35 * uHeat);
  float d = length(p - (uPointer - 0.5) * a);
  f += uHover * 0.55 * exp(-d * d * 14.0);
  float grain = (hash(gl_FragCoord.xy + floor(uTime * 12.0)) - 0.5) * 0.035;
  gl_FragColor = vec4(ramp(f + grain), 1.0);
}`;

/** uDrops: x, y (uv), start time, strength. */
export const rippleGlsl = /* glsl */ `
uniform vec4 uDrops[6];
uniform float uAmount;
void main() {
  vec2 a = aspect(), off = vec2(0.0); float light = 0.0;
  for (int i = 0; i < 6; i++) {
    float age = uTime - uDrops[i].z;
    if (uDrops[i].w <= 0.0 || age < 0.0 || age > 2.6) continue;
    vec2 d = (vUv - uDrops[i].xy) * a;
    float l = length(d) + 1e-4, front = age * 0.62;
    float env = exp(-pow((l - front) * 7.0, 2.0)) * exp(-age * 1.7) * uDrops[i].w;
    float w = sin((l - front) * 46.0) * env;
    off += d / l * w; light += cos((l - front) * 46.0) * env;
  }
  vec2 uv = cover(vUv - off / a * 0.03 * uAmount, uImageSize0);
  vec3 c = texture2D(uImage0, uv).rgb;
  gl_FragColor = vec4(c + light * 0.10 * uAmount, 1.0);
}`;

export const transitionGlsl = /* glsl */ `
uniform float uProgress;
uniform float uEffect;
vec3 A(vec2 u) { return texture2D(uImage0, cover(u, uImageSize0)).rgb; }
vec3 B(vec2 u) { return texture2D(uImage1, cover(u, uImageSize1)).rgb; }
void main() {
  float p = clamp(uProgress, 0.0, 1.0); vec2 u = vUv, a = aspect(); vec3 c;
  if (uEffect < 0.5) {            // dissolve
    float n = fbm(u * a * 5.0) * 0.8 + 0.2 * noise(u * a * 40.0);
    float e = p * 1.25 - 0.12;
    float m = smoothstep(e + 0.05, e - 0.05, n);
    float glow = smoothstep(0.09, 0.0, abs(n - e)) * sin(p * 3.1416);
    c = mix(A(u), B(u), m) + glow * vec3(0.9, 0.75, 0.55) * 0.4;
  } else if (uEffect < 1.5) {     // ripple
    vec2 d = (u - 0.5) * a; float l = length(d) + 1e-4;
    float w = sin(l * 26.0 - p * 22.0) * sin(p * 3.1416);
    vec2 o = d / l / a * w * 0.035;
    c = mix(A(u + o), B(u + o), smoothstep(0.0, 1.0, p * 1.9 - l * 0.9));
  } else if (uEffect < 2.5) {     // melt
    float col = noise(vec2(u.x * 14.0, 3.0)) * 0.55 + noise(vec2(u.x * 60.0, 8.0)) * 0.12;
    float drop = clamp(p * (1.7 + col) - col * 0.7, 0.0, 1.7);
    float y = u.y + drop;
    c = y > 1.0 ? B(u) : A(vec2(u.x, y));
    c *= 1.0 - 0.35 * smoothstep(1.0, 1.05, y) * smoothstep(1.16, 1.05, y) * (1.0 - p);
  } else {                        // pixels
    float k = sin(p * 3.1416); float n = mix(220.0, 14.0, pow(k, 0.45));
    vec2 g = n * a; vec2 q = k < 0.02 ? u : (floor(u * g) + 0.5) / g;
    c = mix(A(q), B(q), smoothstep(0.42, 0.58, p + (hash(floor(u * g)) - 0.5) * 0.2));
  }
  gl_FragColor = vec4(c, 1.0);
}`;

export const ditherGlsl = /* glsl */ `
uniform float uCell; // CSS px
uniform float uMode;
uniform float uContrast;
uniform vec3 uInk, uPaper;
float b2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
float b4(vec2 a) { return b2(0.5 * a) * 0.25 + b2(a); }
float b8(vec2 a) { return b4(0.5 * a) * 0.25 + b2(a); }
float tone(vec2 px) {
  vec3 c = texture2D(uImage0, cover(px / uRes, uImageSize0)).rgb;
  return clamp((luma(c) - 0.5) * uContrast + 0.5, 0.0, 1.0);
}
void main() {
  vec2 px = gl_FragCoord.xy; float m, cell = max(1.0, floor(uCell * uDpr + 0.5));
  if (uMode < 0.5) {
    vec2 c = floor(px / cell);
    m = step(b8(c) + 0.008, tone((c + 0.5) * cell));
  } else {
    mat2 r = mat2(0.7071, -0.7071, 0.7071, 0.7071);
    vec2 g = r * px / (cell * 1.8); vec2 c = floor(g) + 0.5;
    float l = tone(c * cell * 1.8 * r);
    float rad = sqrt(1.0 - l) * 0.72;
    m = smoothstep(rad - 0.06, rad + 0.06, length(g - c));
  }
  gl_FragColor = vec4(mix(uInk, uPaper, m), 1.0);
}`;

export const foilGlsl = /* glsl */ `
uniform float uStrength;
vec3 spectrum(float t) { return 0.7 + 0.3 * cos(6.2832 * (t + vec3(0.0, 0.33, 0.67))); }
void main() {
  vec2 a = aspect(), p = (vUv - 0.5) * a, m = (uPointer - 0.5) * a;
  float tilt = dot(m, vec2(0.8, 0.6)) + uTime * 0.02;
  float weave = 0.16 * noise(p * 3.0) + 0.012 * sin((p.x - p.y) * 260.0);
  float band = dot(p, vec2(0.75, 0.66)) * 1.35 + tilt * 1.6 + weave;
  vec3 c = spectrum(band);
  vec2 g = p * 70.0; float s = hash(floor(g));
  float spark = step(0.965, s) * pow(0.5 + 0.5 * sin(s * 90.0 + tilt * 24.0), 8.0) * smoothstep(0.5, 0.1, length(fract(g) - 0.5));
  float sheen = exp(-pow((dot(p - m, vec2(0.75, 0.66))) * 2.6, 2.0));
  float al = uStrength * (0.26 + 0.6 * sheen * (0.6 + 0.4 * uHover)) + spark * uStrength;
  al = clamp(al, 0.0, 0.92);
  gl_FragColor = vec4(min(c + spark, 1.0) * al, al);
}`;

export const lensGlsl = /* glsl */ `
uniform vec2 uCenter;   // CSS px from the bottom left
uniform vec2 uHalf;     // half size, CSS px
uniform float uRadius;  // corner radius, CSS px
uniform float uZoom, uBend, uFringe, uFrost;
float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
vec3 img(vec2 px) { return texture2D(uImage0, cover(px * uDpr / uRes, uImageSize0)).rgb; }
void main() {
  vec2 px = gl_FragCoord.xy / uDpr, p = px - uCenter;
  float d = box(p, uHalf, uRadius);
  vec3 base = img(px);
  float sh = exp(-pow(max(box(p + vec2(0.0, 0.10 * uHalf.y), uHalf, uRadius), 0.0) / (uHalf.y * 0.28), 2.0));
  base *= 1.0 - 0.26 * sh;
  float edge = min(uHalf.x, uHalf.y) * 0.62;
  float k = clamp(1.0 + d / edge, 0.0, 1.0);           // 0 in the flat middle, 1 at the rim
  float e = 1.0;
  vec2 n = normalize(vec2(box(p + vec2(e, 0), uHalf, uRadius) - box(p - vec2(e, 0), uHalf, uRadius), box(p + vec2(0, e), uHalf, uRadius) - box(p - vec2(0, e), uHalf, uRadius)) + 1e-5);
  // A dome bends light inwards, sharply near the rim.
  float slope = k * k * k / sqrt(max(1.0 - k * k * 0.92, 0.05));
  vec2 src = uCenter + p / uZoom - n * slope * edge * 0.42 * uBend;
  vec2 fr = n * slope * edge * 0.055 * uFringe;
  vec3 g;
  if (uFrost > 0.0) {
    g = vec3(0.0);
    for (int i = 0; i < 12; i++) { float q = float(i); vec2 o = uFrost * sqrt((q + 0.5) / 12.0) * vec2(cos(q * 2.4), sin(q * 2.4)); g += img(src + o); }
    g /= 12.0;
  } else g = vec3(img(src - fr).r, img(src).g, img(src + fr).b);
  g = mix(g, vec3(1.0), 0.05);
  float rim = smoothstep(-2.6, -0.6, d);
  float light = pow(abs(dot(n, normalize(vec2(-0.6, 0.8)))), 3.0);
  g += rim * (0.16 + 0.75 * light) + 0.10 * k * k * light;
  gl_FragColor = vec4(mix(g, base, smoothstep(-0.8, 0.8, d)), 1.0);
}`;
