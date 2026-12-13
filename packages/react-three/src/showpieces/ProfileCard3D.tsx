import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type MutableRefObject } from "react";
import { Canvas, invalidate as invalidateAll, useFrame, useThree } from "@react-three/fiber";
import { AdditiveBlending, CanvasTexture, Color, MeshBasicMaterial, SRGBColorSpace, ShaderMaterial, type Group } from "three";
import { MEDIA, cappedDpr, formatCount, gradientPalettes, initialsOf, springs, stepSpring, type GradientPaletteName, type SpringState } from "@aadi-ui/core";
import { cx, useControllableState, useMedia, useReducedMotion, useWebGL } from "@aadi-ui/react";
import { useLatest, useVisible } from "../utils";
import { PixelPerspective, StudioEnvironment, fitLine, isLowPower, roundedRectGeometry, roundedSlabGeometry, wrapText } from "./shared";
import "./showpieces.css";

export interface ProfileCardPerson {
  name: string;
  handle?: string;
  /** Image URL (same-origin or CORS-enabled, or a data URL). */
  avatar?: string;
  color?: string;
  verified?: boolean;
}

export interface ProfileCard3DProps {
  /** Who: name, handle, photo, bio, stats. */
  person: ProfileCardPerson;
  /** Up to three, e.g. Posts / Followers / Following. */
  stats?: Array<{ label: string; value: number }>;
  /** Back side. */
  bio?: string;
  /** Back side rows ("Joined", "Location", "Link"). */
  details?: Array<{ label: string; value: string }>;
  /** Draw the profile code pattern on the back (decorative, derived from the handle). */
  code?: boolean;
  /** Foil palette. Default "aurora". */
  palette?: GradientPaletteName;
  /** Whether the back is showing (controlled). */
  flipped?: boolean;
  /** Initial side when uncontrolled. */
  defaultFlipped?: boolean;
  /** Called with the new flipped state. */
  onFlippedChange?: (flipped: boolean) => void;
  /** Card width (px). Height follows a 5:7 ratio. */
  width?: number;
  /** Extra class on the root element. */
  className?: string;
  /** Inline styles for the root element. */
  style?: CSSProperties;
  /** BCP 47 locale for numbers, dates and plurals (defaults to the browser's). */
  locale?: string;
}

const RATIO = 1.4;
// Same truncating compact count as @aadi-ui/social's ProfileHeader (999,950 → "999K", never an early "1M").
const compact = formatCount;
const full = (n: number, locale?: string) => new Intl.NumberFormat(locale).format(n);
const initials = initialsOf;

/**
 * A profile card you can pick up: it tilts toward the pointer with a glossy,
 * iridescent foil that catches the light, and flips (button, click, swipe or
 * Enter) to show the bio, details and a profile code. Text is real DOM underneath
 * for screen readers and is what you see without WebGL (a CSS 3D flip) or with
 * reduced motion (a cross-fade, no tilt).
 */
