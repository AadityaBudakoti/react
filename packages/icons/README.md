<p><img src="https://raw.githubusercontent.com/AadityaBudakoti/react/main/docs/brand/aadi-ui-symbol.svg" width="56" height="56" alt="" /></p>

# @aadi-ui/icons

[![npm](https://img.shields.io/npm/v/@aadi-ui/icons?color=0070ee)](https://www.npmjs.com/package/@aadi-ui/icons) [![gallery](https://img.shields.io/badge/gallery-live-0070ee)](https://aadityabudakoti.github.io/react/)

aadi ui icons for React: 294 original SVG icons and 15 animated ones.

Part of [aadi ui](https://github.com/AadityaBudakoti/react), a React + Three.js UI library with an Apple-style look. Everything works with Reduce Motion and Reduce Transparency, with a keyboard, and with screen readers.

## What's in it

Icons in 15 groups: interface, arrows, communication, people, media, files, shopping, payments, civic India (ration shop, panchayat, water tap, streetlight, ballot, ID card…), health, travel (including the auto-rickshaw), maps, weather, devices and lifestyle. Three weights, plus outline, duotone and filled styles. `AnimatedIcon` morphs between two states with CSS only.

## Install

```bash
npm install @aadi-ui/icons
```

Peer dependency: `react` >=18.2. No other dependencies.

## Use

```jsx
import "@aadi-ui/icons/styles.css"; // animated icons and right-to-left flipping
import { BellIcon, AutoRickshawIcon, AnimatedIcon, icon } from "@aadi-ui/icons";

<BellIcon />
<AutoRickshawIcon size="1.25em" weight="bold" variant="duotone" label="Auto-rickshaw" />
<AnimatedIcon name="menuClose" on={open} />

// Your own drawing on the same 24 px grid
const Kite = icon("kite", { g: "lifestyle", o: "M12 3l6 7-6 8-6-8z" });
```

Import icons by their own name so only those ship. `<Icon name="bell" />` is for names that come from data: it includes the whole set.

An icon is decorative unless you pass `label`.

## Licence

MIT © 2026 Aaditya Budakoti
