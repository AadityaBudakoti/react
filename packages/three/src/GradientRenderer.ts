import {
  Color,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderer,
} from "three";
import {
  cappedDpr,
  gradientFragment,
  gradientPalettes,
  gradientVertexFullscreen,
  hexToRgb01,
  isWebGLAvailable,
  type GradientColors,
} from "@aadi-ui/core";

export type GradientStatus = "running" | "paused" | "static" | "lost" | "disposed";

export interface GradientRendererOptions {
  colors?: GradientColors;
  /** 1 = default drift speed. 0 freezes motion but still renders. */
  speed?: number;
  /** Film grain amount, 0–1. A little grain hides banding on cheap panels. */
  grain?: number;
  /** false renders a single still frame (use for reduced motion). */
  animate?: boolean;
  /** Upper bound for devicePixelRatio. */
  maxDpr?: number;
  /** Seconds into the animation to start from, so stills are not all identical. */
  timeOffset?: number;
  onFirstFrame?: () => void;
  onStatusChange?: (status: GradientStatus) => void;
}

/**
 * Framework-free animated mesh gradient. Owns its WebGL context and cleans
 * everything up in `dispose()`. Pauses itself when off-screen or when the
 * tab is hidden, so it never burns battery in the background.
 */
export class GradientRenderer {
  /** Returns null when WebGL is unavailable, so callers must handle a fallback. */
  static create(canvas: HTMLCanvasElement, options: GradientRendererOptions = {}): GradientRenderer | null {
    if (!isWebGLAvailable()) return null;
    try {
      return new GradientRenderer(canvas, options);
    } catch (err) {
      if (import.meta.env?.DEV) console.warn("[GradientRenderer] WebGL init failed, using fallback.", err);
      return null;
    }
  }

  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private geometry = new PlaneGeometry(2, 2);
  private material: ShaderMaterial;
  private raf = 0;
  private lastTs = 0;
  private time: number;
  private animate: boolean;
  private onScreen = true;
  private pageVisible = true;
  private lost = false;
  private disposed = false;
  private firstFrameSent = false;
  private status: GradientStatus | undefined;
  private resizeObserver?: ResizeObserver;
  private intersectionObserver?: IntersectionObserver;

  private constructor(
    private canvas: HTMLCanvasElement,
    private options: GradientRendererOptions,
  ) {
    this.animate = options.animate ?? true;
    this.time = options.timeOffset ?? 12;

    this.renderer = new WebGLRenderer({
      canvas,
      antialias: false, // full-screen gradient: AA buys nothing
      alpha: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
      premultipliedAlpha: false,
    });
    this.renderer.setPixelRatio(cappedDpr(options.maxDpr ?? 1.5));

    this.material = new ShaderMaterial({
      vertexShader: gradientVertexFullscreen,
      fragmentShader: gradientFragment,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uTime: { value: this.time },
        uSpeed: { value: options.speed ?? 1 },
        uGrain: { value: options.grain ?? 0.15 },
        uAspect: { value: new Vector2(1, 1) },
        uColors: { value: toColors(options.colors ?? gradientPalettes.aurora) },
      },
    });
    this.scene.add(new Mesh(this.geometry, this.material));