export function ProfileCard3D({
  person,
  stats = [],
  bio,
  details = [],
  code = true,
  palette = "aurora",
  flipped: flippedProp,
  defaultFlipped = false,
  onFlippedChange,
  width = 300,
  className,
  style,
  locale,
}: ProfileCard3DProps) {
  const webgl = useWebGL();
  const reduced = useReducedMotion();
  const touch = useMedia(MEDIA.noHover);
  const [flipped, setFlipped] = useControllableState(flippedProp, defaultFlipped, onFlippedChange, "ProfileCard3D");
  const wrap = useRef<HTMLDivElement>(null);
  const visible = useVisible(wrap);
  const [ready, setReady] = useState(false);
  const [lost, setLost] = useState(false);
  // A photo that fails to load falls back to initials.
  const [brokenAvatar, setBrokenAvatar] = useState<string | null>(null);
  const pointer = useRef({ x: 0.5, y: 0.5, on: false });
  const swipe = useRef<{ id: number; x: number; y: number } | null>(null);
  const height = Math.round(width * RATIO);
  const use3d = webgl && !lost && !reduced;
  const id = useId();
  const colors = gradientPalettes[palette];
  const statsShown = stats.slice(0, 3);

  useEffect(() => {
    if (!use3d) setReady(false);
  }, [use3d]);

  const flip = () => setFlipped(!flipped);

  return (
    <div className={cx("lk-pcard", className)} style={{ ...style, width }} data-mode={use3d && ready ? "3d" : "fallback"}>
      <div
        ref={wrap}
        className="lk-pcard__stage"
        style={{ width, height }}
        role="group"
        aria-roledescription="profile card"
        aria-labelledby={`${id}-name`}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse") return;
          const r = e.currentTarget.getBoundingClientRect();
          pointer.current = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, on: true };
          invalidateAll();
        }}
        onPointerLeave={() => {
          pointer.current = { x: 0.5, y: 0.5, on: false };
          invalidateAll();
        }}
        onPointerDown={(e) => {
          if (e.pointerType === "mouse") return;
          swipe.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
        }}
        onPointerUp={(e) => {
          const s = swipe.current;
          swipe.current = null;
          if (e.pointerType === "mouse") {
            if (e.button === 0 && !(e.target as HTMLElement).closest("a, button")) flip();
            return;
          }
          if (!s || s.id !== e.pointerId) return;
          const dx = e.clientX - s.x;
          const dy = e.clientY - s.y;
          // A horizontal swipe flips; a tap flips too. Vertical moves are scrolls.
          if ((Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) || (Math.abs(dx) < 8 && Math.abs(dy) < 8)) flip();
        }}
        onPointerCancel={() => (swipe.current = null)}
      >
        {/* DOM card: the accessible content, and the visible card without WebGL. */}
        <div className="lk-pcard__dom" data-flipped={flipped || undefined} data-reduced={reduced || undefined} style={{ ["--c0" as string]: colors[1], ["--c1" as string]: colors[2], ["--c2" as string]: colors[3] }}>
          <section className="lk-pcard__face lk-pcard__front" aria-hidden={flipped || undefined}>
            <span className="lk-pcard__avatar" style={{ background: person.color ?? colors[2] }}>
              {person.avatar && brokenAvatar !== person.avatar ? <img src={person.avatar} alt="" loading="lazy" decoding="async" onError={() => setBrokenAvatar(person.avatar!)} /> : <span aria-hidden="true">{initials(person.name)}</span>}
            </span>
            <div className="lk-pcard__panel">
              <h3 className="lk-pcard__name" id={`${id}-name`}>
                <span className="lk-pcard__nametext">{person.name}</span>
                {person.verified && (
                  <svg className="lk-pcard__verified" viewBox="0 0 20 20" width="18" height="18" role="img" aria-label="Verified">
                    <path d={ROSETTE} fill="currentColor" />
                    <path d="m6.6 10.2 2.3 2.3 4.6-4.8" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </h3>
              {person.handle && <p className="lk-pcard__handle">{person.handle}</p>}
              {statsShown.length > 0 && (
                <dl className="lk-pcard__stats">
                  {statsShown.map((s) => (
                    <div key={s.label}>
                      <dt>{s.label}</dt>
                      <dd>
                        <span aria-hidden="true">{compact(s.value, locale)}</span>
                        <span className="lk-sr-only">{full(s.value, locale)}</span>
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </section>
          <section className="lk-pcard__face lk-pcard__back" aria-hidden={!flipped || undefined} aria-label={`About ${person.name}`}>
            <div className="lk-pcard__panel lk-pcard__panel--back">
              {bio && <p className="lk-pcard__bio">{bio}</p>}
              {details.length > 0 && (
                <dl className="lk-pcard__details">
                  {details.map((d) => (
                    <div key={d.label}>
                      <dt>{d.label}</dt>
                      <dd>{d.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {code && <ProfileCode seed={person.handle ?? person.name} className="lk-pcard__code" />}
            </div>
          </section>
        </div>
        {use3d && (
          <Canvas
            className="lk-pcard__canvas"
            aria-hidden="true"
            dpr={[1, cappedDpr(isLowPower() ? 1.5 : 2)]}
            gl={{ alpha: true, antialias: true }}
            flat
            frameloop={visible ? "demand" : "never"}
            onCreated={({ gl }) => {
              gl.setClearColor(0x000000, 0);
              gl.domElement.addEventListener("webglcontextlost", (e) => {
                e.preventDefault();
                setLost(true);
              });
            }}
          >
            <PixelPerspective fov={26} />
            <StudioEnvironment intensity={0.7} />
            <ambientLight intensity={0.25} />
            <directionalLight position={[-200, 300, 500]} intensity={0.5} />
            <Card
              person={person}
              stats={statsShown}
              bio={bio}
              details={details}
              code={code}
              palette={palette}
              width={width}
              height={height}
              flipped={flipped}
              pointer={pointer}
              tilt={!touch}
              locale={locale}
              onReady={() => setReady(true)}
            />
          </Canvas>
        )}
      </div>
      <button type="button" className="lk-pcard__flip" onClick={flip}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3.5 12a8.5 8.5 0 0 1 14.6-5.9M20.5 12a8.5 8.5 0 0 1-14.6 5.9M18.5 3v3.6h-3.6M5.5 21v-3.6h3.6" />
        </svg>
        {flipped ? "Show front" : "Flip card"}
      </button>
      <span className="lk-sr-only" aria-live="polite">
        {flipped ? `Showing the back: about ${person.name}` : ""}
      </span>
    </div>
  );
}

const ROSETTE =
  "M10 1.5l2.1 1.6 2.6-.3 1 2.4 2.4 1-.3 2.6 1.6 2.1-1.6 2.1.3 2.6-2.4 1-1 2.4-2.6-.3L10 18.5l-2.1-1.6-2.6.3-1-2.4-2.4-1 .3-2.6L.6 10l1.6-2.1-.3-2.6 2.4-1 1-2.4 2.6.3z";

/* ------------------------------------------------------------------ profile code */

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
/** 3 rings × 24 segments derived from the seed. Decorative: not a scannable code. */
function codeBits(seed: string) {
  let h = hash(seed);
  const bits: boolean[] = [];
  for (let i = 0; i < 72; i++) {
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    bits.push((h & 3) !== 0);
  }
  return bits;
}
function drawCode(ctx: CanvasRenderingContext2D, cx0: number, cy: number, r: number, seed: string, ink: string) {
  const bits = codeBits(seed);
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = ink;
  for (let ring = 0; ring < 3; ring++) {
    const rr = r * (0.48 + ring * 0.2);
    ctx.lineWidth = r * 0.11;
    for (let i = 0; i < 24; i++) {
      if (!bits[ring * 24 + i]) continue;
      const a0 = (i / 24) * Math.PI * 2 + ring * 0.3;
      ctx.beginPath();
      ctx.arc(cx0, cy, rr, a0, a0 + (Math.PI * 2) / 24 - 0.12);
      ctx.stroke();
    }
  }
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.arc(cx0, cy, r * 0.26, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
function ProfileCode({ seed, className }: { seed: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const d = 2;
    c.width = c.height = 88 * d;
    ctx.scale(d, d);
    drawCode(ctx, 44, 44, 40, seed, "#1d1d1f");
  }, [seed]);
  return (
    <figure className={className}>
      <canvas ref={ref} width={176} height={176} aria-hidden="true" />
      <figcaption>Profile code</figcaption>
    </figure>
  );
}

/* ------------------------------------------------------------------ 3D card */

interface CardProps {
  person: ProfileCardPerson;
  stats: Array<{ label: string; value: number }>;
  bio?: string;
  details: Array<{ label: string; value: string }>;
  code: boolean;
  palette: GradientPaletteName;
  width: number;
  height: number;
  flipped: boolean;
  pointer: MutableRefObject<{ x: number; y: number; on: boolean }>;
  tilt: boolean;
  locale?: string;
  onReady: () => void;
}

const FOIL_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FOIL_FRAG = /* glsl */ `
uniform vec2 uTilt; uniform float uStrength; varying vec2 vUv;
vec3 spectrum(float t) { return 0.5 + 0.5 * cos(6.2831 * (t + vec3(0.0, 0.33, 0.67))); }
void main() {
  // A diagonal band of rainbow light that slides with the tilt.
  float d = (vUv.x + vUv.y) * 0.5 + uTilt.x * 0.9 - uTilt.y * 0.7;
  float band = smoothstep(0.32, 0.0, abs(fract(d) - 0.5) - 0.12);
  vec3 c = mix(vec3(1.0), spectrum(d * 1.6 + uTilt.x), 0.35) * band;
  float glint = pow(max(0.0, 1.0 - length(vUv - vec2(0.5 + uTilt.x, 0.5 - uTilt.y)) * 1.6), 3.0) * 0.5;
  gl_FragColor = vec4((c * 0.6 + glint) * uStrength, 1.0);
}`;

function Card({ person, stats, bio, details, code, palette, width: W, height: H, flipped, pointer, tilt, locale, onReady }: CardProps) {
  const group = useRef<Group>(null);
  const invalidate = useThree((s) => s.invalidate);
  const rx = useRef<SpringState>({ value: 0, velocity: 0 });
  const ry = useRef<SpringState>({ value: flipped ? Math.PI : 0, velocity: 0 });
  const flipT = useLatest(flipped);
  const tiltOn = useLatest(tilt);
  const first = useRef(true);
  const radius = W * 0.07;
  const faceGeo = useMemo(() => roundedRectGeometry(W, H, radius, 12), [W, H, radius]);
  const slabGeo = useMemo(() => roundedSlabGeometry(W - 0.6, H - 0.6, radius, 6, 12), [W, H, radius]);
  useEffect(() => () => slabGeo.dispose(), [slabGeo]);
  const [avatarImg, setAvatarImg] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    setAvatarImg(null);
    if (!person.avatar) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => setAvatarImg(img);
    img.src = person.avatar;
  }, [person.avatar]);

  const [fontsReady, setFontsReady] = useState(false);
  useEffect(() => {
    let off = false;
    void (document.fonts?.ready ?? Promise.resolve()).then(() => !off && setFontsReady(true));
    return () => {
      off = true;
    };
  }, []);

  const statsKey = JSON.stringify(stats);
  const detailsKey = JSON.stringify(details);
  const front = useMemo(() => drawFront(person, stats, palette, W, H, avatarImg, locale), [person.name, person.handle, person.color, person.verified, statsKey, palette, W, H, avatarImg, locale, fontsReady]); // eslint-disable-line react-hooks/exhaustive-deps
  const back = useMemo(() => drawBack(person, bio, details, code, palette, W, H), [person.name, person.handle, bio, detailsKey, code, palette, W, H, fontsReady]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => front.dispose(), [front]);
  useEffect(() => () => back.dispose(), [back]);
  useEffect(() => () => faceGeo.dispose(), [faceGeo]);

  // The print is unlit: its colours and text contrast are exactly what was drawn,
  // whatever the lighting or GPU. Gloss comes only from the faint sheen layer above.
  const faceMat = (map: CanvasTexture) => new MeshBasicMaterial({ map, toneMapped: false });
  const frontMat = useMemo(() => faceMat(front), [front]);
  const backMat = useMemo(() => faceMat(back), [back]);
  useEffect(() => () => frontMat.dispose(), [frontMat]);
  useEffect(() => () => backMat.dispose(), [backMat]);
  const foil = useMemo(() => new ShaderMaterial({ vertexShader: FOIL_VERT, fragmentShader: FOIL_FRAG, uniforms: { uTilt: { value: [0, 0] }, uStrength: { value: 0.07 } }, transparent: true, blending: AdditiveBlending, depthWrite: false }), []);
  useEffect(() => () => foil.dispose(), [foil]);
  const edge = useMemo(() => new Color(gradientPalettes[palette][0]).lerp(new Color("#ffffff"), 0.15), [palette]);

  useEffect(() => invalidate(), [flipped, front, back, invalidate]);

  useFrame((_, dt) => {
    if (first.current) {
      first.current = false;
      onReady();
    }
    const p = pointer.current;
    const max = 0.28;
    const tx = tiltOn.current && p.on ? (p.y - 0.5) * max * 2 : 0;
    const tyTilt = tiltOn.current && p.on ? (p.x - 0.5) * max * 2 : 0;
    const ty = (flipT.current ? Math.PI : 0) + (flipT.current ? -tyTilt : tyTilt);
    const a = stepSpring(rx.current, tx, springs.follow, dt);
    const b = stepSpring(ry.current, ty, { stiffness: 140, damping: 16, mass: 1 }, dt);
    const g = group.current;
    if (g) {
      g.rotation.x = rx.current.value;
      g.rotation.y = ry.current.value;
      // Lift a little mid-flip, like picking a card up.
      g.position.z = Math.abs(Math.sin(ry.current.value)) * 40;
    }
    const tl = foil.uniforms.uTilt!.value as number[];
    tl[0] = ry.current.value % Math.PI;
    tl[1] = rx.current.value;
    if (a || b || p.on) invalidate();
  });

  return (
    <group ref={group}>
      <mesh geometry={slabGeo}>
        <meshPhysicalMaterial color={edge} roughness={0.3} metalness={0.5} clearcoat={1} />
      </mesh>
      <mesh geometry={faceGeo} material={frontMat} position={[0, 0, 3.4]} />
      <mesh geometry={faceGeo} material={foil} position={[0, 0, 3.8]} renderOrder={1} />
      <mesh geometry={faceGeo} material={backMat} position={[0, 0, -3.4]} rotation={[0, Math.PI, 0]} />
      <mesh geometry={faceGeo} material={foil} position={[0, 0, -3.8]} rotation={[0, Math.PI, 0]} renderOrder={1} />
    </group>
  );
}

/* ------------------------------------------------------------------ face textures */

const FONT = `-apple-system, system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`;
const S = 3; // texture pixels per CSS pixel

function base(palette: GradientPaletteName, W: number, H: number, flip = false) {
  const c = document.createElement("canvas");
  c.width = Math.round(W * S);
  c.height = Math.round(H * S);
  const ctx = c.getContext("2d")!;
  ctx.scale(S, S);
  const p = gradientPalettes[palette];
  const g = ctx.createLinearGradient(flip ? W : 0, 0, flip ? 0 : W, H);
  g.addColorStop(0, p[1]);
  g.addColorStop(0.55, p[2]);
  g.addColorStop(1, p[3]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const r = ctx.createRadialGradient(W * 0.8, H * 0.15, 0, W * 0.8, H * 0.15, W * 0.9);
  r.addColorStop(0, `${p[4]}cc`);
  r.addColorStop(1, `${p[4]}00`);
  ctx.fillStyle = r;
  ctx.fillRect(0, 0, W, H);
  // fine guilloché lines for the foil to catch
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 1;
  for (let i = -H; i < W; i += 10) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + H * 0.6, H);
    ctx.stroke();
  }
  ctx.direction = (document.documentElement.dir as CanvasDirection) || "inherit";
  return { c, ctx };
}

function panel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.save();
  ctx.fillStyle = "rgba(255,255,255,0.86)";
  ctx.shadowColor = "rgba(0,0,0,0.12)";
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.restore();
}

function toTexture(c: HTMLCanvasElement) {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function drawFront(person: ProfileCardPerson, stats: Array<{ label: string; value: number }>, palette: GradientPaletteName, W: number, H: number, avatar: HTMLImageElement | null, locale?: string) {
  const { c, ctx } = base(palette, W, H);
  const rtl = ctx.direction === "rtl";
  const pad = W * 0.07;
  const av = W * 0.36;
  const ax = W / 2;
  const ay = H * 0.27;
  // avatar
  ctx.save();
  ctx.beginPath();
  ctx.arc(ax, ay, av / 2 + 5, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ax, ay, av / 2, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = person.color ?? gradientPalettes[palette][2];
  ctx.fillRect(ax - av / 2, ay - av / 2, av, av);
  if (avatar) ctx.drawImage(avatar, ax - av / 2, ay - av / 2, av, av);
  else {
    ctx.fillStyle = "#fff";
    ctx.font = `600 ${av * 0.38}px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(initials(person.name), ax, ay + 2);
  }
  ctx.restore();
  // panel
  const py = H * 0.47;
  const ph = H - py - pad;
  panel(ctx, pad, py, W - pad * 2, ph, W * 0.05);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#1d1d1f";
  const badge = person.verified ? 22 : 0;
  const [name, size] = fitLine(ctx, person.name, W - pad * 4 - badge, (s) => `700 ${s}px ${FONT}`, 24, 16);
  const nw = ctx.measureText(name).width;
  const ny = py + ph * 0.2;
  ctx.fillText(name, W / 2 - badge / 2, ny);
  if (person.verified) {
    ctx.save();
    const bx = rtl ? W / 2 - badge / 2 - nw / 2 - 20 : W / 2 - badge / 2 + nw / 2 + 4;
    ctx.translate(bx, ny - size * 0.8);
    ctx.scale(0.9, 0.9);
    ctx.fillStyle = "#0066cc";
    ctx.fill(new Path2D(ROSETTE));
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 1.8;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke(new Path2D("m6.6 10.2 2.3 2.3 4.6-4.8"));
    ctx.restore();
  }
  if (person.handle) {
    ctx.fillStyle = "#48484d";
    const [h] = fitLine(ctx, person.handle, W - pad * 4, (s) => `500 ${s}px ${FONT}`, 15, 12);
    ctx.fillText(h, W / 2, ny + 24);
  }
  // stats
  if (stats.length) {
    const sy = py + ph * 0.72;
    const colW = (W - pad * 2) / stats.length;
    stats.forEach((s, i) => {
      const x = pad + colW * (rtl ? stats.length - 1 - i : i) + colW / 2;
      ctx.fillStyle = "#1d1d1f";
      ctx.font = `700 20px ${FONT}`;
      ctx.fillText(compact(s.value, locale), x, sy);
      ctx.fillStyle = "#48484d";
      const [l] = fitLine(ctx, s.label, colW - 8, (z) => `500 ${z}px ${FONT}`, 12, 9);
      ctx.fillText(l, x, sy + 18);
    });
    ctx.strokeStyle = "rgba(0,0,0,0.08)";
    ctx.beginPath();
    ctx.moveTo(pad * 2, py + ph * 0.5);
    ctx.lineTo(W - pad * 2, py + ph * 0.5);
    ctx.stroke();
  }
  return toTexture(c);
}

function drawBack(person: ProfileCardPerson, bio: string | undefined, details: Array<{ label: string; value: string }>, code: boolean, palette: GradientPaletteName, W: number, H: number) {
  const { c, ctx } = base(palette, W, H, true);
  const rtl = ctx.direction === "rtl";
  const pad = W * 0.07;
  panel(ctx, pad, pad, W - pad * 2, H - pad * 2, W * 0.05);
  const inner = W - pad * 4;
  const sx = rtl ? W - pad * 2 : pad * 2;
  ctx.textAlign = rtl ? "right" : "left";
  let y = pad * 2 + 6;
  ctx.fillStyle = "#48484d";
  ctx.font = `600 11px ${FONT}`;
  ctx.fillText("ABOUT", sx, y);
  y += 22;
  if (bio) {
    ctx.fillStyle = "#1d1d1f";
    ctx.font = `400 15px ${FONT}`;
    const lines = wrapText(ctx, bio, inner, code ? 5 : 8);
    lines.forEach((l) => {
      ctx.fillText(l, sx, y);
      y += 21;
    });
    y += 8;
  }
  details.slice(0, code ? 3 : 6).forEach((d) => {
    ctx.fillStyle = "#48484d";
    ctx.font = `500 12px ${FONT}`;
    ctx.fillText(d.label, sx, y);
    ctx.fillStyle = "#1d1d1f";
    const [v] = fitLine(ctx, d.value, inner * 0.62, (s) => `600 ${s}px ${FONT}`, 13, 10);
    ctx.textAlign = rtl ? "left" : "right";
    ctx.fillText(v, rtl ? pad * 2 : W - pad * 2, y);
    ctx.textAlign = rtl ? "right" : "left";
    y += 24;
  });
  if (code) {
    const r = Math.min(W * 0.16, (H - pad * 2 - y) / 2.6);
    if (r > 18) {
      const cy = H - pad * 2 - r - 14;
      drawCode(ctx, W / 2, cy, r, person.handle ?? person.name, "#1d1d1f");
      ctx.textAlign = "center";
      ctx.fillStyle = "#48484d";
      ctx.font = `500 11px ${FONT}`;
      ctx.fillText("Profile code", W / 2, cy + r + 18);
    }
  }
  return toTexture(c);
}
