import { useEffect, useState } from "react";
import { useThree } from "@react-three/fiber";
import { ExtrudeGeometry, PMREMGenerator, PerspectiveCamera, SRGBColorSpace, Shape, ShapeGeometry, TextureLoader, type Texture } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { MEDIA, subscribeMedia, matchMediaSafe } from "@aadi-ui/core";

/**
 * A soft studio environment for reflections, generated on the GPU (no HDR file to
 * download, so it works offline and in a single-file build).
 */
export function StudioEnvironment({ intensity = 1 }: { intensity?: number }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const pm = new PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const rt = pm.fromScene(room, 0.04);
    scene.environment = rt.texture;
    scene.environmentIntensity = intensity;
    invalidate();
    return () => {
      if (scene.environment === rt.texture) scene.environment = null;
      rt.dispose();
      pm.dispose();
      room.traverse((o) => {
        const m = o as unknown as { geometry?: { dispose(): void }; material?: { dispose(): void } };
        m.geometry?.dispose();
        m.material?.dispose();
      });
    };
  }, [gl, scene, intensity, invalidate]);
  return null;
}

/**
 * Perspective camera placed so that 1 world unit = 1 CSS pixel on the z=0 plane.
 * Lets 3D objects line up exactly with DOM elements over the canvas.
 */
export function PixelPerspective({ fov = 30 }: { fov?: number }) {
  const set = useThree((s) => s.set);
  const size = useThree((s) => s.size);
  const [cam] = useState(() => new PerspectiveCamera(fov, 1, 1, 10000));
  useEffect(() => {
    cam.fov = fov;
    cam.aspect = size.width / Math.max(1, size.height);
    cam.position.set(0, 0, size.height / 2 / Math.tan((fov * Math.PI) / 360));
    // A tight near/far range keeps depth precise at pixel scale (no z-fighting between layered faces).
    cam.near = cam.position.z * 0.25;
    cam.far = cam.position.z * 3;
    cam.updateProjectionMatrix();
    set({ camera: cam });
  }, [cam, fov, size.width, size.height, set]);
  return null;
}

export function roundedRectShape(w: number, h: number, r: number) {
  const s = new Shape();
  const x = -w / 2;
  const y = -h / 2;
  const rr = Math.min(r, w / 2, h / 2);
  s.moveTo(x + rr, y);
  s.lineTo(x + w - rr, y);
  s.quadraticCurveTo(x + w, y, x + w, y + rr);
  s.lineTo(x + w, y + h - rr);
  s.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  s.lineTo(x + rr, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - rr);
  s.lineTo(x, y + rr);
  s.quadraticCurveTo(x, y, x + rr, y);
  return s;
}

/** Rounded rectangle geometry centred on the origin, with 0–1 UVs (for card faces). */
export function roundedRectGeometry(w: number, h: number, r: number, segments = 10) {
  const x = -w / 2;
  const y = -h / 2;
  const g = new ShapeGeometry(roundedRectShape(w, h, r), segments);
  const uv = g.attributes.uv!;
  const pos = g.attributes.position!;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) - x) / w, (pos.getY(i) - y) / h);
  uv.needsUpdate = true;
  return g;
}

/**
 * A capsule of glass: flat faces with a soft bevelled rim (how Apple's glass catches
 * light at the edge), centred on the origin. `w`/`h` are the outer size, bevel included.
 */
export function glassCapsuleGeometry(w: number, h: number, depth: number, bevel: number, segments = 24) {
  const b = Math.min(bevel, h / 2 - 1, depth / 2);
  const g = new ExtrudeGeometry(roundedRectShape(w - b * 2, h - b * 2, (h - b * 2) / 2), {
    depth: Math.max(0.01, depth - b * 2),
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 8,
    curveSegments: segments,
  });
  g.translate(0, 0, -(depth - b * 2) / 2);
  return g;
}

/** A rounded-rectangle slab of the given depth, centred on the origin (card edges). */
export function roundedSlabGeometry(w: number, h: number, r: number, depth: number, segments = 10) {
  const g = new ExtrudeGeometry(roundedRectShape(w, h, r), { depth, bevelEnabled: false, curveSegments: segments });
  g.translate(0, 0, -depth / 2);
  return g;
}

/** True with the OS "Reduce transparency" setting or data-lk-transparency="reduce" on <html>. */
export function useReducedTransparency(): boolean {
  const [v, setV] = useState(false);
  useEffect(() => {
    const read = () => setV(matchMediaSafe(MEDIA.reducedTransparency) || document.documentElement.getAttribute("data-lk-transparency") === "reduce");
    read();
    const off = subscribeMedia(MEDIA.reducedTransparency, read);
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-lk-transparency"] });
    return () => {
      off();
      mo.disconnect();
    };
  }, []);
  return v;
}

/** Coarse device class for particle and sample budgets. */
export function isLowPower(): boolean {
  if (typeof navigator === "undefined") return false;
  const n = navigator as Navigator & { deviceMemory?: number };
  return matchMediaSafe(MEDIA.noHover) || (n.hardwareConcurrency ?? 8) <= 4 || (n.deviceMemory ?? 8) <= 4;
}

/** Wraps text into lines that fit `maxWidth` on a 2D canvas, with an ellipsis on the last line. */
export function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (let i = 0; i < words.length; i++) {
    const w = words[i]!;
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width <= maxWidth) {
      line = test;
      continue;
    }
    if (line) lines.push(line);
    line = w;
    // Single very long word: hard-break it.
    while (ctx.measureText(line).width > maxWidth && line.length > 1) {
      let k = line.length;
      while (k > 1 && ctx.measureText(line.slice(0, k)).width > maxWidth) k--;
      lines.push(line.slice(0, k));
      line = line.slice(k);
    }
    if (lines.length >= maxLines) break;
  }
  if (line && lines.length < maxLines) lines.push(line);
  if (lines.length > maxLines) lines.length = maxLines;
  const consumed = lines.join(" ").length;
  if (consumed < text.trim().length - 1 && lines.length) {
    let last = lines[lines.length - 1]!;
    while (last && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
    lines[lines.length - 1] = `${last.trimEnd()}…`;
  }
  return lines;
}

/** Shrink-to-fit then ellipsis, for one line. Returns [text, fontSize]. */
export function fitLine(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, font: (size: number) => string, size: number, minSize: number): [string, number] {
  let s = size;
  ctx.font = font(s);
  while (s > minSize && ctx.measureText(text).width > maxWidth) {
    s -= 1;
    ctx.font = font(s);
  }
  if (ctx.measureText(text).width <= maxWidth) return [text, s];
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > maxWidth) t = t.slice(0, -1);
  return [`${t.trimEnd()}…`, s];
}

/** Load image URLs as sRGB textures; null until all load (or if any fail). Disposed on change. */
export function useTextures(urls: string[]): Texture[] | null {
  const [tex, setTex] = useState<Texture[] | null>(null);
  const key = urls.join("|");
  useEffect(() => {
    let live = true;
    const loader = new TextureLoader();
    Promise.all(
      urls.map(
        (u) =>
          new Promise<Texture>((res, rej) =>
            loader.load(
              u,
              (t) => {
                t.colorSpace = SRGBColorSpace;
                t.anisotropy = 8;
                res(t);
              },
              undefined,
              rej,
            ),
          ),
      ),
    )
      .then((t) => live && setTex(t))
      .catch(() => live && setTex(null));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => () => tex?.forEach((t) => t.dispose()), [tex]);
  return tex;
}
