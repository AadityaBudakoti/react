/** Gallery demos for @aadi-ui/shaders (batch 8c). */
import { useEffect, useState, type ReactNode } from "react";
import { SegmentedControl, Slider, Switch } from "@aadi-ui/react";
import { CausticsBackground, DitherImage, FogLayer, HoloFoil, ImageTransition, LiquidGlassLens, MeshGradient, Metaballs, RippleImage, ShaderCanvas, SilkBackground, ThermalBackground, type ImageEffect } from "@aadi-ui/shaders";
import { photoAltOf, photoOr } from "@photos";
import type { DemoProps } from "../types";
import "./batch8.css";

/** Generated hills, for the single-file preview and as a stand-in if a photo fails. */
const hills = (sky: string, far: string, near: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="960" height="640" viewBox="0 0 960 640"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="#fff3df"/></linearGradient></defs><rect width="960" height="640" fill="url(#s)"/><circle cx="690" cy="190" r="62" fill="#fff" opacity=".85"/><path d="M0 390 190 230l130 120 170-190 210 220 120-90 140 130v240H0z" fill="${far}"/><path d="M0 500c160-90 300-60 470-10s330 20 490-50v200H0z" fill="${near}"/></svg>`)}`;
const P = {
  lake: { src: photoOr("grid-misty", hills("#7fb2d9", "#5b7f9e", "#23445c")), alt: photoAltOf("grid-misty") ?? "Hills under a pale sun" },
  peak: { src: photoOr("grid-golden-peak", hills("#f5a36b", "#a8566a", "#4b2a4a")), alt: photoAltOf("grid-golden-peak") ?? "Hills at sunset" },
  tea: { src: photoOr("grid-tea-garden", hills("#a6d8c2", "#4f9a78", "#1f5a43")), alt: photoAltOf("grid-tea-garden") ?? "Green hills" },
  river: { src: photoOr("grid-river", hills("#8fc6e8", "#4d86ad", "#1d4a66")), alt: photoAltOf("grid-river") ?? "Blue hills" },
};
const Hero = ({ title, children }: { title: string; children: string }) => <div className="b8-hero"><h3>{title}</h3><p>{children}</p></div>;
const Tools = ({ children, thumb }: { children: ReactNode; thumb?: boolean }) => (thumb ? null : <div className="b8-tools">{children}</div>);

export function MeshGradientDemo({ thumb }: DemoProps) {
  const [p, setP] = useState<"aurora" | "dusk" | "sea" | "ember">("aurora");
  return <div className="b8-shader"><MeshGradient palette={p} scrim><Hero title="Plan the week in one place">Five pools of colour that drift and fold into each other.</Hero></MeshGradient><Tools thumb={thumb}><SegmentedControl aria-label="Palette" value={p} onValueChange={setP} options={[{ value: "aurora", label: "Aurora" }, { value: "dusk", label: "Dusk" }, { value: "sea", label: "Sea" }, { value: "ember", label: "Ember" }]} /></Tools></div>;
}
export function SilkDemo({ thumb }: DemoProps) {
  const [folds, setFolds] = useState(8);
  return <div className="b8-shader"><SilkBackground folds={folds} palette="dusk" scrim><Hero title="Handwoven in Kumaon">Slow folds of lit fabric with a fine thread.</Hero></SilkBackground><Tools thumb={thumb}><div style={{ width: 220 }}><Slider aria-label="Folds" min={3} max={18} value={folds} onValueChange={setFolds} /></div></Tools></div>;
}
export function CausticsDemo() {
  return <div className="b8-shader"><CausticsBackground scrim><Hero title="Pool opens at six">Sunlight through moving water.</Hero></CausticsBackground></div>;
}
export function MetaballsDemo() {
  return <div className="b8-shader b8-shader--plain"><Metaballs palette="aurora" /></div>;
}
export function ThermalDemo({ thumb }: DemoProps) {
  const [heat, setHeat] = useState(0.5);
  return <div className="b8-shader"><ThermalBackground heat={heat} /><Tools thumb={thumb}><div style={{ width: 220 }}><Slider aria-label="Heat" min={0} max={1} step={0.05} value={heat} onValueChange={setHeat} formatValue={(v) => `${Math.round(v * 100)}%`} /></div></Tools></div>;
}
export function FogDemo({ thumb }: DemoProps) {
  const [d, setD] = useState(0.55);
  return <div className="b8-shader"><img src={P.peak.src} alt={P.peak.alt} className="b8-fill" /><FogLayer density={d} className="b8-fill" /><Tools thumb={thumb}><div style={{ width: 220 }}><Slider aria-label="Density" min={0} max={1} step={0.05} value={d} onValueChange={setD} formatValue={(v) => `${Math.round(v * 100)}%`} /></div></Tools></div>;
}
export function LensDemo({ thumb }: DemoProps) {
  const [frost, setFrost] = useState(false);
  return (
    <div className="b8-col" style={{ width: "100%" }}>
      <LiquidGlassLens src={P.tea.src} alt={P.tea.alt} ratio={16 / 9} width={thumb ? 260 : 220} height={thumb ? 150 : 130} radius={44} frost={frost ? 7 : 0} style={{ maxWidth: 680 }} />
      {!thumb && <Switch checked={frost} onCheckedChange={setFrost}>Frosted</Switch>}
    </div>
  );
}
export function RippleDemo() {
  return <RippleImage src={P.river.src} alt={P.river.alt} ratio={16 / 9} style={{ maxWidth: 680, marginInline: "auto" }} />;
}
export function TransitionDemo({ thumb }: DemoProps) {
  const imgs = [P.lake, P.peak, P.tea];
  const [i, setI] = useState(0);
  const [fx, setFx] = useState<ImageEffect>("dissolve");
  useEffect(() => { if (!thumb) return; const t = setInterval(() => setI((n) => (n + 1) % 3), 3600); return () => clearInterval(t); }, [thumb]);
  return (
    <div className="b8-col" style={{ width: "100%" }}>
      <ImageTransition images={imgs} index={i} effect={fx} style={{ maxWidth: 680 }} />
      {!thumb && <div className="b8-row"><SegmentedControl aria-label="Effect" value={fx} onValueChange={setFx} options={(["dissolve", "ripple", "melt", "pixels"] as const).map((v) => ({ value: v, label: v[0]!.toUpperCase() + v.slice(1) }))} /><SegmentedControl aria-label="Photo" value={String(i)} onValueChange={(v) => setI(+v)} options={["0", "1", "2"].map((v) => ({ value: v, label: `Photo ${+v + 1}` }))} /></div>}
    </div>
  );
}
export function DitherDemo({ thumb }: DemoProps) {
  const [cell, setCell] = useState(3);
  return (
    <div className="b8-col" style={{ width: "100%" }}>
      <div className="b8-duo"><DitherImage src={P.peak.src} alt={P.peak.alt} cell={cell} ink="#1b1464" paper="#ffe9d2" /><DitherImage src={P.lake.src} alt={P.lake.alt} mode="halftone" cell={cell * 1.4} /></div>
      {!thumb && <div style={{ width: 220 }}><Slider aria-label="Dot size" min={1} max={8} value={cell} onValueChange={setCell} /></div>}
    </div>
  );
}
export function FoilDemo() {
  return <HoloFoil><div className="b8-pass"><small>Member since 2024</small><b>Doon Library</b><span>Mira Rawat</span><i>No. 0417</i></div></HoloFoil>;
}
const RINGS = `
void main() {
  vec2 p = (vUv - 0.5) * aspect();
  float d = length(p + 0.05 * vec2(noise(p * 3.0 + uTime * 0.3), noise(p * 3.0 - uTime * 0.3)));
  float w = 0.5 + 0.5 * sin(d * 40.0 - uTime * 2.0);
  gl_FragColor = vec4(ramp(w * smoothstep(0.75, 0.05, d)), 1.0);
}`;
export function CustomShaderDemo() {
  return <div className="b8-shader"><ShaderCanvas fragment={RINGS} palette="sea" className="b8-fill" /></div>;
}
