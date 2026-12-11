/**
 * WebGL scenes for the media showpieces (batch 7c). Loaded lazily by Media3D.tsx only when WebGL
 * is available, so apps without it never download three.js for these. Every scene renders on
 * demand (only while something moves), stops off screen, caps the pixel ratio and disposes its
 * geometry, materials and textures on unmount.
 */
import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { BoxGeometry, CanvasTexture, TextureLoader, type Texture, CircleGeometry, CylinderGeometry, DoubleSide, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, type Group, type Mesh } from "three";
import { cappedDpr, stepSpring, type SpringState } from "@aadi-ui/core";
import { PixelPerspective, StudioEnvironment, isLowPower } from "./shared";
import { MEDIA3D_FOV, coverPose } from "./media3d-layout";
import type { CoverFlowBus, CoverFlowItem, RecordBus, ShelfBus, ShelfGame } from "./Media3D";

type Lost = () => void;
const created = (onLost: Lost) => ({ gl }: { gl: { domElement: HTMLCanvasElement } }) => {
  gl.domElement.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    onLost();
  });
};
const dpr = (): [number, number] => [1, cappedDpr(isLowPower() ? 1.5 : 2)];

function useBusInvalidate(bus: MutableRefObject<{ invalidate: (() => void) | null }>) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    bus.current.invalidate = invalidate;
    invalidate();
    return () => {
      bus.current.invalidate = null;
    };
  }, [bus, invalidate]);
  return invalidate;
}

/**
 * Loads textures and keeps going when some fail (missing or broken art): failed slots are null,
 * so the scene can draw a plain face instead of giving up. Disposes them on change and unmount.
 */
