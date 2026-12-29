import { cappedDpr, isWebGLAvailable } from "@aadi-ui/core";

export type UniformValue = number | readonly number[] | Float32Array;
export type Uniforms = Record<string, UniformValue>;
export type ShaderStatus = "running" | "paused" | "static" | "lost";
export type ShaderImage = HTMLImageElement | HTMLCanvasElement | HTMLVideoElement | ImageBitmap;

export interface ShaderOptions {
  /** Fragment body: define `void main()` and write `gl_FragColor` (premultiplied alpha). See `shaderHeader` for what is in scope. */
  fragment: string;
  uniforms?: Uniforms;
  /** Textures, available as uImage0…uImage3 with their pixel sizes in uImageSize0…3. */
  images?: ShaderImage[];
  /** false draws one still frame. Default true. */
  animate?: boolean;
  /** Time multiplier. Default 1. */
  speed?: number;
  /** Seconds to start from, so stills look good. Default 8. */
  timeOffset?: number;
  /** Upper bound for devicePixelRatio. Default 1.5. */
  maxDpr?: number;
  onFirstFrame?: () => void;
  onStatusChange?: (s: ShaderStatus) => void;
}

/** What every fragment shader can use: time, size, pointer, five colours, noise and helpers. */
export const shaderHeader = /* glsl */ `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUv;
uniform float uTime;
uniform vec2 uRes;
uniform float uDpr;
uniform vec2 uPointer;
uniform float uHover;
uniform vec3 uColors[5];
uniform sampler2D uImage0, uImage1, uImage2, uImage3;
uniform vec2 uImageSize0, uImageSize1, uImageSize2, uImageSize3;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 hash2(vec2 p) { float n = hash(p); return vec2(n, hash(p + n + 17.1)); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; }
  return v;
}
/** Keeps shapes round on wide and tall canvases. */
vec2 aspect() { return uRes.x > uRes.y ? vec2(uRes.x / uRes.y, 1.0) : vec2(1.0, uRes.y / uRes.x); }
/** The five colours as one ramp, t from 0 to 1. */
vec3 ramp(float t) {
  t = clamp(t, 0.0, 1.0) * 4.0;
  vec3 c = mix(uColors[0], uColors[1], smoothstep(0.0, 1.0, t));
  c = mix(c, uColors[2], smoothstep(1.0, 2.0, t));
  c = mix(c, uColors[3], smoothstep(2.0, 3.0, t));
  return mix(c, uColors[4], smoothstep(3.0, 4.0, t));
}
/** uv for an image that covers the canvas (object-fit: cover). */
vec2 cover(vec2 uv, vec2 img) {
  float r = (uRes.x / uRes.y) / (img.x / img.y);
  return (uv - 0.5) * (r > 1.0 ? vec2(1.0, 1.0 / r) : vec2(r, 1.0)) + 0.5;
}
float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
/** Hides banding on 8-bit screens. */
vec3 dither(vec3 c) { return c + (hash(gl_FragCoord.xy) - 0.5) * 2.5 / 255.0; }
`;

const VERT = "attribute vec2 p; varying vec2 vUv; void main(){ vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }";

interface Program {
  prog: WebGLProgram;
  uniforms: Map<string, { loc: WebGLUniformLocation; type: number; size: number }>;
}

/**
 * One WebGL context for every shader on the page. Browsers allow about 16 live
 * contexts and drop the oldest beyond that; here each surface is a plain 2D canvas
 * and the shared context draws into them in turn, so there is no limit.
 */
class SharedGL {
  private canvas = document.createElement("canvas");
  private gl: WebGLRenderingContext;
  private programs = new Map<string, Program | null>();
  private surfaces = new Set<ShaderSurface>();
  private raf = 0;
  private last = 0;
  private slow = 0;
  /** Drops on devices that can't keep up, so motion stays smooth and only sharpness gives. */
  quality = 1;
  lost = false;

