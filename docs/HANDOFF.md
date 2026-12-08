# Handoff notes

Read this first when picking the project up in a new chat or as a new contributor.

## Working agreement

- **Flow for every batch:** list the elements → build → send an HTML preview (`apps/preview/dist/index.html`, one self-contained file) → owner approves → only then commit and push.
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

At the end of 4ab: 111/111 interaction checks in all three engines, 0 axe violations (light and dark), 122 components server-render on React 18 and 19 with no warnings, consumer app (React 19 + Tailwind v4) OK in all three engines.

4c: 92/92 interaction checks in Chromium, WebKit and Firefox (`calls_4c.py`), 0 axe violations light and dark across 19 open states (`a11y_4c.py`), 142 components server-render on React 19 with no warnings (from source; the packed React 18 run is still to do).

5a–5c (approved): `shop_5a.py` 67/67, `shop_5b.py` 64/64, `shop_5c.py` 61/61 (60 in WebKit/Firefox) in Chromium, WebKit and Firefox; `a11y_5.py all` 0 violations light and dark across the open states of all three sub-batches and all three currencies; 184 SSR cases (all commerce components in ₹, $ and €) render with no warnings; `pnpm build` OK. 4ab/4c suites re-run after the shared changes: 111/111, 92/92, axe 0.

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
