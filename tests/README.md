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
| `calls_4c.py` | Batch 4c: recents, outgoing/incoming calls (buttons and slide), voice call, route sheet, keypad, return-to-call bar, video call (auto-hiding controls, shortcuts, picture-in-picture), group grid, 3D showpieces and their fallbacks |
| `social_4ab.py` | Batch 4ab: feed, stories, reels, live, profile, activity, chat list, message thread, composer, reactions, votes |
| `collab_3c.py` | Batch 3c: cursors, presence, sharing, connection states, files, mobile, extras |
| `review_3b.py` | Batch 3b: comments, suggestions, versions, insert, layout |
| `editor_3a.py` | Batch 3a editor kit |
| `components_2.py` | Batches 1–2 components |
| `segmented_control.py` | Segmented control layout in all views and widths (runs all three engines) |
| `a11y_4c.py`, `a11y_4ab.py`, `a11y_3c.py`, `a11y_3b.py` | axe audits in light and dark across many open states; expect `TOTAL 0` |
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
for p in core three react react-three editor social; do (cd packages/$p && pnpm pack --pack-destination /tmp/packs); done
```

Then make a Vite app using `consumer/package.json` and `consumer/main.jsx` (as `src/main.jsx`), `npm install` (delete `package-lock.json` and run `npm cache clean --force` after re-packing, or npm reuses the old tarballs), and:

- `node ssr.mjs` → expect `all server-rendered` and nothing on stderr (repeat with React 18 installed);
- `npm run build && npx vite preview --port 4173`, then `python3 e2e/consumer_app.py`.
