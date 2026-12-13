<p><img src="https://raw.githubusercontent.com/AadityaBudakoti/react/main/docs/brand/aadi-ui-symbol.svg" width="56" height="56" alt="" /></p>

# @aadi-ui/social

[![npm](https://img.shields.io/npm/v/@aadi-ui/social?color=0070ee)](https://www.npmjs.com/package/@aadi-ui/social) [![gallery](https://img.shields.io/badge/gallery-live-0070ee)](https://aadityabudakoti.github.io/react/)

aadi ui social and messaging components for React: feed, stories, chat, composer and calls.

Part of [aadi ui](https://github.com/AadityaBudakoti/react), a React + Three.js UI library with an Apple-style look. Everything works with Reduce Motion and Reduce Transparency, with a keyboard, and with screen readers.

## What's in it

Social and messaging UI: tab bar, large-title nav bar, posts, likes, reactions, votes, media carousel, stories, vertical video and live, profiles, follow buttons, notifications, comments, chat list, message thread, composer with voice notes, call controls, incoming/voice/video/group call screens, return-to-call bar, call history

## Install

```bash
npm install @aadi-ui/social motion
```

Peer dependencies: `react` >=18.2, `react-dom` >=18.2, `motion` >=11.

It installs `@aadi-ui/core`, `@aadi-ui/react` for you.

## Use

Import the stylesheets once, at your app's root: `@aadi-ui/react/styles.css` (shared tokens, glass and base components) and this package's own.

```js
import "@aadi-ui/react/styles.css";
import "@aadi-ui/social/styles.css";
import { /* components */ } from "@aadi-ui/social";
```

The components are marked `"use client"`, so they work in the Next.js App Router.

The component gallery, with live previews, props tables and accessibility notes, is in the [repository](https://github.com/AadityaBudakoti/react).

## Licence

MIT © 2026 Aaditya Budakoti
