import { useEffect, useRef } from "react";
import { useFrame, useThree, type ThreeElements } from "@react-three/fiber";
import { ShaderMaterial, Vector2 } from "three";
import {
  gradientFragment,
  gradientPalettes,
  gradientVertexWorld,
  type GradientColors,
  type GradientPaletteName,
} from "@aadi-ui/core";
import { toColors } from "@aadi-ui/three";
import { useReducedMotion } from "@aadi-ui/react";
import { useDisposable } from "./useDisposable";

export type GradientPlaneProps = Omit<ThreeElements["mesh"], "args" | "children"> & {
  /** Named palette or five colours. Default "aurora". */
  palette?: GradientPaletteName | GradientColors;
  /** Animation speed multiplier. Default 1. */
  speed?: number;
  /** Film grain amount, 0–1. */
  grain?: number;
  /** Plane size in world units [width, height]. */
  size?: [number, number];
};

/**
 * The same mesh gradient as <GradientHero>, as an object inside an R3F scene
 * (a backdrop wall, a screen, a card face). Freezes under reduced motion.
 */
export function GradientPlane({ palette = "aurora", speed = 1, grain = 0.15, size = [4, 2.5], ...meshProps }: GradientPlaneProps) {
  const colors: GradientColors = typeof palette === "string" ? gradientPalettes[palette] : palette;
  const reduced = useReducedMotion();
  const invalidate = useThree((s) => s.invalidate);
  const time = useRef(12);

  const material = useDisposable(
    () =>
      new ShaderMaterial({
        vertexShader: gradientVertexWorld,
        fragmentShader: gradientFragment,
        uniforms: {
          uTime: { value: time.current },
          uSpeed: { value: speed },
          uGrain: { value: grain },
          uAspect: { value: new Vector2(1, 1) },
          uColors: { value: toColors(colors) },
        },
      }),
    [],
  );

  const [w, h] = size;
  useEffect(() => {
    material.uniforms.uColors!.value = toColors(colors);
    material.uniforms.uSpeed!.value = speed;
    material.uniforms.uGrain!.value = grain;
    (material.uniforms.uAspect!.value as Vector2).set(Math.max(w / h, 1), Math.max(h / w, 1));
    invalidate(); // works with frameloop="demand" too
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [colors.join(","), speed, grain, w, h, material, invalidate]);

  useFrame((_, delta) => {
    if (reduced) return;
    time.current += Math.min(delta, 1 / 20);
    material.uniforms.uTime!.value = time.current;
  });

  return (
    <mesh {...meshProps}>
      <planeGeometry args={[w, h, 1, 1]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}
