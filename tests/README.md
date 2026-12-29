# Tests

## Setup

```bash
pnpm install && pnpm preview:build        # from the repo root: builds apps/preview/dist
cd tests && npm install                   # axe-core + esbuild
pip install playwright && playwright install chromium webkit firefox
```

Optional: `export CHROME_PATH=/usr/bin/google-chrome` to run the Chromium tests in an installed Chrome.

## Browser tests (`e2e/`)

Each takes the engine as an argument (`chromium`, `webkit` or `firefox`) and prints PASS/FAIL lines and a total. Run them from `tests/e2e`.

| Script | Covers |
| --- | --- |
| `kit_11.py <engine> [--axe]` | Batch 11, the landing pack (against the built gallery): sign-up slips and failures, prices, tabs, before and after, video privacy, testimonials, plan table on phones, header, sticky button, 360 px on every page. Rules: `node consumer/unit_11.mjs`; server render, which also fails if anything starts hidden: `node consumer/ssr_11.mjs` |
| `kit_12.py <engine> [--axe]` | Batch 12, the health pack (against the built gallery): marking doses, limits, prescriptions, typing slips, targets, switching person, lab ranges, consent, ABHA number, Hindi and 360 px on every page. Rules: `node consumer/unit_12.mjs`; server render: `node consumer/ssr_12.mjs` |
| `kit_13.py <engine> [--axe]` | Batch 13, the AI pack (against the built gallery): a tricked reply sends nothing out, streaming, scrolling, composer failures and files, approvals, Stop, touch and 360 px. Rules and hostile text: `node consumer/unit_13.mjs`; server render: `node consumer/ssr_13.mjs` |
| `kit_10.py <engine> [--axe]` | Batch 10, the 3D set (against the built gallery): globe, 3D pin map, image ring, dice and coin, each with WebGL and with it switched off, a lost graphics context, reduced motion, 360 px. Maths and fairness: `node consumer/unit_10.mjs`; server render: `node consumer/ssr_10.mjs` |
| `kit_9.py <engine> [--axe]` | Batch 9, the civic pack (against the built gallery): the whole complaint form incl. offline, failed and repeated sends, photo cleaning, every way location can fail, tracker, map by pointer and keys, notices, 360 px in Hindi; `--axe` audits every page and form step in both languages and themes. Rules without a browser: `node consumer/unit_9.mjs`; server render: `node consumer/ssr_9.mjs` (set `REACT_DIR` to a folder with React 18 installed to use that) |
| `kit_8.py [--axe]` | Batch 8 (against the built gallery: run `pnpm --filter preview gallery:build` first): icon search, action buttons (pointer, keyboard, assistive clicks), panels, kanban and sortable drag and keys, charts, calendar, Gantt, tour, checklist, pricing, cookies, signature, shaders, 390 px overflow, reduced motion; `--axe` audits every new page in light and dark |
| `treemap_202.py` | Batch 2.0.2: Treemap layout (fills, no overlap, squarified), nesting, keyboard (arrows, Home/End, Enter, Backspace, Alt+↑, Escape), focus after zoom, breadcrumb, double-click, Open, smaller-items tile, legend, data changes, depth, empty, RTL, reduced motion |
| `forms_21.py` | Batch 2.1: field, inputs, select, combobox, multi-select, radio and checkbox groups, calendar, date, range and time pickers, OTP, phone, file upload, password strength, search, error summary, booking form (keyboard, submitted values, async, paste, IME, validation, RTL) |
| `shell_22.py` | Batch 2.2: sidebar and app shell, header nav, breadcrumbs, pagination, data table (sort, select, columns, resize, cards), accordion, alerts, tree view, line and donut charts, steps, side sheet, dashboard |
| `effects_24.py` | Batch 2.4: text effects, backgrounds, spotlight and bento cards, expandable card (focus, Esc), marquee (pause, RTL), floating dock (keys), animated list, scroll effects, press; reduced motion and off-screen pausing |
| `media_7a.py` | Batch 7a: real playback of generated audio and video; music app (play/pause, next/previous, shuffle, repeat, auto-advance, Media Session), scrubber keys, drag, RTL and live streams, lyrics following and tap-to-seek, queue reorder (keys and drag), swipe/remove/clear, Play Next, outputs, sleep timer fade and pause, video shortcuts, auto-hide, captions and speed menus, double-tap skip, full screen, error + retry, "Tap to play", reduced motion |
| `media_7b.py` | Batch 7b: streaming browse: rows (roving focus, one Tab stop, ↑/↓ between rows, RTL, arrows, skeleton/empty), hover and focus preview cards, hero (next, pause, hover/focus pause, auto-advance, muted trailer), My List and Remind announcements, title modal (focus trap, Esc, backdrop, focus return), episodes (seasons, next up, resume, downloads), rent/buy totals in ₹/€/$, profile PIN and Manage, downloads (pause/resume/cancel/retry, expiry, offline, empty), search, continue-watching ⋯ menu, next-episode countdown, “still watching?”, the Streaming app flow and its 390 px phone layout, reduced motion; Chromium also checks frame cost (60-card row scroll, hero slide changes) |
| `media_7c.py` | Batch 7c: Get button states, names and width, Today cards (morph modal, Esc, focus return), listing lightbox and write-review validation, charts (tabs, ranks, category, show more, keys), store search combobox, game library (sort, filter, search, view, virtual-grid keys incl. End → game 500, RTL), collections CRUD and dynamic rules, game page (launch menu, verify, uninstall confirm), downloads (pause, resume, reorder by keys, retry, limit), sign-in approval (wrong number, approve, deny, expiry), devices (confirm, sign out others), two-factor (wrong/right code, backup codes, .txt download, manage), 3D showpieces with WebGL off (cover-flow and shelf keys, RTL), the Store & games showcase and 390 px layout, reduced motion; Chromium also checks frame cost (500-game library, 120 chart rows) |
| `dating_6a.py` | Batch 6a: swipe deck (drag, flick, keys, undo), action row, photo stepping, full profile, like composer (comment, rose), couples, preferences sheet, modes, chips with a limit, voice intro (real audio), units |
| `dating_6bc.py` | Batches 6b–6c: likes you (locked/unlocked), match dialog, matches (sort, unmatch), daily picks, crossed paths list and map, nearby taps, photo grid reorder, prompt editor, mood, report, share my date, block, verification, boost, plans, rating feedback, 3D discs and burst with fallbacks |
| `shop_5a.py` | Batch 5a: quick-commerce home (ETA, Add ⇄ stepper, fly-to-cart, mini cart), search with suggestions, filters sheet, results, product page (gallery, swatches, sizes, PIN check, coupons, buy bar) in ₹/€/$ |
| `shop_5b.py` | Batch 5b: bag (swipe rows, undo, save for later), coupon, steps, addresses and form, slots, payment methods (UPI, card, COD), orders and tracking, returns, market-specific forms |
| `shop_5c.py` | Batch 5c: wallet and coins, buy again, wishlists and save-to-list sheet, compare table, reviews, store and appointment pickers, scanner dialog, quote card, 3D showpieces and their fallbacks |
| `calls_4c.py` | Batch 4c: recents, outgoing/incoming calls (buttons and slide), voice call, route sheet, keypad, return-to-call bar, video call (auto-hiding controls, shortcuts, picture-in-picture), group grid, 3D showpieces and their fallbacks |
| `social_4ab.py` | Batch 4ab: feed, stories, reels, live, profile, activity, chat list, message thread, composer, reactions, votes |
| `collab_3c.py` | Batch 3c: cursors, presence, sharing, connection states, files, mobile, extras |
| `review_3b.py` | Batch 3b: comments, suggestions, versions, insert, layout |
| `editor_3a.py` | Batch 3a editor kit |
| `components_2.py` | Batches 1–2 components |
| `dialog_mount.py` | Dialog rendered already open (only while shown): opens modal, takes focus, locks scroll, closes by Esc, backdrop and button, gives focus and scroll back, opens again |
| `segmented_control.py` | Segmented control layout in all views and widths (runs all three engines) |
| `a11y_7c.py`, `a11y_202.py`, `a11y_7b.py`, `a11y_7a.py`, `a11y_21.py`, `a11y_22.py`, `a11y_24.py`, `a11y_6.py`, `a11y_5.py [a\|b\|c\|all]`, `a11y_4c.py`, `a11y_4ab.py`, `a11y_3c.py`, `a11y_3b.py` | axe audits in light and dark across many open states; expect `TOTAL 0` |
| `consumer_app.py` | The packed packages inside a real app (see below) |

