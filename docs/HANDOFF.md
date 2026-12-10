# Handoff notes

Read this first when picking the project up in a new chat or as a new contributor.

## Working agreement

- **Flow for every batch:** list the elements → build → send a preview (the gallery: `pnpm gallery`, zipped `apps/preview/dist-gallery`, plus the single-file `apps/preview/dist/index.html`) → owner approves → only then commit and push.
- **Commits and pushes are the owner's:** author and committer `Aaditya Budakoti <234888000+AadityaBudakoti@users.noreply.github.com>`, and no `Co-Authored-By` or other AI attribution lines in messages.
- **Every new component gets a gallery entry** (demo in `apps/preview/src/gallery/demos/<kit>.tsx`, metadata in `gallery/meta/<kit>.ts`).
- Be critical: think through edge cases (empty, huge numbers, long names, RTL, offline/failure, slow devices, keyboard-only, screen readers) and list them in the preview's "Edge cases handled" section.
- Demo content uses **generic made-up people and posts**. No real people, brands or photos. Artwork is generated (gradients + SVG scenes).
- **No emoji dataset.** A handful of hard-coded system emoji glyphs (reaction sets, quick reactions) is fine.
- **Icons are all original.** No brand look-alikes; we have our own verified badge.

## Design rules

- **Apple aesthetic throughout** (iPhone / iOS for social): system font stack, frosted glass bars and sheets, springy motion, 44 px touch targets, large titles, action sheets.
- **Magnetic hover only with a fine pointer.** On touch: iOS press-scale + dim instead.
- **Trails only where they carry meaning:** double-tap heart, like particles, reaction-picker scrub, swipe-to-reply rubber band, typing dots / voice waveform, save-to-tab arc (`flyTo`), live floating hearts.
- **Haptics:** `haptic(kind)` → `navigator.vibrate` on Android, no-op on iOS web, `setHapticBridge()` for native shells.
- **Performance (mid-range Android):** animate `transform` and `opacity` only, `content-visibility` for feed items, lazy images with fixed aspect ratios, blur has a solid fallback.
- **Accessibility:** Reduce Motion and Reduce Transparency respected; every gesture has a button or keyboard alternative; compact counts on screen ("12.8K") but read in full by screen readers ("12,844 likes"); text colours meet 4.5:1 (use `--lks-blue-text`, `--lks-red-text` etc. for text, the bright system colours only for fills).

## Code conventions

- pnpm workspace, TypeScript strict with `noUncheckedIndexedAccess`; path aliases `@lib/*` in `tsconfig.json` and `apps/preview/vite.config.ts`.
- All CSS inside `@layer lk`. Classes prefixed `lk-` (`lks-` in `@lib/social`, `lkc-` in `@lib/commerce`). Tokens are `--lk-*`; tones are `--lk-{colour}-tint / -on-tint / -fill / -on-fill`.
- Build with tsup (adds a `"use client"` banner). `sideEffects` is added only at pack time by `scripts/publish-fields.mjs` (in the workspace it would make bundlers drop CSS imports).
- Use `useIsoLayoutEffect` (from `@lib/react`) instead of `useLayoutEffect` so server rendering doesn't warn.
- `Tooltip` works without a `TooltipProvider`. `Dialog` focuses `[data-autofocus]` if present.
- **Gotcha:** write `-webkit-backdrop-filter` **before** `backdrop-filter`. In the other order the CSS minifier drops the standard property and Chrome shows no blur.
- `motion` and `radix-ui` are peer dependencies; packages that import `motion/react` directly must list it as a peer.

## Status

