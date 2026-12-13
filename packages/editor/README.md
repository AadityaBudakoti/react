<p><img src="https://raw.githubusercontent.com/AadityaBudakoti/react/main/docs/brand/aadi-ui-symbol.svg" width="56" height="56" alt="" /></p>

# @aadi-ui/editor

[![npm](https://img.shields.io/npm/v/@aadi-ui/editor?color=0070ee)](https://www.npmjs.com/package/@aadi-ui/editor) [![gallery](https://img.shields.io/badge/gallery-live-0070ee)](https://aadityabudakoti.github.io/react/)

aadi ui document editor kit for React: toolbar, inspector, tables, equations, comments, versions and collaboration UI.

Part of [aadi ui](https://github.com/AadityaBudakoti/react), a React + Three.js UI library with an Apple-style look. Everything works with Reduce Motion and Reduce Transparency, with a keyboard, and with screen readers.

## What's in it

Document editor kit: title bar, toolbar, menus, inspector, find/replace, ruler, tables, equations (KaTeX), comments and suggestions, version history, collaboration (cursors, presence, sharing), file browser, import/export, mobile keyboard bar and selection handles, diff view, code blocks

## Install

```bash
npm install @aadi-ui/editor motion
```

Peer dependencies: `react` >=18.2, `react-dom` >=18.2, `motion` >=11.

It installs `@aadi-ui/core`, `@aadi-ui/react` for you.

## Use

Import the stylesheets once, at your app's root: `@aadi-ui/react/styles.css` (shared tokens, glass and base components) and this package's own. Equations also need KaTeX's stylesheet.

```js
import "@aadi-ui/react/styles.css";
import "katex/dist/katex.min.css";
import "@aadi-ui/editor/styles.css";
import { /* components */ } from "@aadi-ui/editor";
```

The components are marked `"use client"`, so they work in the Next.js App Router.

The component gallery, with live previews, props tables and accessibility notes, is in the [repository](https://github.com/AadityaBudakoti/react).

## Licence

MIT © 2026 Aaditya Budakoti
