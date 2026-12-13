<p><img src="https://raw.githubusercontent.com/AadityaBudakoti/react/main/docs/brand/aadi-ui-symbol.svg" width="56" height="56" alt="" /></p>

# @aadi-ui/react

[![npm](https://img.shields.io/npm/v/@aadi-ui/react?color=0070ee)](https://www.npmjs.com/package/@aadi-ui/react) [![gallery](https://img.shields.io/badge/gallery-live-0070ee)](https://aadityabudakoti.github.io/react/)

aadi ui React components: buttons, forms, dialogs, menus, app shell, data, charts and motion effects, with an Apple-style glass look.

Part of [aadi ui](https://github.com/AadityaBudakoti/react), a React + Three.js UI library with an Apple-style look. Everything works with Reduce Motion and Reduce Transparency, with a keyboard, and with screen readers.

## What's in it

Buttons, tabs, switch, checkbox, slider, range slider, dialog, toasts, command palette, menus, tooltips, toolbar, segmented control, number field, bottom sheet, stat card, sparkline, bar chart, tilt card, magnetic hover; forms (field, inputs, select, combobox, date/time pickers, OTP, phone, file upload); app shell and data (sidebar, header nav, breadcrumbs, pagination, data table, tree view, line and donut charts, alerts, progress); motion and effects (text reveals, aurora, spotlight cards, bento, marquee, floating dock, scroll effects)

## Install

```bash
npm install @aadi-ui/react motion radix-ui
```

Peer dependencies: `react` >=18.2, `react-dom` >=18.2, `motion` >=11, `radix-ui` >=1.1.

It installs `@aadi-ui/core` for you.

## Use

Import the stylesheet once, at your app's root. It includes the shared design tokens from `@aadi-ui/core`.

```js
import "@aadi-ui/react/styles.css";
import { /* components */ } from "@aadi-ui/react";
```

The components are marked `"use client"`, so they work in the Next.js App Router.

The component gallery, with live previews, props tables and accessibility notes, is in the [repository](https://github.com/AadityaBudakoti/react).

## Licence

MIT © 2026 Aaditya Budakoti
