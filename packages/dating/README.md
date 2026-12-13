<p><img src="https://raw.githubusercontent.com/AadityaBudakoti/react/main/docs/brand/aadi-ui-symbol.svg" width="56" height="56" alt="" /></p>

# @aadi-ui/dating

[![npm](https://img.shields.io/npm/v/@aadi-ui/dating?color=0070ee)](https://www.npmjs.com/package/@aadi-ui/dating) [![gallery](https://img.shields.io/badge/gallery-live-0070ee)](https://aadityabudakoti.github.io/react/)

aadi ui dating app components for React: swipe deck, profiles, matches and more.

Part of [aadi ui](https://github.com/AadityaBudakoti/react), a React + Three.js UI library with an Apple-style look. Everything works with Reduce Motion and Reduce Transparency, with a keyboard, and with screen readers.

## What's in it

Dating UI: swipe deck, action row, profile cards for one person, couples or groups, like-a-specific-thing composer with comments and roses, voice intros, match %, lifestyle facts, interest chips, preferences, modes, likes-you, match celebration, matches with expiry, daily picks, crossed paths (list and map), nearby taps, photo and prompt editors, report, share my date, selfie verification, mood, boost, plans

## Install

```bash
npm install @aadi-ui/dating motion
```

Peer dependencies: `react` >=18.2, `react-dom` >=18.2, `motion` >=11.

It installs `@aadi-ui/core`, `@aadi-ui/react`, `@aadi-ui/social` for you.

## Use

Import the stylesheets once, at your app's root: `@aadi-ui/react/styles.css` (shared tokens, glass and base components) and this package's own.

```js
import "@aadi-ui/react/styles.css";
import "@aadi-ui/dating/styles.css";
import { /* components */ } from "@aadi-ui/dating";
```

The components are marked `"use client"`, so they work in the Next.js App Router.

The component gallery, with live previews, props tables and accessibility notes, is in the [repository](https://github.com/AadityaBudakoti/react).

## Licence

MIT © 2026 Aaditya Budakoti