  constructor() {
    this.canvas.width = this.canvas.height = 1;
    const gl = this.canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "low-power" });
    if (!gl) throw new Error("WebGL unavailable");
    this.gl = gl;
    this.setup();
    this.canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.lost = true;
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      for (const s of this.surfaces) s.contextLost();
    });
    this.canvas.addEventListener("webglcontextrestored", () => {
      this.lost = false;
      this.programs.clear();
      this.setup();
      for (const s of this.surfaces) s.contextRestored();
      this.wake();
    });
    document.addEventListener("visibilitychange", () => { this.last = 0; this.wake(); });
  }

  private setup() {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  }

  add(s: ShaderSurface) { this.surfaces.add(s); this.wake(); }
  remove(s: ShaderSurface) { this.surfaces.delete(s); }
  wake() { if (!this.raf && !this.lost && !document.hidden) this.raf = requestAnimationFrame(this.tick); }

  private tick = (ts: number) => {
    this.raf = 0;
    if (document.hidden || this.lost) return;
    const ms = this.last ? ts - this.last : 16;
    this.last = ts;
    const live = [...this.surfaces].filter((s) => s.active);
    if (!live.length) { this.last = 0; return; }
    for (const s of live) s.step(Math.min(ms / 1000, 0.05));
    // Half a second of slow frames in a row: render fewer pixels.
    this.slow = ms > 26 && ms < 400 ? this.slow + 1 : Math.max(0, this.slow - 2);
    if (this.slow > 24 && this.quality > 0.4) {
      this.quality = Math.max(0.4, this.quality * 0.75);
      this.slow = 0;
      for (const s of this.surfaces) s.resize();
    }
    this.wake();
  };

  private program(fragment: string): Program | null {
    const cached = this.programs.get(fragment);
    if (cached !== undefined) return cached;
    const gl = this.gl;
    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    };
    const prog = gl.createProgram()!;
    const fs = compile(gl.FRAGMENT_SHADER, shaderHeader + fragment);
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, fs);
    gl.bindAttribLocation(prog, 0, "p");
    gl.linkProgram(prog);
    let out: Program | null = null;
    if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      const uniforms: Program["uniforms"] = new Map();
      const n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS) as number;
      for (let i = 0; i < n; i++) {
        const u = gl.getActiveUniform(prog, i)!;
        uniforms.set(u.name.replace(/\[0\]$/, ""), { loc: gl.getUniformLocation(prog, u.name)!, type: u.type, size: u.size });
      }
      out = { prog, uniforms };
    } else if (!gl.isContextLost()) {
      console.warn("[aadi-ui/shaders] shader failed to compile, showing the fallback.\n" + (gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(prog)));
    }
    this.programs.set(fragment, out);
    return out;
  }

  texture(img: ShaderImage): WebGLTexture | null {
    const gl = this.gl;
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    } catch {
      gl.deleteTexture(t); // cross-origin image without CORS headers
      return null;
    }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return t;
  }
  freeTexture(t: WebGLTexture | null) { if (t && !this.lost) this.gl.deleteTexture(t); }

  draw(target: CanvasRenderingContext2D, fragment: string, values: Uniforms, textures: (WebGLTexture | null)[]): boolean {
    if (this.lost) return false;
    const p = this.program(fragment);
    if (!p) return false;
    const gl = this.gl;
    const { width: w, height: h } = target.canvas;
    if (this.canvas.width < w || this.canvas.height < h) {
      this.canvas.width = Math.max(this.canvas.width, w);
      this.canvas.height = Math.max(this.canvas.height, h);
    }
    gl.viewport(0, 0, w, h);
    gl.useProgram(p.prog);
    textures.forEach((t, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
      const u = p.uniforms.get(`uImage${i}`);
      if (u) gl.uniform1i(u.loc, i);
    });
    for (const [name, u] of p.uniforms) {
      const v = values[name];
      if (v === undefined || u.type === gl.SAMPLER_2D) continue;
      const a = typeof v === "number" ? [v] : v;
      if (u.type === gl.FLOAT) gl.uniform1fv(u.loc, a);
      else if (u.type === gl.FLOAT_VEC2) gl.uniform2fv(u.loc, a);
      else if (u.type === gl.FLOAT_VEC3) gl.uniform3fv(u.loc, a);
      else if (u.type === gl.FLOAT_VEC4) gl.uniform4fv(u.loc, a);
      else gl.uniform1iv(u.loc, a);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    target.clearRect(0, 0, w, h);
    target.drawImage(this.canvas, 0, this.canvas.height - h, w, h, 0, 0, w, h);
    return true;
  }
}

let shared: SharedGL | null | undefined;
function getShared(): SharedGL | null {
  if (shared !== undefined) return shared;
  try {
    shared = isWebGLAvailable() ? new SharedGL() : null;
  } catch {
    shared = null;
  }
  return shared;
}

/**
 * One shader on one canvas, without React:
 * `const s = ShaderSurface.create(canvas, { fragment })`, then `s.set({ uAmount: 1 })` and `s.destroy()`.
 * Pauses off screen and in hidden tabs.
 */
export class ShaderSurface {
  /** null when WebGL is unavailable or the shader can't run here: show your fallback. */
  static create(canvas: HTMLCanvasElement, options: ShaderOptions): ShaderSurface | null {
    const gl = getShared();
    const ctx = canvas.getContext("2d");
    if (!gl || gl.lost || !ctx) return null;
    const s = new ShaderSurface(canvas, ctx, gl, options);
    if (s.failed) { s.destroy(); return null; }
    return s;
  }