function useLooseTextures(urls: string[]): (Texture | null)[] | null {
  const [tex, setTex] = useState<(Texture | null)[] | null>(null);
  const key = urls.join("|");
  useEffect(() => {
    let live = true;
    const loader = new TextureLoader();
    Promise.all(
      urls.map(
        (u) =>
          new Promise<Texture | null>((res) => {
            if (!u) return res(null);
            loader.load(
              u,
              (t) => {
                t.colorSpace = SRGBColorSpace;
                t.anisotropy = 8;
                res(t);
              },
              undefined,
              () => res(null),
            );
          }),
      ),
    ).then((t) => (live ? setTex(t) : t.forEach((x) => x?.dispose())));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => () => tex?.forEach((t) => t?.dispose()), [tex]);
  return tex;
}

/** A vertical alpha ramp for reflections (opaque at the top). */
/** Stand-in cover for a game without art: its name on its accent colour, so the box never looks blank. */
function titleTexture(title: string, accent = "#3a3a3c") {
  const w = 256, h = 360;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (g) {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, accent);
    grad.addColorStop(1, "#1c1c1e");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#ffffff";
    g.font = "700 26px system-ui, -apple-system, sans-serif";
    g.textBaseline = "bottom";
    const words = title.split(/\s+/);
    const lines: string[] = [];
    let line = "";
    for (const wd of words) {
      const next = line ? `${line} ${wd}` : wd;
      if (g.measureText(next).width > w - 36 && line) {
        lines.push(line);
        line = wd;
      } else line = next;
    }
    if (line) lines.push(line);
    lines.slice(-4).forEach((l, i, arr) => g.fillText(l, 18, h - 18 - (arr.length - 1 - i) * 32));
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

function fadeTexture() {
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 128;
  const g = c.getContext("2d")!;
  const gr = g.createLinearGradient(0, 0, 0, 128);
  // Flipped plane: the canvas bottom ends up next to the cover, so that end is opaque.
  gr.addColorStop(0, "#000");
  gr.addColorStop(0.5, "#1a1a1a");
  gr.addColorStop(1, "#fff");
  g.fillStyle = gr;
  g.fillRect(0, 0, 4, 128);
  return new CanvasTexture(c);
}

/* ================================================================== cover flow */

export function CoverFlowScene({ items, bus, size, reflection, visible, reduced, rtl, onReady, onLost }: { items: CoverFlowItem[]; bus: MutableRefObject<CoverFlowBus>; size: number; reflection: boolean; visible: boolean; reduced: boolean; rtl: MutableRefObject<boolean>; onReady: () => void; onLost: Lost }) {
  return (
    <Canvas className="lk-cflow__canvas" aria-hidden="true" dpr={dpr()} gl={{ antialias: true, alpha: true }} frameloop={visible ? "demand" : "never"} onCreated={created(onLost)}>
      <PixelPerspective fov={MEDIA3D_FOV} />
      <Covers items={items} bus={bus} S={size} reflection={reflection} reduced={reduced} rtl={rtl} onReady={onReady} />
    </Canvas>
  );
}

function Covers({ items, bus, S, reflection, rtl, onReady }: { items: CoverFlowItem[]; bus: MutableRefObject<CoverFlowBus>; S: number; reflection: boolean; reduced: boolean; rtl: MutableRefObject<boolean>; onReady: () => void }) {
  const invalidate = useBusInvalidate(bus);
  const tex = useLooseTextures(items.map((i) => i.art));
  const box = useMemo(() => new BoxGeometry(S, S, 3), [S]);
  const plane = useMemo(() => new PlaneGeometry(S, S), [S]);
  const fade = useMemo(() => fadeTexture(), []);
  const edge = useMemo(() => new MeshBasicMaterial({ color: "#1c1c1e" }), []);
  const mats = useMemo(
    () =>
      tex?.map((t) => ({
        front: new MeshBasicMaterial({ map: t, color: t ? "#ffffff" : "#3a3a3c", toneMapped: false }),
        refl: new MeshBasicMaterial({ map: t, color: t ? "#ffffff" : "#3a3a3c", alphaMap: fade, transparent: true, opacity: 0.32, side: DoubleSide, depthWrite: false, toneMapped: false }),
      })) ?? null,
    [tex, fade],
  );
  useEffect(() => () => (box.dispose(), plane.dispose()), [box, plane]);
  useEffect(() => () => (fade.dispose(), edge.dispose()), [fade, edge]);
  useEffect(() => () => mats?.forEach((m) => (m.front.dispose(), m.refl.dispose())), [mats]);
  useEffect(() => {
    if (mats) invalidate();
  }, [mats, invalidate]);
  const groups = useRef<(Group | null)[]>([]);
  const ready = useRef(false);
  useFrame(() => {
    const dir = rtl.current ? -1 : 1;
    groups.current.forEach((g, i) => {
      if (!g) return;
      const o = i - bus.current.x;
      g.visible = Math.abs(o) < 6.5;
      if (!g.visible) return;
      const p = coverPose(o, S);
      g.position.set(p.x * dir, S * 0.1, p.z);
      g.rotation.y = (p.ry * dir * Math.PI) / 180;
      g.renderOrder = -Math.round(Math.abs(o) * 10);
    });
    if (mats && !ready.current) {
      ready.current = true;
      onReady();
    }
  });
  if (!mats) return null;
  return (
    <>
      {items.map((it, i) => (
        <group key={it.id} ref={(g) => void (groups.current[i] = g)}>
          <mesh geometry={box} material={[edge, edge, edge, edge, mats[i]!.front, edge]} />
          {reflection && <mesh geometry={plane} material={mats[i]!.refl} position={[0, -S - 4, 0]} scale={[1, -1, 1]} />}
        </group>
      ))}
    </>
  );
}

/* ================================================================== record */

function grooveTexture() {
  const N = 512;
  const c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d")!;
  g.fillStyle = "#0b0b0c";
  g.fillRect(0, 0, N, N);
  for (let r = N * 0.18; r < N * 0.49; r += 1.6) {
    g.strokeStyle = `rgba(255,255,255,${0.03 + ((r * 7) % 5) * 0.008})`;
    g.lineWidth = 0.7;
    g.beginPath();
    g.arc(N / 2, N / 2, r, 0, Math.PI * 2);
    g.stroke();
  }
  // Two soft light wedges so the spin reads.
  const sheen = g.createConicGradient?.(0, N / 2, N / 2);
  if (sheen) {
    sheen.addColorStop(0, "rgba(255,255,255,0)");
    sheen.addColorStop(0.08, "rgba(255,255,255,0.10)");
    sheen.addColorStop(0.16, "rgba(255,255,255,0)");
    sheen.addColorStop(0.5, "rgba(255,255,255,0)");
    sheen.addColorStop(0.58, "rgba(255,255,255,0.08)");
    sheen.addColorStop(0.66, "rgba(255,255,255,0)");
    g.fillStyle = sheen;
    g.beginPath();
    g.arc(N / 2, N / 2, N * 0.49, 0, Math.PI * 2);
    g.fill();
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

export function RecordScene({ art, bus, playing, reduced, visible, onReady, onLost }: { art: string; bus: MutableRefObject<RecordBus>; playing: boolean; reduced: boolean; visible: boolean; onReady: () => void; onLost: Lost }) {
  return (
    <Canvas className="lk-vinyl__canvas" aria-hidden="true" dpr={dpr()} gl={{ antialias: true, alpha: true }} frameloop={visible ? "demand" : "never"} onCreated={created(onLost)}>
      <PixelPerspective fov={MEDIA3D_FOV} />
      <StudioEnvironment intensity={0.35} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[-200, 300, 500]} intensity={0.8} />
      <Record art={art} bus={bus} playing={playing} reduced={reduced} onReady={onReady} />
    </Canvas>
  );
}

function Record({ art, bus, playing, reduced, onReady }: { art: string; bus: MutableRefObject<RecordBus>; playing: boolean; reduced: boolean; onReady: () => void }) {
  const invalidate = useBusInvalidate(bus);
  const size = useThree((s) => Math.min(s.size.width, s.size.height));
  const R = size * 0.4;
  const tex = useLooseTextures([art]);
  const grooves = useMemo(() => grooveTexture(), []);
  const disc = useMemo(() => new CylinderGeometry(R, R, 3, 128), [R]);
  const label = useMemo(() => new CircleGeometry(R * 0.34, 64), [R]);
  const pin = useMemo(() => new CylinderGeometry(R * 0.025, R * 0.025, 10, 16), [R]);
  const armGeo = useMemo(() => new CylinderGeometry(size * 0.012, size * 0.012, size * 0.5, 16), [size]);
  const head = useMemo(() => new BoxGeometry(size * 0.05, size * 0.09, size * 0.025), [size]);
  const base = useMemo(() => new CylinderGeometry(size * 0.05, size * 0.06, size * 0.03, 32), [size]);
  const discMat = useMemo(() => new MeshPhysicalMaterial({ map: grooves, color: "#ffffff", roughness: 0.62, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.4, envMapIntensity: 0.12 }), [grooves]);
  const metal = useMemo(() => new MeshStandardMaterial({ color: "#d8d8dc", metalness: 0.9, roughness: 0.25 }), []);
  const labelMat = useMemo(() => (tex ? new MeshBasicMaterial({ map: tex[0] ?? null, color: tex[0] ? "#ffffff" : "#c2457e", toneMapped: false }) : null), [tex]);
  useEffect(() => () => (disc.dispose(), label.dispose(), pin.dispose(), armGeo.dispose(), head.dispose(), base.dispose()), [disc, label, pin, armGeo, head, base]);
  useEffect(() => () => (grooves.dispose(), discMat.dispose(), metal.dispose()), [grooves, discMat, metal]);
  useEffect(() => () => labelMat?.dispose(), [labelMat]);
  useEffect(() => {
    invalidate();
  }, [playing, labelMat, invalidate]);
  const spin = useRef<Group>(null);
  const arm = useRef<Group>(null);
  const st = useRef({ angle: 0, speed: 0 });
  const armS = useRef<SpringState>({ value: playing ? 1 : 0, velocity: 0 });
  const ready = useRef(false);
  useFrame((_, dt) => {
    const s = st.current;
    const target = playing && !reduced ? (Math.PI * 2 * 33.333) / 60 : 0;
    s.speed += (target - s.speed) * Math.min(1, dt * 2.2);
    if (Math.abs(target - s.speed) < 0.002) s.speed = target;
    s.angle += s.speed * Math.min(dt, 1 / 20);
    if (spin.current) spin.current.rotation.y = -(s.angle + bus.current.angle);
    let moving = s.speed > 0.001;
    if (reduced) armS.current.value = playing ? 1 : 0;
    else moving = stepSpring(armS.current, playing ? 1 : 0, { stiffness: 90, damping: 16, mass: 1 }, dt) || moving;
    if (arm.current) arm.current.rotation.z = 0.15 - armS.current.value * 0.43;
    if (moving) invalidate();
    if (labelMat && !ready.current) {
      ready.current = true;
      onReady();
    }
  });
  return (
    <group rotation={[-0.42, 0, 0]} position={[-size * 0.04, -size * 0.02, 0]}>
      <group rotation={[Math.PI / 2, 0, 0]}>
        <group ref={spin}>
          <mesh geometry={disc} material={discMat} />
          {labelMat && <mesh geometry={label} material={labelMat} rotation={[-Math.PI / 2, 0, 0]} position={[0, 1.6, 0]} />}
          <mesh geometry={pin} material={metal} position={[0, 5, 0]} />
        </group>
      </group>
      <group ref={arm} position={[size * 0.36, size * 0.36, 12]}>
        <mesh geometry={base} material={metal} rotation={[Math.PI / 2, 0, 0]} />
        <mesh geometry={armGeo} material={metal} position={[0, -size * 0.25, 4]} />
        <mesh geometry={head} material={metal} position={[0, -size * 0.5, 4]} />
      </group>
    </group>
  );
}

/* ================================================================== shelf */

export function ShelfScene({ games, bus, version, reduced, visible, onReady, onLost }: { games: ShelfGame[]; bus: MutableRefObject<ShelfBus>; version: number; reduced: boolean; visible: boolean; onReady: () => void; onLost: Lost }) {
  return (
    <Canvas className="lk-gshelf__canvas" aria-hidden="true" dpr={dpr()} gl={{ antialias: true, alpha: true }} frameloop={visible ? "demand" : "never"} onCreated={created(onLost)}>
      <PixelPerspective fov={MEDIA3D_FOV} />
      <StudioEnvironment intensity={0.8} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[-300, 400, 600]} intensity={1.3} />
      <Boxes games={games} bus={bus} version={version} reduced={reduced} onReady={onReady} />
    </Canvas>
  );
}

function Boxes({ games, bus, version, reduced, onReady }: { games: ShelfGame[]; bus: MutableRefObject<ShelfBus>; version: number; reduced: boolean; onReady: () => void }) {
  const invalidate = useBusInvalidate(bus);
  const tex = useLooseTextures(games.map((g) => g.cover));
  const b0 = bus.current.boxes[0];
  const W = b0?.w ?? 120;
  const H = b0?.h ?? 168;
  const D = W * 0.16;
  const geo = useMemo(() => new BoxGeometry(W, H, D), [W, H, D]);
  const plankGeo = useMemo(() => {
    const xs = bus.current.boxes.map((b) => b.x);
    const span = (xs.length ? Math.max(...xs) - Math.min(...xs) : 0) + W + 60;
    return new BoxGeometry(span, 12, W * 0.7);
  }, [bus, W, games.length, version]); // eslint-disable-line react-hooks/exhaustive-deps
  const wood = useMemo(() => new MeshStandardMaterial({ color: "#8a6a4f", roughness: 0.6, metalness: 0.05 }), []);
  const page = useMemo(() => new MeshStandardMaterial({ color: "#f2f2f2", roughness: 0.8 }), []);
  const mats = useMemo(
    () =>
      tex?.map((t, i) => {
        const spine = new MeshPhysicalMaterial({ color: games[i]?.accent ?? "#3a3a3c", roughness: 0.4, clearcoat: 0.6 });
        // Missing or broken art gets a titled stand-in rather than a blank box.
        const map = t ?? titleTexture(games[i]?.title ?? "", games[i]?.accent);
        const front = new MeshPhysicalMaterial({ map, color: "#ffffff", roughness: 0.35, clearcoat: 0.7, clearcoatRoughness: 0.2 });
        return { spine, front, own: t ? null : map };
      }) ?? null,
    [tex, games],
  );
  useEffect(() => () => (geo.dispose(), plankGeo.dispose()), [geo, plankGeo]);
  useEffect(() => () => (wood.dispose(), page.dispose()), [wood, page]);
  useEffect(() => () => mats?.forEach((m) => (m.spine.dispose(), m.front.dispose(), m.own?.dispose())), [mats]);
  useEffect(() => {
    if (mats) invalidate();
  }, [mats, invalidate, version]);
  const refs = useRef<(Mesh | null)[]>([]);
  const springs = useRef<SpringState[]>([]);
  const ready = useRef(false);
  useFrame((_, dt) => {
    let moving = false;
    bus.current.boxes.forEach((b, i) => {
      const m = refs.current[i];
      if (!m) return;
      const s = (springs.current[i] ??= { value: 0, velocity: 0 });
      const on = bus.current.hover === i || bus.current.focus === i ? 1 : 0;
      if (reduced) s.value = on;
      else moving = stepSpring(s, on, { stiffness: 260, damping: 22, mass: 1 }, dt) || moving;
      m.position.set(b.x, b.y + s.value * 8, D / 2 + s.value * W * 0.32);
      m.rotation.set(-s.value * 0.06, reduced ? 0 : -s.value * 0.32, 0);
    });
    if (moving) invalidate();
    if (mats && !ready.current) {
      ready.current = true;
      onReady();
    }
  });
  const minY = bus.current.boxes.length ? Math.min(...bus.current.boxes.map((b) => b.y)) : 0;
  const midX = bus.current.boxes.length ? (Math.max(...bus.current.boxes.map((b) => b.x)) + Math.min(...bus.current.boxes.map((b) => b.x))) / 2 : 0;
  if (!mats) return null;
  return (
    <>
      <mesh geometry={plankGeo} material={wood} position={[midX, minY - H / 2 - 6, D / 2]} />
      {games.map((g, i) => (
        <mesh key={g.id} ref={(m) => void (refs.current[i] = m)} geometry={geo} material={[mats[i]!.spine, mats[i]!.spine, page, page, mats[i]!.front, mats[i]!.spine]} />
      ))}
    </>
  );
}
