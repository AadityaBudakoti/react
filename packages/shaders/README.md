<p><img src="https://raw.githubusercontent.com/AadityaBudakoti/react/main/docs/brand/aadi-ui-symbol.svg" width="56" height="56" alt="" /></p>

# @aadi-ui/shaders

[![npm](https://img.shields.io/npm/v/@aadi-ui/shaders?color=0070ee)](https://www.npmjs.com/package/@aadi-ui/shaders) [![gallery](https://img.shields.io/badge/gallery-live-0070ee)](https://aadityabudakoti.github.io/react/)

aadi ui shaders for React: animated backgrounds and image effects, without three.js.

Part of [aadi ui](https://github.com/AadityaBudakoti/react), a React + Three.js UI library with an Apple-style look. Everything works with Reduce Motion and Reduce Transparency, with a keyboard, and with screen readers.

## What's in it

Backgrounds: `MeshGradient`, `SilkBackground`, `CausticsBackground`, `ThermalBackground`, `Metaballs`, `FogLayer`. Images: `LiquidGlassLens`, `RippleImage`, `ImageTransition` (dissolve, ripple, melt, pixels), `DitherImage` (dither, halftone), `HoloFoil`. Your own: `ShaderCanvas` for React, `ShaderSurface` without it.

Every surface shares one WebGL context, so there is no limit of about 16 per page. Surfaces pause off screen and in hidden tabs, draw fewer pixels when a device is slow, hold a still frame with Reduce Motion, and fall back to CSS or the plain photo without WebGL.

## Install

```bash
npm install @aadi-ui/shaders motion
```

Peer dependencies: `react` >=18.2, `react-dom` >=18.2, `motion` >=11. It installs `@aadi-ui/core` and `@aadi-ui/react` for you.

## Use

```jsx
import "@aadi-ui/react/styles.css";
import "@aadi-ui/shaders/styles.css";
import { MeshGradient, ShaderCanvas } from "@aadi-ui/shaders";

<MeshGradient palette="dusk" scrim style={{ height: 420 }}>
  <h1>Hello</h1>
</MeshGradient>

<ShaderCanvas
  style={{ height: 300 }}
  fragment={`void main() { gl_FragColor = vec4(ramp(fbm(vUv * 4.0 + uTime * 0.1)), 1.0); }`}
/>
```

Images from another site need CORS headers; without them the plain image shows.

## Licence

MIT © 2026 Aaditya Budakoti
