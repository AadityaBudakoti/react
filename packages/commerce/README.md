<p><img src="https://raw.githubusercontent.com/AadityaBudakoti/react/main/docs/brand/aadi-ui-symbol.svg" width="56" height="56" alt="" /></p>

# @aadi-ui/commerce

[![npm](https://img.shields.io/npm/v/@aadi-ui/commerce?color=0070ee)](https://www.npmjs.com/package/@aadi-ui/commerce) [![gallery](https://img.shields.io/badge/gallery-live-0070ee)](https://aadityabudakoti.github.io/react/)

aadi ui shopping components for React: product cards, bag, checkout, orders and wallet in ₹, € and $.

Part of [aadi ui](https://github.com/AadityaBudakoti/react), a React + Three.js UI library with an Apple-style look. Everything works with Reduce Motion and Reduce Transparency, with a keyboard, and with screen readers.

## What's in it

Shopping UI for ₹, € and $: prices, product cards, add-to-cart stepper, search and filters, product page pickers, bag, checkout (addresses, slots, UPI/card/COD), orders and tracking, returns, wallet and coins, wishlists, compare, store picker, barcode scanner, reviews, quotes

## Install

```bash
npm install @aadi-ui/commerce motion
```

Peer dependencies: `react` >=18.2, `react-dom` >=18.2, `motion` >=11.

It installs `@aadi-ui/core`, `@aadi-ui/react`, `@aadi-ui/social` for you.

## Use

Import the stylesheets once, at your app's root: `@aadi-ui/react/styles.css` (shared tokens, glass and base components) and this package's own.

```js
import "@aadi-ui/react/styles.css";
import "@aadi-ui/commerce/styles.css";
import { /* components */ } from "@aadi-ui/commerce";
```

The components are marked `"use client"`, so they work in the Next.js App Router.

The component gallery, with live previews, props tables and accessibility notes, is in the [repository](https://github.com/AadityaBudakoti/react).

## Licence

MIT © 2026 Aaditya Budakoti