Run them one at a time; running engines in parallel on a small machine makes timing-based checks flaky.

## Unit tests (`unit/`)

```bash
cd tests && npm run unit
```

## Packed packages in a real app (`consumer/`)

Checks that the published build works in a normal app (React 19 + Tailwind v4) and server-renders without a DOM.

```bash
# from the repo root
pnpm build
for p in core three react react-three editor social commerce dating media; do (cd packages/$p && pnpm pack --pack-destination /tmp/packs); done
```

Then make a Vite app using `consumer/package.json` and `consumer/main.jsx` (as `src/main.jsx`), with `@vitejs/plugin-react` and `@tailwindcss/vite` in `vite.config.js` and a `src/app.css` of exactly `@layer theme, base, lk, components, utilities;` then `@import "tailwindcss";` (without the layer line, Tailwind classes can't override library styles and the "tailwind class overrides" check shows the library blue instead of red), `npm install` (delete `package-lock.json` and run `npm cache clean --force` after re-packing, or npm reuses the old tarballs), and:

- `node ssr_202.mjs`, `node ssr_21.mjs`, `node ssr_22.mjs`, `node ssr_24.mjs`, `node ssr_7a.mjs`, `node ssr_7b.mjs`, `node ssr_7c.mjs` → render batches 2.0.2, 2.1, 2.2, 2.4, 7a, 7b and 7c (7c also checks the 3D pieces render their DOM fallback, never a canvas) from source (see each file's header); expect no warnings;
- `node ssr.mjs` → expect `all server-rendered` and nothing on stderr. Repeat on React 18: `npm install react@18 react-dom@18 @react-three/fiber@8 @react-three/drei@9 --legacy-peer-deps` (fiber 9 and drei 10 need React 19);
- `npm run build && npx vite preview --port 4173`, then `python3 e2e/consumer_app.py`.