  private values: Uniforms;
  private textures: (WebGLTexture | null)[] = [];
  private images: ShaderImage[] = [];
  private onScreen = true;
  private animate: boolean;
  private speed: number;
  private dead = false;
  private sent = false;
  private status?: ShaderStatus;
  private ro: ResizeObserver;
  private io?: IntersectionObserver;
  private until = 0;
  failed = false;
  time: number;

  private constructor(private canvas: HTMLCanvasElement, private ctx: CanvasRenderingContext2D, private gl: SharedGL, private o: ShaderOptions) {
    this.values = { uPointer: [0.5, 0.5], uHover: 0, uColors: [0, 0, 0, 0.25, 0.25, 0.25, 0.5, 0.5, 0.5, 0.75, 0.75, 0.75, 1, 1, 1], ...o.uniforms };
    this.animate = o.animate ?? true;
    this.speed = o.speed ?? 1;
    this.time = o.timeOffset ?? 8;
    if (o.images) this.setImages(o.images, false);
    this.resize();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    if (typeof IntersectionObserver !== "undefined") {
      this.io = new IntersectionObserver((e) => { this.onScreen = !!e[e.length - 1]?.isIntersecting; this.sync(); }, { rootMargin: "64px" });
      this.io.observe(canvas);
    }
    gl.add(this);
    this.sync();
  }

  /** Whether the shared loop should step this surface. */
  get active() { return !this.dead && this.onScreen && !this.gl.lost && (this.animate || this.time < this.until); }

  step(dt: number) { this.time += dt * this.speed; this.render(); if (!this.active) this.sync(); }

  /** Change uniforms; redraws at once when the surface is still. */
  set(values: Uniforms) { Object.assign(this.values, values); if (!this.active) this.render(); }
  setSpeed(v: number) { this.speed = v; }
  setAnimate(v: boolean) { this.animate = v; this.sync(); }
  /** Keep a still surface moving for a moment (a ripple settling). */
  run(seconds: number) { this.until = Math.max(this.until, this.time + seconds * this.speed); this.sync(); }

  /** Returns false when an image can't be read (cross-origin without CORS). */
  setImages(images: ShaderImage[], draw = true): boolean {
    this.textures.forEach((t) => this.gl.freeTexture(t));
    this.images = images;
    this.textures = images.map((i) => this.gl.texture(i));
    images.forEach((i, n) => {
      const el = i as HTMLImageElement & HTMLVideoElement;
      this.values[`uImageSize${n}`] = [el.naturalWidth || el.videoWidth || el.width || 1, el.naturalHeight || el.videoHeight || el.height || 1];
    });
    const ok = this.textures.every(Boolean);
    this.failed = !ok;
    if (draw && !this.active) this.render();
    return ok;
  }

  resize() {
    const k = cappedDpr(this.o.maxDpr ?? 1.5) * this.gl.quality;
    const w = Math.max(1, Math.round(this.canvas.clientWidth * k));
    const h = Math.max(1, Math.round(this.canvas.clientHeight * k));
    if (w === this.canvas.width && h === this.canvas.height && this.sent) return;
    this.canvas.width = w;
    this.canvas.height = h;
    this.render();
  }

  render() {
    if (this.dead || this.failed) return;
    this.values.uTime = this.time;
    this.values.uRes = [this.canvas.width, this.canvas.height];
    this.values.uDpr = this.canvas.width / Math.max(1, this.canvas.clientWidth);
    const ok = this.gl.draw(this.ctx, this.o.fragment, this.values, this.textures);
    if (!ok) { if (!this.gl.lost) this.failed = true; return; }
    if (!this.sent) { this.sent = true; this.o.onFirstFrame?.(); }
  }

  contextLost() { this.textures = []; this.report("lost"); }
  contextRestored() { if (this.images.length) this.setImages(this.images, false); this.render(); this.sync(); }

  destroy() {
    if (this.dead) return;
    this.dead = true;
    this.ro?.disconnect();
    this.io?.disconnect();
    this.textures.forEach((t) => this.gl.freeTexture(t));
    this.gl.remove(this);
  }

  private sync() {
    if (this.dead) return;
    if (this.active) this.gl.wake();
    this.report(this.gl.lost ? "lost" : this.active ? "running" : this.animate ? "paused" : "static");
  }
  private report(s: ShaderStatus) { if (s !== this.status) { this.status = s; this.o.onStatusChange?.(s); } }
}
