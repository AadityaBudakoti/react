<p><img src="docs/brand/aadi-ui-symbol.svg" width="72" height="72" alt="" /></p>

# aadi ui

[![npm](https://img.shields.io/npm/v/@aadi-ui/react?label=%40aadi-ui%2Freact&color=0070ee)](https://www.npmjs.com/package/@aadi-ui/react)
[![licence: MIT](https://img.shields.io/badge/licence-MIT-0070ee)](LICENSE)
[![gallery](https://img.shields.io/badge/gallery-live-0070ee)](https://aadityabudakoti.github.io/react/)

A React + Three.js UI library. **[See every component live →](https://aadityabudakoti.github.io/react/)**

```bash
npm install @aadi-ui/react motion radix-ui
```

Open-source UI components for React DOM, React Three Fiber and plain Three.js, with an Apple-style look: frosted glass, smooth spring animations, magnetic hover and motion trails where they mean something. Everything works with Reduce Motion and Reduce Transparency, with a keyboard, and with screen readers.

> Status: 0.1.0, the first public release. Packages are published to npm under the `@aadi-ui` scope (MIT). Release steps are in [docs/PUBLISHING-npm.md](docs/PUBLISHING-npm.md).

## Packages

| Package | What's in it |
| --- | --- |
| `@aadi-ui/core` | Design tokens (`--lk-*` CSS variables), colour tones, glass surfaces, base styles |
| `@aadi-ui/icons` | 294 original icons in three weights (outline, duotone, filled) and 15 animated ones, including Indian civic life, payments and transport |
| `@aadi-ui/landing` | Landing page sections: heroes, feature rows and tabs, testimonials, plan comparison, price estimator, sign-up form, countdown, footer, and two full sample pages in the gallery |
| `@aadi-ui/health` | Family health in English and Hindi: profiles, medicines, readings, lab reports, records, vaccines, consent and an emergency card. Interface only: it never diagnoses |
| `@aadi-ui/ai` | AI chat and agents: safe streamed replies, conversation, composer, tool calls, approvals, plans, sources, file changes and a voice orb. Any backend, any model |
| `@aadi-ui/civic` | Civic components in English and Hindi: complaint form with photos and location, tracking, ward maps, officers, public notices, services and helplines |
| `@aadi-ui/shaders` | Shader backgrounds (mesh gradient, silk, caustics, thermal, metaballs, fog) and image effects (liquid glass lens, ripple, transitions, dither, foil) on one shared WebGL context, without three.js |
| `@aadi-ui/three` | Plain Three.js pieces (gradient renderer) |
| `@aadi-ui/react` | Buttons, tabs, switch, checkbox, slider, range slider, dialog, toasts, command palette, menus, tooltips, toolbar, segmented control, number field, bottom sheet, stat card, sparkline, bar chart, tilt card, magnetic hover; forms (field, inputs, select, combobox, date/time pickers, OTP, phone, file upload); app shell and data (sidebar, header nav, breadcrumbs, pagination, data table, tree view, line and donut charts, alerts, progress); motion and effects (text reveals, aurora, spotlight cards, bento, marquee, floating dock, scroll effects); action buttons (hold, slide, status, download, split, floating, voice, peel); resizable panels, kanban and sortable lists; heatmaps, gauge, radar, scatter, activity rings; event calendar and Gantt; tour, checklist, pricing, cookie banner, QR code, signature |
| `@aadi-ui/react-three` | 3D components with 2D fallbacks: gradient hero, particle text, 3D bar chart, model viewer, glass panel, glass tab bar, reaction burst, 3D profile card, product spin, glass card, cart drop, 3D action discs, match burst, cover flow, record disc, game shelf (lazy-loaded scenes) |
| `@aadi-ui/editor` | Document editor kit: title bar, toolbar, menus, inspector, find/replace, ruler, tables, equations (KaTeX), comments and suggestions, version history, collaboration (cursors, presence, sharing), file browser, import/export, mobile keyboard bar and selection handles, diff view, code blocks |
| `@aadi-ui/social` | Social and messaging UI: tab bar, large-title nav bar, posts, likes, reactions, votes, media carousel, stories, vertical video and live, profiles, follow buttons, notifications, comments, chat list, message thread, composer with voice notes, call controls, incoming/voice/video/group call screens, return-to-call bar, call history |
| `@aadi-ui/dating` | Dating UI: swipe deck, action row, profile cards for one person, couples or groups, like-a-specific-thing composer with comments and roses, voice intros, match %, lifestyle facts, interest chips, preferences, modes, likes-you, match celebration, matches with expiry, daily picks, crossed paths (list and map), nearby taps, photo and prompt editors, report, share my date, selfie verification, mood, boost, plans |
| `@aadi-ui/media` | Music and video playback UI driven by your own `<audio>`/`<video>`: media controller and queue model (shuffle, repeat, Play next), mini player, Now Playing with artwork tint, scrubber, queue, synced lyrics, output picker, sleep timer, video controls with captions, speed, PiP and full screen; streaming browse: featured hero, content rows with preview cards, Top 10, continue watching, title page, episodes, My List, Remind me, rent/buy, profiles with PIN, category bar, mood tiles, downloads, search, next-episode countdown, generated artwork; stores and games: Get button, app listing with screenshots and reviews, Today cards, charts, store search, collections, a virtualised game library with collections, game page, download monitor; account: sign-in approval, devices, two-factor setup |
| `@aadi-ui/commerce` | Shopping UI for ₹, € and $: prices, product cards, add-to-cart stepper, search and filters, product page pickers, bag, checkout (addresses, slots, UPI/card/COD), orders and tracking, returns, wallet and coins, wishlists, compare, store picker, barcode scanner, reviews, quotes |

## Getting started (this repo)

Needs Node 20+ and pnpm 10.

```bash
pnpm install
pnpm typecheck          # TypeScript, strict
pnpm gallery            # builds the component gallery and opens it at http://localhost:4321
pnpm gallery:dev        # the gallery with live reload while you edit
pnpm preview:build      # builds apps/preview/dist/index.html (one self-contained file, used by the tests)
pnpm build              # builds every package into packages/*/dist
```

The preview app is a **component gallery** (`apps/preview/src/gallery`): a sidebar grouped like Untitled UI's docs (Get started, Foundations, Base components, one group per kit, 3D), an overview page per group, and a page per component with a live preview (theme, RTL, width and reset controls), copy-paste code, generated props tables, edge cases and accessibility notes. ⌘K / Ctrl+K searches everything. Props tables come from the TypeScript types (`node scripts/extract-props.mjs`, run automatically by the gallery scripts).

Adding a component to the gallery: write a demo function in `gallery/demos/<kit>.tsx` and one entry in `gallery/meta/<kit>.ts`.

Demo photos (products, food, places, lifestyle scenes; never people) are stock photos from [Pexels](https://www.pexels.com) under the Pexels License, credited in `apps/preview/src/photos/CREDITS.md` and on the gallery's Docs page. They load in the gallery build only; the single-file preview shows generated art in their place.

The original batch pages are still there as Showcases, and directly with `?view=dating`, `?view=shop`, `?view=calls`, `?view=social`, `?view=collab`, `?view=review`, `?view=editor` or `?view=components` (the e2e and accessibility suites use these).

## Using the packages in an app

```tsx
import "@aadi-ui/react/styles.css";
import "@aadi-ui/social/styles.css";          // per package you use
import "katex/dist/katex.min.css";        // only if you use the editor's equations
import { Button } from "@aadi-ui/react";
```

- **React 18.2+ and 19** are supported, including server rendering (Next.js etc.).
- **Peer dependencies:** `react`, `react-dom`, `motion`, `radix-ui`; for 3D also `three`, `@react-three/fiber`, `@react-three/drei`, `@react-three/uikit`.
- **CSS layers:** all library CSS lives in `@layer lk`. With Tailwind v4, declare the order so your utilities win:

  ```css
  @layer theme, base, lk, components, utilities;
  @import "tailwindcss";
  ```
- **Theming:** set `data-lk-theme="light" | "dark"` on `<html>` (or follow the system), `data-lk-transparency="reduce"` for solid surfaces, and wrap the app in `<LibProvider reducedMotion="user">`.
- Class names are prefixed `lk-` (`lks-` in the social package, `lkc-` in commerce, `lkd-` in dating, `lkm-` in media, `lkv-` in civic, `lkl-` in landing, `lkh-` in health, `lkai-` in ai) so they won't clash with yours.

## Tests

See [`tests/README.md`](tests/README.md): browser tests in Chromium, WebKit (Safari's engine) and Firefox, accessibility audits with axe, unit tests, and a server-render check.

## Contributing / continuing the work

[`docs/HANDOFF.md`](docs/HANDOFF.md) has the design rules, conventions, what's done and what's next.

## Licence

MIT © 2026 Aaditya Budakoti. See [LICENSE](LICENSE).
