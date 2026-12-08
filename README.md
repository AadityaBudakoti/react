# React + Three.js UI library

Open-source UI components for React DOM, React Three Fiber and plain Three.js, with an Apple-style look: frosted glass, smooth spring animations, magnetic hover and motion trails where they mean something. Everything works with Reduce Motion and Reduce Transparency, with a keyboard, and with screen readers.

> Status: pre-release (0.0.0). Packages are private and not published to npm yet.

## Packages

| Package | What's in it |
| --- | --- |
| `@lib/core` | Design tokens (`--lk-*` CSS variables), colour tones, glass surfaces, base styles |
| `@lib/three` | Plain Three.js pieces (gradient renderer) |
| `@lib/react` | Buttons, tabs, switch, checkbox, slider, range slider, dialog, toasts, command palette, menus, tooltips, toolbar, segmented control, number field, bottom sheet, stat card, sparkline, bar chart, tilt card, magnetic hover |
| `@lib/react-three` | 3D components with 2D fallbacks: gradient hero, particle text, 3D bar chart, model viewer, glass panel, glass tab bar, reaction burst, 3D profile card, product spin, glass card, cart drop, 3D action discs, match burst |
| `@lib/editor` | Document editor kit: title bar, toolbar, menus, inspector, find/replace, ruler, tables, equations (KaTeX), comments and suggestions, version history, collaboration (cursors, presence, sharing), file browser, import/export, mobile keyboard bar and selection handles, diff view, code blocks |
| `@lib/social` | Social and messaging UI: tab bar, large-title nav bar, posts, likes, reactions, votes, media carousel, stories, vertical video and live, profiles, follow buttons, notifications, comments, chat list, message thread, composer with voice notes, call controls, incoming/voice/video/group call screens, return-to-call bar, call history |
| `@lib/dating` | Dating UI: swipe deck, action row, profile cards for one person, couples or groups, like-a-specific-thing composer with comments and roses, voice intros, match %, lifestyle facts, interest chips, preferences, modes, likes-you, match celebration, matches with expiry, daily picks, crossed paths (list and map), nearby taps, photo and prompt editors, report, share my date, selfie verification, mood, boost, plans |
| `@lib/commerce` | Shopping UI for ₹, € and $: prices, product cards, add-to-cart stepper, search and filters, product page pickers, bag, checkout (addresses, slots, UPI/card/COD), orders and tracking, returns, wallet and coins, wishlists, compare, store picker, barcode scanner, reviews, quotes |

## Getting started (this repo)

Needs Node 20+ and pnpm 10.

```bash
pnpm install
pnpm typecheck          # TypeScript, strict
pnpm preview:build      # builds apps/preview/dist/index.html (one self-contained file)
pnpm --filter preview dev   # live preview at http://localhost:5173
pnpm build              # builds every package into packages/*/dist
```

The preview app has a page picker at the top: Dating (6a–6c, the default), Commerce (5a–5c), Calls & 3D (4c), Social (4ab), Collaboration (3c), Review (3b), Editor (3a) and All components (batches 1–2). Add `?view=dating`, `?view=shop`, `?view=calls`, `?view=social`, `?view=collab`, `?view=review`, `?view=editor` or `?view=components` to the URL to open a page directly.

## Using the packages in an app

```tsx
import "@lib/react/styles.css";
import "@lib/social/styles.css";          // per package you use
import "katex/dist/katex.min.css";        // only if you use the editor's equations
import { Button } from "@lib/react";
```

- **React 18.2+ and 19** are supported, including server rendering (Next.js etc.).
- **Peer dependencies:** `react`, `react-dom`, `motion`, `radix-ui`; for 3D also `three`, `@react-three/fiber`, `@react-three/drei`, `@react-three/uikit`.
- **CSS layers:** all library CSS lives in `@layer lk`. With Tailwind v4, declare the order so your utilities win:

  ```css
  @layer theme, base, lk, components, utilities;
  @import "tailwindcss";
  ```
- **Theming:** set `data-lk-theme="light" | "dark"` on `<html>` (or follow the system), `data-lk-transparency="reduce"` for solid surfaces, and wrap the app in `<LibProvider reducedMotion="user">`.
- Class names are prefixed `lk-` (`lks-` in the social package, `lkc-` in commerce, `lkd-` in dating) so they won't clash with yours.

## Tests

See [`tests/README.md`](tests/README.md): browser tests in Chromium, WebKit (Safari's engine) and Firefox, accessibility audits with axe, unit tests, and a server-render check.

## Contributing / continuing the work

[`docs/HANDOFF.md`](docs/HANDOFF.md) has the design rules, conventions, what's done and what's next.