    this.resize();
    this.bind();
    this.renderFrame();
    this.syncLoop();
  }

  setColors(colors: GradientColors): void {
    this.material.uniforms.uColors!.value = toColors(colors);
    this.renderIfIdle();
  }

  setSpeed(speed: number): void {
    this.material.uniforms.uSpeed!.value = speed;
  }

  setGrain(grain: number): void {
    this.material.uniforms.uGrain!.value = grain;
    this.renderIfIdle();
  }

  setAnimate(animate: boolean): void {
    this.animate = animate;
    this.syncLoop();
  }

  getStatus(): GradientStatus | undefined {
    return this.status;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.resizeObserver?.disconnect();
    this.intersectionObserver?.disconnect();
    document.removeEventListener("visibilitychange", this.onVisibility);
    this.canvas.removeEventListener("webglcontextlost", this.onLost);
    this.canvas.removeEventListener("webglcontextrestored", this.onRestored);
    this.geometry.dispose();
    this.material.dispose();
    this.renderer.dispose();
    // Release the context now instead of waiting for GC: browsers cap live contexts.
    this.renderer.forceContextLoss();
    this.setStatus("disposed");
  }

  // ---------------------------------------------------------------------------

  private bind() {
    this.canvas.addEventListener("webglcontextlost", this.onLost, false);
    this.canvas.addEventListener("webglcontextrestored", this.onRestored, false);
    document.addEventListener("visibilitychange", this.onVisibility);
    this.pageVisible = document.visibilityState !== "hidden";

    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => {
        this.resize();
        this.renderIfIdle();
      });
      this.resizeObserver.observe(this.canvas);
    }
    if (typeof IntersectionObserver !== "undefined") {
      this.intersectionObserver = new IntersectionObserver(
        (entries) => {
          const e = entries[entries.length - 1];
          this.onScreen = !!e?.isIntersecting;
          this.syncLoop();
        },
        { rootMargin: "64px" },
      );
      this.intersectionObserver.observe(this.canvas);
    }
  }

  private onVisibility = () => {
    this.pageVisible = document.visibilityState !== "hidden";
    this.syncLoop();
  };

  private onLost = (e: Event) => {
    e.preventDefault(); // tells the browser we want the context back
    this.lost = true;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.setStatus("lost");
  };

  private onRestored = () => {
    this.lost = false;
    this.resize();
    this.renderFrame();
    this.syncLoop();
  };

  private resize() {
    const w = Math.max(1, this.canvas.clientWidth);
    const h = Math.max(1, this.canvas.clientHeight);
    this.renderer.setSize(w, h, false);
    const aspect = this.material.uniforms.uAspect!.value as Vector2;
    // Keep noise features round on wide and tall canvases alike.
    if (w >= h) aspect.set(w / h, 1);
    else aspect.set(1, h / w);
  }

  private shouldRun() {
    return this.animate && this.onScreen && this.pageVisible && !this.lost && !this.disposed;
  }

  private syncLoop() {
    if (this.disposed) return;
    if (this.shouldRun()) {
      if (!this.raf) {
        this.lastTs = 0;
        this.raf = requestAnimationFrame(this.tick);
      }
      this.setStatus("running");
    } else {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      if (this.lost) this.setStatus("lost");
      else if (!this.animate) {
        this.renderFrame();
        this.setStatus("static");
      } else this.setStatus("paused");
    }
  }

  private tick = (ts: number) => {
    if (!this.shouldRun()) {
      this.raf = 0;
      return;
    }
    // Clamp delta: after a long stall we continue smoothly instead of jumping.
    const dt = this.lastTs ? Math.min((ts - this.lastTs) / 1000, 1 / 20) : 0;
    this.lastTs = ts;
    this.time += dt;
    this.renderFrame();
    this.raf = requestAnimationFrame(this.tick);
  };

  private renderIfIdle() {
    if (!this.raf && !this.lost && !this.disposed) this.renderFrame();
  }

  private renderFrame() {
    if (this.lost || this.disposed) return;
    this.material.uniforms.uTime!.value = this.time;
    this.renderer.render(this.scene, this.camera);
    if (!this.firstFrameSent) {
      this.firstFrameSent = true;
      this.options.onFirstFrame?.();
    }
  }

  private setStatus(s: GradientStatus) {
    if (s === this.status) return;
    this.status = s;
    this.options.onStatusChange?.(s);
  }
}

export function toColors(colors: GradientColors): Color[] {
  if (colors.length !== 5) throw new Error(`Gradient needs exactly 5 colours, got ${colors.length}.`);
  return colors.map((c) => new Color(...hexToRgb01(c)));
}
