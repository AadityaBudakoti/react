import type { CSSProperties, ReactNode } from "react";
import { paletteToCssFallback } from "@aadi-ui/core";
import type { Uniforms } from "./engine";
import { causticsGlsl, fogGlsl, meshGradientGlsl, metaballsGlsl, silkGlsl, thermalGlsl } from "./glsl";
import { ShaderCanvas, colorsOf, cx, type ShaderPalette } from "./ShaderCanvas";

export interface ShaderBackgroundProps {
  /** Named palette ("aurora", "dusk", "sea", "graphite", "ember") or five hex colours, dark to light. */
  palette?: ShaderPalette;
  /** Time multiplier. Default 1. */
  speed?: number;
  /** Hold the current frame. Off screen, in hidden tabs and with Reduce Motion it holds by itself. */
  paused?: boolean;
  /** Darken the bottom so white text over it stays readable. Default false. */
  scrim?: boolean;
  /** Content over the background. */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

function Background({ palette = "aurora", scrim, children, fragment, uniforms, interactive, clear, className, ...rest }: ShaderBackgroundProps & { fragment: string; uniforms?: Uniforms; interactive?: boolean; clear?: boolean }) {
  return (
    <ShaderCanvas
      fragment={fragment}
      uniforms={uniforms}
      palette={palette}
      interactive={interactive}
      className={cx("lk-shader--bg", scrim && "lk-shader--scrim", className)}
      fallback={clear ? undefined : <span className="lk-shader__css" style={{ background: paletteToCssFallback(colorsOf(palette)) }} />}
      {...rest}
    >
      {children}
    </ShaderCanvas>
  );
}

export interface MeshGradientProps extends ShaderBackgroundProps {
  /** How much the colours fold into each other, 0–1. Default 0.6. */
  warp?: number;
}
/** Five soft pools of colour that drift and blend: the calmest hero background in the set. */
export function MeshGradient({ warp = 0.6, ...rest }: MeshGradientProps) {
  return <Background fragment={meshGradientGlsl} uniforms={{ uWarp: warp }} {...rest} />;
}

export interface SilkBackgroundProps extends ShaderBackgroundProps {
  /** How many folds cross the surface. Default 8. */
  folds?: number;
}
/** Slow folds of lit fabric with a fine thread texture. */
export function SilkBackground({ folds = 8, palette = "dusk", ...rest }: SilkBackgroundProps) {
  return <Background fragment={silkGlsl} uniforms={{ uFolds: folds }} palette={palette} {...rest} />;
}

export interface FogLayerProps extends ShaderBackgroundProps {
  /** 0 is a few wisps, 1 is thick. Default 0.55. */
  density?: number;
}
/** See-through drifting mist, to lay over a photo or a map. Uses the two lightest palette colours. */
export function FogLayer({ density = 0.55, palette = "graphite", ...rest }: FogLayerProps) {
  return <Background fragment={fogGlsl} uniforms={{ uDensity: density }} palette={palette} clear {...rest} />;
}

export interface CausticsBackgroundProps extends ShaderBackgroundProps {
  /** Pattern scale: higher is smaller and busier. Default 4. */
  scale?: number;
}
/** Sunlight through moving water. */
export function CausticsBackground({ scale = 4, palette = "sea", ...rest }: CausticsBackgroundProps) {
  return <Background fragment={causticsGlsl} uniforms={{ uScale: scale }} palette={palette} {...rest} />;
}

export interface MetaballsProps extends ShaderBackgroundProps {
  /** Blob size multiplier. Default 1. */
  size?: number;
  /** One blob follows the pointer and merges with the rest. Default true. */
  followPointer?: boolean;
}
/** Glossy blobs that merge and split, on a transparent background. */
export function Metaballs({ size = 1, followPointer = true, ...rest }: MetaballsProps) {
  return <Background fragment={metaballsGlsl} uniforms={{ uSize: size }} interactive={followPointer} clear {...rest} />;
}

const HEAT: ShaderPalette = ["#12063a", "#7a1fa2", "#f0413c", "#ffb02e", "#fff6cf"];
export interface ThermalBackgroundProps extends ShaderBackgroundProps {
  /** Overall temperature, 0–1. Default 0.5. */
  heat?: number;
}
/** Heat-camera colours that warm up under the pointer. */
export function ThermalBackground({ heat = 0.5, palette = HEAT, ...rest }: ThermalBackgroundProps) {
  return <Background fragment={thermalGlsl} uniforms={{ uHeat: heat }} palette={palette} interactive {...rest} />;
}