| Batch | Contents | State |
| --- | --- | --- |
| 1–2 | Core tokens, glass, base components, charts, 3D components | Done |
| 3a | Editor kit (toolbar, menus, inspector, status bar, pickers) | Done |
| 3b | Review, insert, layout (comments, suggestions, versions, tables, equations, ruler, page setup, print) | Done |
| 3c | Collaboration, files, mobile editing, extras | Done |
| 4ab | Social: navigation, posts, profiles, stories, reels/live, messaging, comments | Done, approved |
| 4c | Call controls and call screens (incoming, voice, video, group), return-to-call bar, call history; 3D showpieces (glass tab bar, reaction burst, 3D profile card) | Done, approved |
| **5a** | **Commerce: browse and buy (`@lib/commerce`): money/markets, prices, product cards, Add ⇄ stepper, fly-to-cart, cart button, mini cart, ETA/delivery header, search with suggestions, categories, filter bar and sheet, swatches, sizes, PIN check, coupons, trust chips, buy bar** | Done, approved |
| **5b** | **Cart and checkout: bag rows (swipe), free-delivery progress, price details, coupon, steps, addresses + form, delivery slots, payment methods, UPI, card form, place-order bar, confirmation, tracker, order cards, returns** | Done, approved |
| **5c** | **Loyalty and extras: coins, wallet, buy again, wishlists, save-to-list, compare table, store picker, scanner, reviews, quote card, appointments; 3D: `ProductSpin3D`, `GlassCard3D`, `CartDrop3D`** | Done, approved |
| **6a** | **Dating (`@lib/dating`, `lkd-`): swipe deck, action row, deck card, full profile (like a photo/prompt + comment or rose), voice intro, match %, active, lifestyle facts, interest chips, couples/groups, preferences sheet, modes** | Done, approved |
| **6b** | **Dating: likes-you grid (locked/unlocked), match celebration, expiry avatars, matches list (sort, unmatch), icebreaker/note sheet, daily picks, crossed paths timeline + map, nearby grid with taps and favourites** | Done, approved |
| **6c** | **Dating: photo grid (drag + menu reorder), prompt editor, completeness ring, report flow, share my date, safety toolkit, selfie verification, mood, rating feedback, boost timer, plan cards; 3D: deck depth (CSS 3D), `ActionDiscs3D`, `MatchBurst3D`** | Done, approved |
| **2.0** | **Gallery v2** (Untitled-style grouped sidebar, overview pages, code-split `pnpm gallery`, view transitions and morphs) and the **motion layer** in `@lib/react`: `Reveal`, `Stagger`, `useViewTransition`, `useScrollSpy` | Done, approved |
| **2.0.1** | **Charts for CacheFlow:** grouped `BarChart` (`series`, lit column, list callout, legend, stable `id`s so new bars grow in and others slide), `DonutChart` (separated round-capped segments, minimum slot for tiny shares, hover/keys swap the centre to name, value and share), `AnimatedNumber` | Done, approved |
| 2.1 | Form basics: field/label/hint/error, text input, textarea, input with add-ons, select, combobox, multi-select, radio group, checkbox group, date and range pickers, time picker, OTP, phone, file upload, error summary, example form | **Next** |
| 2.2 | App shell and data: header and sidebar navigation, breadcrumbs, pagination, data table, accordion, alerts, empty states, skeletons, progress, tree view, more charts | Planned |
| 2.3 | Consistency audit: one naming scheme for props, merge duplicate avatars/badges/icons/sheets, spacing and type review | Planned |
| 2.4 | Motion and effects (calm by default): text animations, backgrounds, spotlight cards, floating dock, marquee, scroll reveals | Planned |
| 7a | Media (`@lib/media`, `lkm-`): mini player, now playing, queue, lyrics, output picker, sleep timer, video controls (real playback via a supplied media element) | After 2.4 |
| 7b | Media: hero rotator, rows, top 10, continue watching, title page, episodes, my list, remind me, rent/buy, profiles, pill tabs, mood tiles, downloads | Planned |
| 7c | Stores and games: app listing, Get progress, editorial card, charts, library grid/list, collections, download monitor, sign-in approval, devices, 2FA; 3D: cover flow, record disc, game shelf | Planned |

At the end of 4ab: 111/111 interaction checks in all three engines, 0 axe violations (light and dark), 122 components server-render on React 18 and 19 with no warnings, consumer app (React 19 + Tailwind v4) OK in all three engines.

