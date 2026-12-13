<p><img src="https://raw.githubusercontent.com/AadityaBudakoti/react/main/docs/brand/aadi-ui-symbol.svg" width="56" height="56" alt="" /></p>

# @aadi-ui/media

[![npm](https://img.shields.io/npm/v/@aadi-ui/media?color=0070ee)](https://www.npmjs.com/package/@aadi-ui/media) [![gallery](https://img.shields.io/badge/gallery-live-0070ee)](https://aadityabudakoti.github.io/react/)

aadi ui music, video, streaming and store components for React.

Part of [aadi ui](https://github.com/AadityaBudakoti/react), a React + Three.js UI library with an Apple-style look. Everything works with Reduce Motion and Reduce Transparency, with a keyboard, and with screen readers.

## What's in it

Music and video playback UI driven by your own `<audio>`/`<video>`: media controller and queue model (shuffle, repeat, Play next), mini player, Now Playing with artwork tint, scrubber, queue, synced lyrics, output picker, sleep timer, video controls with captions, speed, PiP and full screen; streaming browse: featured hero, content rows with preview cards, Top 10, continue watching, title page, episodes, My List, Remind me, rent/buy, profiles with PIN, category bar, mood tiles, downloads, search, next-episode countdown, generated artwork; stores and games: Get button, app listing with screenshots and reviews, Today cards, charts, store search, collections, a virtualised game library with collections, game page, download monitor; account: sign-in approval, devices, two-factor setup

## Install

```bash
npm install @aadi-ui/media motion
```

Peer dependencies: `react` >=18.2, `react-dom` >=18.2, `motion` >=11.

It installs `@aadi-ui/core`, `@aadi-ui/react` for you.

## Use

Import the stylesheets once, at your app's root: `@aadi-ui/react/styles.css` (shared tokens, glass and base components) and this package's own.

```js
import "@aadi-ui/react/styles.css";
import "@aadi-ui/media/styles.css";
import { /* components */ } from "@aadi-ui/media";
```

The components are marked `"use client"`, so they work in the Next.js App Router.

The component gallery, with live previews, props tables and accessibility notes, is in the [repository](https://github.com/AadityaBudakoti/react).

## Licence

MIT © 2026 Aaditya Budakoti
