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
| `segmented_control.py` | Segmented control layout in all views and widths (runs all three engines) |
| `a11y_6.py`, `a11y_5.py [a\|b\|c\|all]`, `a11y_4c.py`, `a11y_4ab.py`, `a11y_3c.py`, `a11y_3b.py` | axe audits in light and dark across many open states; expect `TOTAL 0` |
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
for p in core three react react-three editor social commerce dating; do (cd packages/$p && pnpm pack --pack-destination /tmp/packs); done
```

Then make a Vite app using `consumer/package.json` and `consumer/main.jsx` (as `src/main.jsx`), `npm install` (delete `package-lock.json` and run `npm cache clean --force` after re-packing, or npm reuses the old tarballs), and:

- `node ssr.mjs` → expect `all server-rendered` and nothing on stderr (repeat with React 18 installed);
- `npm run build && npx vite preview --port 4173`, then `python3 e2e/consumer_app.py`.