4c: 92/92 interaction checks in Chromium, WebKit and Firefox (`calls_4c.py`), 0 axe violations light and dark across 19 open states (`a11y_4c.py`), 142 components server-render on React 19 with no warnings (from source; the packed React 18 run is still to do).

5a–5c (approved): `shop_5a.py` 67/67, `shop_5b.py` 64/64, `shop_5c.py` 61/61 (60 in WebKit/Firefox) in Chromium, WebKit and Firefox; `a11y_5.py all` 0 violations light and dark across the open states of all three sub-batches and all three currencies; 184 SSR cases (all commerce components in ₹, $ and €) render with no warnings; `pnpm build` OK. 4ab/4c suites re-run after the shared changes: 111/111, 92/92, axe 0.

6a (approved): `dating_6a.py` 61/61 in Chromium and WebKit, 60/60 in Firefox (the quick-flick check is skipped there: headless Firefox spaces synthetic moves ~150 ms apart); `a11y_6.py` 0 violations light and dark across 12 states; 193 SSR cases render; `pnpm build` OK; 4ab, 4c, 5b, 5c and batch 1–2 suites re-run green in Chromium, 5a in all three engines.

6b–6c (approved): `dating_6bc.py` 85/85 in Chromium and WebKit, 84/84 in Firefox (the long-press check is skipped there, same synthetic-timing reason as the flick); `dating_6a.py` still 61/61; `a11y_6.py` 0 violations light and dark across 32 states (it skips the preview's fake phone status bar, which is demo chrome); 216 SSR cases render; `pnpm build` OK; 4c and 5c re-run after moving `useTextures` into `shared.tsx`.

### 2.0.1 notes

- Checks: grouped bars, donut and animated number 27/27 in Chromium, WebKit and Firefox; axe 0 light and dark (focused states included); `components_2.py` 72/72 after the `BarChart` change; all three render on the server with no warnings.
- `BarChart` without `series` is unchanged (same callout, keys, table). Bars now animate `x` too, so data with `id`s slides instead of jumping.
- `DonutChart` gives every non-zero part a minimum arc (gap + a little) so a tiny share shows as its own dot; shares, the centre and the table use the real values. Dimmed legend rows dim only the swatch (dimmed text failed 4.5:1).
- Consumers importing components one by one (not through `index.ts`) must import `@lib/core/styles.css` first, or `.lk-glass { position: relative }` lands after component rules (seen with the tab-scroll arrow).

### 6b–6c notes

- **Sheets from inside scrolling content** use `InFrame` (exported) to portal into the nearest `[data-lks-bounds]`; `MatchCelebration` does the same and only starts its focus trap once the host exists.
- **Rows that are one button** (likes tiles, matches, new-match faces) hide their visible text from the accessibility tree and carry one full sentence instead, so nothing is read twice ("Robin, 29 and Sky, 31. Robin: Sunday works!… 2 unread. Your turn.").
- **Times:** `useNow`, `timeAgo`/`timeAgoSpoken`, `timeLeft`/`timeLeftSpoken`, `clock` in `utils.ts`. Countdowns are `role="timer"` with `aria-live="off"`; starts/ends are announced separately.
- **Modals inside the package:** `useModalFocus` (focus in, trap Tab, Esc, focus back).
- **Field focus after a sheet opens** retries once (80 ms and 320 ms) because WebKit focuses the sheet later than Chromium.
- **PhotoGrid** reorders by drag (nearest slot under the pointer) or its menu; the next empty slot is the only file input (other empty slots are decorative), badges sit outside the button so the name matches the visible text rule.
- **Live headings:** put `role="alert"`/`"status"` on a wrapper, not on an `h2` (axe `aria-allowed-role`).
- **3D:** `ActionDiscs3D` measures `[data-kind]` buttons in its children and draws discs under them; `@lib/dating`'s CSS hides the CSS disc faces when `.lk-discs[data-mode="3d"]`. `MatchBurst3D` renders on demand only for the 3 s of the burst. The deck's "depth" is CSS 3D (rotateY/X + sheen), off with Reduced Motion. `useTextures` now lives in `showpieces/shared.tsx`.

### 6a notes

- **Profiles are never single-person by type:** `DatingProfile.members[]` (1 = single, 2+ = couple/group). Use `profileName` ("Robin & Sky"), `profileAges` ("29 · 31") and `profileSpoken` ("Robin, 29 and Sky, 31"). Member `photo` drives the little face stack.
- **SwipeDeck is generic** (`items`, `renderCard`, `onDecision`, `getLabel`). The parent owns the list; remove the item in `onDecision`. `deckRef.swipe(d)` drives it from the action row. Undo: put the item back first and pass `returning={id, from, n}` so it flies back in from the side it left.
- **Drag physics:** tilt and stamps come from CSS variables set during the drag (no re-render per move). A decision is past 28% of the width (22% of the height for up), or a flick (> 0.6 px/ms measured over the last ~120 ms of movement, ignored if the finger rested). The decided card is drawn as a short-lived "ghost" so the next card is usable immediately.
- **Gotcha:** `calc(<length> * <angle>)` is invalid and silently kills the whole `transform`. Pass rotation as a unitless variable and multiply by `1deg`.
- **Gotcha:** after a drag, the browser may not fire a click; clear the "swallow the next click" flag on a timer or it eats the next real tap.
- **Contained sheets inside a scrolling card** (profile → like composer, ⋯ menu) are portalled to the nearest `[data-lks-bounds]` so they size to the frame, not the tall card (`useBoundsHost`).
- **Accessibility choices:** deck is a focusable region with ←/→/↑ and a hint; each decision is announced with the next name; lower cards are `aria-hidden` + `inert` (`inertAttr()` works on React 18 and 19); the action row is a toolbar with one Tab stop; locked items stay focusable and explain; chips at their limit say why; locked filters are named by their visible text with a "Needs Plus" description.
- **RangeSlider moved to `@lib/react`** (classes `lk-range*`, optional `accent`); `@lib/commerce` re-exports it, so existing imports keep working.
- Generic "adult" pieces per the plan: `InterestChips` with `max` covers desires/tribes/kink grids; single-choice chips (role picker) use the same `.lkd-chip` styles with radios. Preview labels are neutral.

### Batch 6–7 plan (from the owner's dating and entertainment inventories, Dec 2026)

- Order: dating (6a → 6c), then media (7a → 7c). Two packages: `@lib/dating`, `@lib/media`.
- Players do **real playback**: controls drive an `HTMLMediaElement` the app passes in; the preview uses generated audio/video. No DRM or streaming service.
- Adult-oriented pieces (kink grid, private albums, tribes) are built as **generic** components (chip grid with a pick limit, per-person locked album, role picker) and shown with **neutral demo labels**.
- No real logos, brand names or trademarked shapes; accents are parameters.
- Same rules as before: DOM for anything interactive, 3D only for showpieces with fallbacks; no `react-spring` (use motion and our springs). Reuse social (reels, stories, live, comments, calls), commerce (scanner, ratings, wishlists, range slider) and the 4c glass tab bar.
- Follow Apple's current (iOS 26, "Liquid Glass") look; the inventory's "iOS 19" is outdated.

### 5 notes

- **Money is integer minor units** (`money(12.5, "EUR")` → 1250). Currency picks the market: INR → IN (en-IN, “MRP”, “Inclusive of all taxes”, PIN), EUR → EU (de-DE, “Was”, “Incl. VAT”, postcode), USD → US (en-US, “List price”, “Tax calculated at checkout”, ZIP, miles). `ShopProvider` sets it; `useShop()` gives `format`, `number`, `text`, `market`. Discounts round down so we never over-claim.
- **The preview prices products per market** (₹3,499 / $89.99 / €79.95), not by FX conversion, because converted prices look fake.
- **Checkout is UI only.** No payment is taken or stored. Card checks (Luhn, brand, expiry, CVV length) and UPI ID format are client-side helpers; pass the details to your payment provider’s own fields in production (PCI).
- **Reduced Motion in-app setting is React state, not a DOM flag.** Commerce animations read `useReducedMotion()` and set `data-still`; `flyToCart(from, to, { reduced })` takes it explicitly.
- **Forms:** errors appear on submit, are linked with `aria-describedby`, an error summary links to fields, and focus goes to the first invalid one. Form submit buttons stay enabled (a disabled button hides why).
- **3D showpieces (5c)** follow the 4c rules: DOM is the source of truth, on-demand frames, pause off-screen, context-loss fallback. ProductSpin3D momentum is capped to a quarter turn so a fling always lands one side over. CartDrop3D skips the fall with Reduced Motion.
- Small shared changes: tinted `Button` hover/press text now mixes toward `--lk-text` for 4.5:1 (`button.css`); `roundedRectShape` is exported from the showpieces `shared.tsx`.
- **CoinBalance animates** (decided after review): digits roll like an odometer (each digit a CSS-drawn 0–9 strip, keyed from the right so 999 → 1,000 rolls cleanly), the coin turns once, and a “+40” / “−500” chip floats off. The visual number is `aria-hidden`; screen readers get only the final number. Reduced Motion: the number just changes.
- **Decided to keep in `@lib/commerce` for now:** the pill radios and `.lkc-field*` form styles. Only commerce uses them; move them into `@lib/react` when a second package needs them, not before.
- **Preview art stays generated SVG** (no photo licensing or downloads).
- **axe and animated text:** `a11y_5.py` skips search-hint words that are mid-fade (opacity < 1) at the moment of the audit; the resting word is still checked.

### 4c notes

- **Calls are UI only.** No signalling or WebRTC inside the library. Every screen takes optional `MediaStream`s (`remoteStream`, `localStream`, per-participant `stream`); `useAudioLevel(stream)` drives the speaking ring. The preview uses generated "camera" scenes and an opt-in "Use my camera / microphone".
- **Call screens are dark by design** (like iOS); action sheets opened from them switch to dark tokens.
- **Keyboard on video calls:** M mute, V camera, ← → across the controls, arrow keys move the picture-in-picture. Controls auto-hide after 4 s except while a control has keyboard focus.
- **Glass tab bar (after review):** Apple-style, not jelly: thin bevelled capsules (`glassCapsuleGeometry`), frosted smoked bar, lighter frosted selection that lifts into a clear lens only while dragged. Drag anywhere on the bar to move the selection; release snaps to the nearest tab (works in the CSS fallback too).
- **Profile card faces are unlit** (`MeshBasicMaterial`, no tone mapping) so text contrast is exactly what's drawn on every GPU; the only gloss is a faint additive sheen. Lit/emissive faces washed out on real GPUs.
- **3D showpieces keep the DOM as the source of truth:** buttons/text are real DOM laid over (or under) the canvas; WebGL off, Reduce Transparency (glass bar), Reduce Motion (card, burst) or a lost context fall back to CSS. Reflections use a generated studio environment (no HDR download).
- **Gotcha:** class names must be unique across the package: `.lks-voice` is the voice-note bubble, so the voice-call screen is `.lks-acall`.
- **Gotcha:** canvases that overhang their box (card tilt room, burst spread) must be `pointer-events: none` all the way down, or they swallow clicks on nearby buttons.
- Small changes to 4ab pieces: `ActionSheetAction.checked` (tick + `aria-current`), inactive `FeedTabs` text raised to 64% for 4.5:1, new icons (bluetooth, cameraFlip, keypad, callIn/Out/Missed, collapse, info, speaker, hand, flip).

## Later

- Test on real phones (iOS Safari, mid-range Android).
- README notes per package; maybe move general-purpose pieces (e.g. `SearchField`, `ActionSheet`) from `@lib/social` into `@lib/react`.
- A Tiptap adapter for the editor kit.
- Publish to npm (decide the package scope/name first).
