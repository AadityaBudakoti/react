<p><img src="https://raw.githubusercontent.com/AadityaBudakoti/react/main/docs/brand/aadi-ui-symbol.svg" width="56" height="56" alt="" /></p>

# @aadi-ui/react-three

[![npm](https://img.shields.io/npm/v/@aadi-ui/react-three?color=0070ee)](https://www.npmjs.com/package/@aadi-ui/react-three) [![gallery](https://img.shields.io/badge/gallery-live-0070ee)](https://aadityabudakoti.github.io/react/)

aadi ui 3D components for React Three Fiber, each with a 2D fallback.

Part of [aadi ui](https://github.com/AadityaBudakoti/react), a React + Three.js UI library with an Apple-style look. Everything works with Reduce Motion and Reduce Transparency, with a keyboard, and with screen readers.

## What's in it

3D components with 2D fallbacks: gradient hero, particle text, 3D bar chart, model viewer, glass panel, glass tab bar, reaction burst, 3D profile card, product spin, glass card, cart drop, 3D action discs, match burst, cover flow, record disc, game shelf (lazy-loaded scenes)

## Install

```bash
npm install @aadi-ui/react-three three @react-three/fiber @react-three/drei @react-three/uikit
```

Peer dependencies: `react` >=18.2, `react-dom` >=18.2, `three` >=0.160, `@react-three/fiber` >=8, `@react-three/drei` >=9, `@react-three/uikit` >=1.

It installs `@aadi-ui/core`, `@aadi-ui/react`, `@aadi-ui/three` for you.

## Use

Import the stylesheets once, at your app's root: `@aadi-ui/react/styles.css` (shared tokens, glass and base components) and this package's own.

```js
import "@aadi-ui/react/styles.css";
import "@aadi-ui/react-three/styles.css";
import { /* components */ } from "@aadi-ui/react-three";
```

The components are marked `"use client"`, so they work in the Next.js App Router.

The component gallery, with live previews, props tables and accessibility notes, is in the [repository](https://github.com/AadityaBudakoti/react).

## Licence

MIT © 2026 Aaditya Budakoti
