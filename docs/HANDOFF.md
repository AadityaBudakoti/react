# Handoff notes

Read this first when picking the project up in a new chat or as a new contributor.

## Working agreement

- **Flow for every batch:** list the elements → build → send a preview (the gallery: `pnpm gallery`, zipped `apps/preview/dist-gallery`, plus the single-file `apps/preview/dist/index.html`) → owner approves → only then commit and push.
- **Commits and pushes are the owner's:** author and committer `Aaditya Budakoti <234888000+AadityaBudakoti@users.noreply.github.com>`, and no `Co-Authored-By` or other AI attribution lines in messages.
- **Every new component gets a gallery entry** (demo in `apps/preview/src/gallery/demos/<kit>.tsx`, metadata in `gallery/meta/<kit>.ts`).
- Be critical: think through edge cases (empty, huge numbers, long names, RTL, offline/failure, slow devices, keyboard-only, screen readers) and list them in the preview's "Edge cases handled" section.
- Demo content uses **generic made-up people and posts**. No real people or brands. People are always generated art; non-people scenes (products, food, places, lifestyle) are Pexels stock photos in the gallery build (see "Photos" below), generated art everywhere else.
- **No emoji dataset.** A handful of hard-coded system emoji glyphs (reaction sets, quick reactions) is fine.
- **Icons are all original.** No brand look-alikes; we have our own verified badge.

## Name

The kit is **aadi ui**, always written in lowercase (renamed from the working name "LK UI" on 2026-12-12). Packages are `@aadi-ui/*` (formerly `@aadi-ui/*`). The CSS prefix stays `lk-` / `--lk-*` (and `lks-`, `lkc-`, `lkd-`, `lkm-`): it's internal, never shown, and renaming it would touch thousands of lines for no user-visible gain. Before publishing, register the `@aadi-ui` org on npm.

Symbol: the glass "a" (concept D, chosen 2026-12-12): a frosted lens resting on a solid stem, on a teal→blue→indigo tile. Files: `docs/brand/aadi-ui-symbol.svg` (full colour) and `docs/brand/aadi-ui-mono.svg` (one colour, `currentColor`). The gallery header and favicon use the same drawing.

## Design rules

- **Apple aesthetic throughout** (iPhone / iOS for social): system font stack, frosted glass bars and sheets, springy motion, 44 px touch targets, large titles, action sheets.
- **Magnetic hover only with a fine pointer.** On touch: iOS press-scale + dim instead.
- **Trails only where they carry meaning:** double-tap heart, like particles, reaction-picker scrub, swipe-to-reply rubber band, typing dots / voice waveform, save-to-tab arc (`flyTo`), live floating hearts.
- **Haptics:** `haptic(kind)` → `navigator.vibrate` on Android, no-op on iOS web, `setHapticBridge()` for native shells.
- **Performance (mid-range Android):** animate `transform` and `opacity` only, `content-visibility` for feed items, lazy images with fixed aspect ratios, blur has a solid fallback.
- **Accessibility:** Reduce Motion and Reduce Transparency respected; every gesture has a button or keyboard alternative; compact counts on screen ("12.8K") but read in full by screen readers ("12,844 likes"); text colours meet 4.5:1 (use `--lks-blue-text`, `--lks-red-text` etc. for text, the bright system colours only for fills).

## Conventions (from 2.3)

Every new component (2.1, 2.2, 2.4 and later) follows these. Old components were brought in line in 2.3; where a name changed, the old one still works as a `@deprecated` alias (editors strike it through), so nothing that uses the kit breaks.

**Props**

- **Value-like controls** (pickers, fields, sliders, chips, segmented, steppers): `value` / `defaultValue` (if uncontrolled is supported) / `onValueChange(next)`. Never `onChange` with a value: `onChange` is the DOM event name.
- **Domain state that isn't "the value"** is named for what it is, with the callback matching the prop: `state` → `onStateChange` (FollowButton), `photos` → `onPhotosChange`, `widths` → `onWidthsChange`, `crop` → `onCropChange`, `liked` → `onLikeChange`. One prop, one `on<Prop>Change`.
- **Overlays** (dialogs, sheets, popovers, menus, viewers, full-screen celebrations): `open` / `defaultOpen` / `onOpenChange(open)`. They call `onOpenChange(false)` on close button, Escape and backdrop. No `onClose`.
- **Binary controls**: `checked` / `defaultChecked` / `onCheckedChange` (Switch, Checkbox). **Toggle buttons**: `pressed` / `defaultPressed` / `onPressedChange` (Radix's name for the same thing).
- **Single-action buttons** take `onClick`. `onPress` is only the gesture primitive (`Pressable`).
- **Other callbacks** are present-tense `on` + verb or `on` + noun + verb: `onSelect`, `onSegmentView`, `onLockedPress`, `onUnavailablePress`. No past tense (`onSeen`, `onLocked`, `onClosed`).
- `disabled` (never `isDisabled`); `className` on every component that renders DOM (on the root; on the panel for menus/dialogs/sheets); `style` only where the root is meant to be positioned.
- **Size**: `size: "sm" | "md" | "lg"` for controls (a subset is fine). A **number** `size` means a diameter in px and is only for round or square things (avatars, icons, round call buttons, badges). Text-box width in characters is `width` (NumberField), not `size`.
- **Colour**: `tone` picks one of the named tones (`blue`, `green`, … — the `--lk-{tone}-*` tokens). `accent` / `color` take any CSS colour (brand colours, presence colours). Surface treatments are `variant` (`"glass" | "plain"`, `"labels" | "compact"`), never `tone`.
- **Names for assistive tech**: components that render their own markup take `label` (visible label, or the accessible name when there is no visible text, e.g. icon-only buttons). Thin wrappers around one DOM container (Toolbar, ToolbarToggleGroup, SegmentedControl, FeedTabs, ToggleRow) take the native `aria-label`. A component never needs both, except NumberField (`label` visible, `aria-label` when hidden).
- Locale-sensitive components take `locale`; time-sensitive ones take `now` (ms) so tests and previews are stable; sheets that can live inside a phone frame take `contained`.
- **Types**: export `XxxProps` for every component (`interface`, not an inline type literal) and give every prop a one-line JSDoc: the gallery's props tables print it. Deprecated props get `Old name for \`x\`; still works.` plus `@deprecated Use \`x\`.`

**Visual tokens** (all in `@aadi-ui/core/styles.css`; use them, don't hard-code)

- Radii: `--lk-radius-2xs` 4 · `xs` 7 · `sm` 10 · `md` 14 · `card` 18 · `lg` 22 · `xl` 30 · `pill`. Anything whose height is twice its radius is a pill: use `--lk-radius-pill`. Hairline marks (1–2 px) and `50%` circles stay as they are.
- Focus: `outline: var(--lk-focus-width) solid var(--lk-focus); outline-offset: var(--lk-focus-offset)` (3 px / 2 px), or `.lk-focusable`. On dark media (call screens, chat bubbles) the colour may be `#fff` or `currentColor`, the width stays the token.
- Disabled: `opacity: var(--lk-disabled-opacity)` (0.4). Disabled text in menus/tabs/segments uses `--lk-text-tertiary`.
- Text: `--lk-text`, `--lk-text-secondary` (4.5:1) for any readable text including placeholders, hints and empty states; `--lk-text-tertiary` only for disabled text and decoration.
- Glass bars and sheets: `.lk-glass`, or `backdrop-filter: blur(var(--lk-glass-blur)) saturate(1.8)` (write the `-webkit-` line first). Smaller blurs (6–16 px) are for chips over photos and video.
- Touch targets: `--lk-touch-target` (44 px) minimum for anything tappable on touch.

**Shared helpers** (use these rather than writing new ones)

- `@aadi-ui/core`: `haptic`, `setHapticBridge`, `formatCount`, `fullCount`, `formatDuration`, `initialsOf`, `readableInk`, `prefersReducedMotion()` (OS setting or `data-lk-motion="reduce"` on `<html>`; for imperative code), `matchMediaSafe`, `subscribeMedia`.
- `@aadi-ui/react`: `useReducedMotion`, `useMedia`, `useControllableState`, `useIsoLayoutEffect` (never `useLayoutEffect` directly), `useNow` (SSR-safe clock, `null` before mount), `inertAttr`, `cx`.
- `@aadi-ui/social`, `@aadi-ui/commerce` and `@aadi-ui/dating` still export these under their old names (re-exports), so existing imports work.

## Code conventions

- pnpm workspace, TypeScript strict with `noUncheckedIndexedAccess`; path aliases `@aadi-ui/*` in `tsconfig.json` and `apps/preview/vite.config.ts`.
- All CSS inside `@layer lk`. Classes prefixed `lk-` (`lks-` in `@aadi-ui/social`, `lkc-` in `@aadi-ui/commerce`). Tokens are `--lk-*`; tones are `--lk-{colour}-tint / -on-tint / -fill / -on-fill`.
- Build with tsup (adds a `"use client"` banner). `sideEffects` is added only at pack time by `scripts/publish-fields.mjs` (in the workspace it would make bundlers drop CSS imports).
- Use `useIsoLayoutEffect` (from `@aadi-ui/react`) instead of `useLayoutEffect` so server rendering doesn't warn.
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
| **5a** | **Commerce: browse and buy (`@aadi-ui/commerce`): money/markets, prices, product cards, Add ⇄ stepper, fly-to-cart, cart button, mini cart, ETA/delivery header, search with suggestions, categories, filter bar and sheet, swatches, sizes, PIN check, coupons, trust chips, buy bar** | Done, approved |
| **5b** | **Cart and checkout: bag rows (swipe), free-delivery progress, price details, coupon, steps, addresses + form, delivery slots, payment methods, UPI, card form, place-order bar, confirmation, tracker, order cards, returns** | Done, approved |
| **5c** | **Loyalty and extras: coins, wallet, buy again, wishlists, save-to-list, compare table, store picker, scanner, reviews, quote card, appointments; 3D: `ProductSpin3D`, `GlassCard3D`, `CartDrop3D`** | Done, approved |
| **6a** | **Dating (`@aadi-ui/dating`, `lkd-`): swipe deck, action row, deck card, full profile (like a photo/prompt + comment or rose), voice intro, match %, active, lifestyle facts, interest chips, couples/groups, preferences sheet, modes** | Done, approved |
| **6b** | **Dating: likes-you grid (locked/unlocked), match celebration, expiry avatars, matches list (sort, unmatch), icebreaker/note sheet, daily picks, crossed paths timeline + map, nearby grid with taps and favourites** | Done, approved |
| **6c** | **Dating: photo grid (drag + menu reorder), prompt editor, completeness ring, report flow, share my date, safety toolkit, selfie verification, mood, rating feedback, boost timer, plan cards; 3D: deck depth (CSS 3D), `ActionDiscs3D`, `MatchBurst3D`** | Done, approved |
| **2.0** | **Gallery v2** (Untitled-style grouped sidebar, overview pages, code-split `pnpm gallery`, view transitions and morphs) and the **motion layer** in `@aadi-ui/react`: `Reveal`, `Stagger`, `useViewTransition`, `useScrollSpy` | Done, approved |
| **2.0.1** | **Charts for CacheFlow:** grouped `BarChart` (`series`, lit column, list callout, legend, stable `id`s so new bars grow in and others slide), `DonutChart` (separated round-capped segments, minimum slot for tiny shares, hover/keys swap the centre to name, value and share; 2.2's donut was folded into it as options: `variant="pie"`, `minShare`/`maxSlices`/`otherLabel`, `locale`, `value`/`onValueChange` by id), `AnimatedNumber` | Done, approved |
| **2.0.2** | **Treemap for CacheFlow’s Space map:** zoomable squarified `Treemap` (`path`/`onPathChange`, `selected`/`onSelectedChange`, `depth` 1–2 with folders drawn inside folders, one-folder chains shown as “Users › you”, “N smaller items” tile, `categories` colours + legend that picks one out, details strip with `renderDetail`, breadcrumb and Up, RTL) | Done, approved |
| **2.1** | **Form basics: field/label/hint/error, text input, textarea, input with add-ons, select, combobox, multi-select, radio group, checkbox group, date and range pickers, time picker, OTP, phone, file upload, error summary, example form** | Done, approved |
| **2.2** | **App shell and data: header and sidebar navigation, breadcrumbs, pagination, data table, accordion, alerts, empty states, skeletons, progress, tree view, more charts** | Done, approved |
| **2.3** | **Consistency audit: one prop naming scheme (old names kept as deprecated aliases), shared helpers moved down to `@aadi-ui/core`/`@aadi-ui/react`, radius/focus/disabled/glass tokens, bug fixes, JSDoc on every prop, `XxxProps` for every component** | Done, approved |
| **2.4** | **Motion and effects (calm by default): text animations, backgrounds, spotlight cards, floating dock, marquee, scroll reveals** | Done, approved |
| **7a** | **Media (`@aadi-ui/media`, `lkm-`): media controller and queue model, mini player, Now Playing, scrubber, queue, lyrics, output picker, sleep timer, video controls, track rows, album header, equalizer bars (real playback via a supplied media element)** | Done, approved |
| **7b** | **Media: streaming browse (TV/Netflix style): hero rotator with muted trailer, content rows (poster, landscape, square, hover/focus preview card), Top 10, continue watching, coming soon, title page (page or morphing modal), episodes, My List, Remind me, rating, maturity and quality badges, rent/buy, profile picker with PIN, category bar, mood tiles, downloads, search, next-episode countdown, “still watching?”, generated art; Streaming app showcase** | Done, approved |
| **7c** | **Media: stores and games (`store/`, `library/`, `account/`): Get button (all states), app listing (screenshots + lightbox, What’s New, ratings & reviews + write-review sheet, privacy labels, IAP, related shelves), Today cards (morphing story), top charts, store search, collections; game library (500 games, virtualised grid/list, sort, filters, search, recent shelf), library collections (incl. dynamic), game page, download monitor; sign-in approval, devices, two-factor setup; 3D: `CoverFlow3D`, `RecordDisc3D`, `GameShelf3D`; Store & games showcase** | Done, awaiting review (phase 7 complete pending review) |
| Photos | Pexels stock photos for the non-people demo art in the gallery build (shop products and categories, social posts/grid/reels/stories, dating things), credits file and Docs section; single-file preview keeps generated art | Done, approved |
| **8a** | **Icons (`@aadi-ui/icons`): 294 glyphs in 15 groups (100+ new, incl. civic India, payments, travel, health, weather), outline/duotone/filled, three weights, 15 animated icons, `icon()` for custom ones** | Done, approved |
| **8b** | **Action buttons: `HoldButton`, `SlideToConfirm`, `StatusButton`, `DownloadButton`, `SplitButton`, `ButtonGroup`, `FloatingActions`, `ScrollToTop`, `ThemeToggle`, `ProviderButton`, `VoiceButton`, `PeelReveal`** | Done, approved |
| **8c** | **Shaders (`@aadi-ui/shaders`): 6 backgrounds, 5 image effects, `ShaderCanvas` / `ShaderSurface`** | Done, approved |
| **8d** | **General: `ResizablePanels`, `ScrollArea`, `HoverCard`, `KanbanBoard`, `SortableList`, `Heatmap`, `CalendarHeatmap`, `Gauge`, `RadarChart`, `ScatterChart`, `ActivityRings`, `EventCalendar`, `Gantt`, `Tour`, `OnboardingChecklist`, `PricingTable`, `CookieBanner`, `QRCode`, `SignaturePad`** | Done, approved |
| **9** | **Civic (`@aadi-ui/civic`, `lkv-`): `CivicProvider` + `LanguageSwitch` (English, Hindi, or your own text), `ComplaintForm`, `CategoryPicker`, `EvidencePhotos`, `LocationField`, `SimilarReports`, `ComplaintReceipt`, `ComplaintTracker`, `ResolutionReview`, `ComplaintCard`, `Deadline`, `WardMap`, `OfficerCard`, `PublicNotice`, `ServiceGuide`, `HelplineList`, sample ward portal** | Done, approved |
| **10** | **3D set: `Globe3D`, `PinMap3D`, `Dice3D`, `CoinFlip3D` (`@aadi-ui/react-three`), `ImageRing` (`@aadi-ui/react`, plain CSS 3D)** | Done, committed |
| **11** | **Landing pages (`@aadi-ui/landing`, `lkl-`): `LandingHeader`, `Hero`, `SectionHeading`, `LogoStrip`, `FeatureRows`, `FeatureTabs`, `HowItWorks`, `BeforeAfter`, `VideoEmbed`, `StatBand`, `Testimonials`, `TeamGrid`, `PlanCompare`, `PriceEstimator`, `SignupForm`, `Countdown`, `CallToAction`, `StickyCta`, `SiteFooter`, two full sample pages** | Done, committed |
| **12** | **Health (`@aadi-ui/health`, `lkh-`), English and Hindi: `HealthProvider`, `FamilySwitcher`, `ViewingBar`, `PatientBanner`, `EmergencyCard`, `MedicineToday`, `AsNeeded`, `Prescription`, `ReadingEntry`, `ReadingTrend`, `LabReport`, `RecordTimeline`, `VaccineList`, `ShareRecords`, `AccessList`, `AbhaField`, and a sample family app** | Done, committed |
| **13** | **AI (`@aadi-ui/ai`, `lkai-`): `AiProvider`, `AiText`, `AiConversation`, `AiMessage`, `AiComposer`, `AiStarters`, `AiThinking`, `AiToolCall`, `AiApproval`, `AiQuestion`, `AiPlan`, `AiSources`, `AiChanges`, `AiUsage`, `AiOrb`, and a sample assistant** | Done, committed |
| Later | Packs: health, AI | **Next** |
| Later | Real-device pass (iOS Safari, mid-range Android) and the packed React 18 SSR run across batches 4c–7c | **Next** |

At the end of 4ab: 111/111 interaction checks in all three engines, 0 axe violations (light and dark), 122 components server-render on React 18 and 19 with no warnings, consumer app (React 19 + Tailwind v4) OK in all three engines.

4c: 92/92 interaction checks in Chromium, WebKit and Firefox (`calls_4c.py`), 0 axe violations light and dark across 19 open states (`a11y_4c.py`), 142 components server-render on React 19 with no warnings (from source; the packed React 18 run is still to do).

5a–5c (approved): `shop_5a.py` 67/67, `shop_5b.py` 64/64, `shop_5c.py` 61/61 (60 in WebKit/Firefox) in Chromium, WebKit and Firefox; `a11y_5.py all` 0 violations light and dark across the open states of all three sub-batches and all three currencies; 184 SSR cases (all commerce components in ₹, $ and €) render with no warnings; `pnpm build` OK. 4ab/4c suites re-run after the shared changes: 111/111, 92/92, axe 0.

6a (approved): `dating_6a.py` 61/61 in Chromium and WebKit, 60/60 in Firefox (the quick-flick check is skipped there: headless Firefox spaces synthetic moves ~150 ms apart); `a11y_6.py` 0 violations light and dark across 12 states; 193 SSR cases render; `pnpm build` OK; 4ab, 4c, 5b, 5c and batch 1–2 suites re-run green in Chromium, 5a in all three engines.

6b–6c (approved): `dating_6bc.py` 85/85 in Chromium and WebKit, 84/84 in Firefox (the long-press check is skipped there, same synthetic-timing reason as the flick); `dating_6a.py` still 61/61; `a11y_6.py` 0 violations light and dark across 32 states (it skips the preview's fake phone status bar, which is demo chrome); 216 SSR cases render; `pnpm build` OK; 4c and 5c re-run after moving `useTextures` into `shared.tsx`.

7a: `media_7a.py` 123/123 in Chromium, WebKit and Firefox (no skips); `a11y_7a.py` 0 violations light and dark across 13 pages and 22 open states; `ssr_7a.mjs` 43 cases render from source with no warnings; `pnpm build` OK; gallery smoke `bad: 0`; `components_2` 72/72, `social_4ab` 111/111, `dating_6bc` 85/85 in Chromium after the shared edits.

7b: `media_7b.py` 166/166 in Chromium (incl. 4 frame-cost checks), 162/162 in WebKit and Firefox (no skips); `a11y_7b.py` 0 violations light and dark across 19 pages and 40 open states; `ssr_7b.mjs` 50 cases render from source with no warnings; `pnpm build` OK; gallery smoke `bad: 0`; re-run after 7b: `media_7a` 123/123 (Chromium, WebKit), `a11y_7a` 0, `components_2` 72/72.

7c: `media_7c.py` 154/154 in Chromium (incl. 5 frame-cost checks), 149/149 in WebKit and Firefox (no skips); `a11y_7c.py` 0 violations light and dark across 18 pages and 64 open states; `ssr_7c.mjs` 52 cases render from source with no React warnings (Node prints a `THREE_CJS_DEPRECATED` notice when Vite loads `@aadi-ui/react-three` from source; not from our code); `pnpm build` OK; gallery smoke `bad: 0`. Re-run after 7c: `media_7a` 123/123, `media_7b` 166/166, `a11y_7a` 0, `a11y_7b` 0, `components_2` 72/72 (one dark-mode contrast flake on the first run, green on rerun; nothing in `@aadi-ui/react`/`@aadi-ui/core` changed), `dating_6bc` 85/85 (Chromium).

### Batch 13 notes

- **A reply is text from a stranger.** `md.ts` returns a plain tree, so there is no HTML to clean. Never add `dangerouslySetInnerHTML`. Links pass `safeHref`; pictures load by themselves only from `imageHosts`; `linkMismatch` names the real site.
- **Streaming:** `splitReply` cuts a reply where a block safely ends, so finished parts keep their DOM. `live` parsing hides half-arrived marks. `unit_13.mjs` checks every moment of a long reply, and hostile text for speed (keep every search linear: note the `none` set).
- **`AiApproval`** ignores yes for the first 700 ms and again whenever the details change. No always works. The server must hold the action and run exactly the details `onDecide` returns.
- **Stop and Send need different keys** in `AiComposer`. Without them React reuses the button, it becomes `type="submit"` mid-press, and pressing Stop sends the draft.
- **Not included:** maths, code colours, Mermaid, a model connection.
- **Verification:** `kit_13.py` 77/77 in WebKit, 78/78 in Chromium, 76/76 in Firefox (the count differs by what each engine can test); `--axe` 0; `unit_13.mjs` 134/134; `ssr_13.mjs` 59 cases on React 18 and 19. **Not run:** real phones, a real model, real Hindi or Japanese keyboards, a screen reader by ear.

### Batch 12 notes

- **It never judges health.** Ranges come from the lab, targets and limits from the prescriber, vaccine dates from the app. `VITALS.typo` in `rules.ts` only catches typing slips and is deliberately wide: a very ill person's reading must pass. Don't add a "normal" range.
- **Unknown is never shown as fine.** `allergies` left out means "Not recorded", `[]` means "No known allergies". A dose with an unreadable time stays on the list. An unmarked dose is "Not marked", never "missed".
- **`safeDose`** follows ISMP's advice (no trailing zero, a leading zero, units in full) and must never change an amount: `unit_12.mjs` checks 28,000 values. **`parsePattern`** refuses letter codes such as OD on purpose.
- **Blood pressure has two targets** (`high`, `high2`). One band over both numbers makes a high lower number look fine.
- **One person at a time:** key each person's screen by their id, so searches, marks and open questions don't carry over.
- **Consent is only the interface.** The server must enforce what's shared and when it ends.
- **Demo data is invented** (Examplol, Placebia, Example vaccine A). Keep real medicine names and schedules out of the gallery.
- **Verification:** `kit_12.py` 79/79 in Chromium, WebKit and Firefox; `--axe` 0 violations at 1300 and 390 px, light and dark, both languages; `unit_12.mjs` 47/47; `ssr_12.mjs` 60 cases on React 18 and 19. **Not run:** real phones, a screen reader by ear, review by a clinician or a native Hindi reader.

### Batch 11 notes

- **Nothing starts hidden.** No entrance effect may begin at `opacity: 0`: pictures ease in with CSS `animation-timeline: view()` where the browser has it, and are simply there where it doesn't. `ssr_11.mjs` fails if the server HTML hides anything.
- **Colour:** set `--lkl-accent`, `--lkl-on-accent` and `--lkl-link` (and `--lkl-panel` for tinted boxes) on a wrapper. The accent pair and the link colour each need 4.5:1; a bright accent like the sample's marigold needs a darker link colour in light mode.
- **Layouts follow their own width** (container queries), not the screen's. `PlanCompare` hides the other plans' cells below 640 px; group headings use one cell per plan, because a `colSpan` over hidden columns leaves an empty strip.
- **Prices** are worked out in paise in `rules.ts`. `priceFor` returns null past the last tier.
- **SignupForm** has a hidden field for bots. That and the checks in the browser are a convenience: validate on the server too, and confirm the address by email.
- **VideoEmbed** contacts YouTube only after play. The sample id is a public open film (Big Buck Bunny).
- **Verification:** `kit_11.py` 45/45 in Chromium, WebKit and Firefox; `--axe` 0 violations on every page at 1300 and 390 px, light and dark; `unit_11.mjs` 13/13; `ssr_11.mjs` 33 cases on React 18 and 19. **Not run:** real phones, a real mailing-list service.

### Batch 10 notes

- **One set of maths, two drawings:** `globe/geo.ts` and `pin-map/pmap-geo.ts` place the DOM buttons, the flat fallback and the WebGL scene, all with an orthographic view, so a button always sits exactly on its pin. Change the view in one place only.
- **Land dots:** `globe/land.ts` is generated by `scripts/gen-land.mjs` from Natural Earth (public domain). Land only: no national borders are read or drawn.
- **Dice and coin decide first, then animate** (`useToss`): the result is reported by a timer, not by the last frame, so it arrives in a hidden tab too. `fairInt` throws away biased leftovers. Flat dice show the result on the top face, like the 3D ones.
- **PinMap3D** tops are unlit so a shade is the same in both versions and on every GPU; only walls take light. Pins ignore depth, so none disappears behind a tall area. Tall areas can still hide low ones: the civic `WardMap` is the one for exact reading.
- **Gotchas:** `lk-ring` belongs to the progress ring (the image ring is `lk-imgring`). A label hidden with `visibility` drops out of its button's name; use `opacity`.
- **React 18:** the new files server-render on 18 and 19. The package as a whole needs `@react-three/fiber` 8 on React 18 and 9 on React 19; only 9 is installed and tested here.
- **Verification:** `kit_10.py` 62/62 in Chromium and WebKit, 36/36 in Firefox (no WebGL there, so only the flat versions); `--axe` 0 violations, both themes, with and without WebGL; `unit_10.mjs` 23/23; `ssr_10.mjs` 15 cases. **Not run:** a real GPU, real phones.

### Batch 9 notes

- **Edge cases first:** `docs/CIVIC-edge-cases.md` was written before the code and says, for each case, whether the component or the app using it handles it. Keep it up to date.
- **Text:** every label is in `packages/civic/src/strings.ts`, English and Hindi side by side; `unit_9.mjs` fails if Hindi misses a label or a `{value}`. The Hindi hasn't been read by a second native speaker.
- **Dates:** `lang.tsx` works everything out in one time zone (`Asia/Kolkata`). A plain "2026-12-29" is that calendar day everywhere. Hindi times say the part of the day.
- **Never filing twice:** `ComplaintForm` sends the same `clientId` on every try. The server must treat a repeated `clientId` as the same complaint.
- **Photos:** `cleanPhoto` redraws to JPEG on a canvas, which drops EXIF. If a file can't be decoded it's refused, never passed through.
- **Ward map:** plain SVG, GeoJSON in, equirectangular projection (fine for a city or district, not a country). Colour steps by rank. No map data, government symbols or phone numbers are included.
- **Tone tokens default to blue** at `:root`, so anything toned only sometimes needs a neutral rule for `:not([data-tone])` (see `civic.css`).
- **Verification:** `kit_9.py` 71/71 in Chromium, WebKit and Firefox; `--axe` 0 violations in both languages and themes, including every form step; `unit_9.mjs` 41/41; `ssr_9.mjs` 80 cases on React 18 and 19. Batch 8 was also run in WebKit (46/46), Firefox (44/44, no WebGL there so shader checks are skipped) and React 18. **Not run:** real phones, real GPS and cameras, screen readers by ear, and a street-map library through `renderMap`.

### Batch 8 notes

- **Icons:** all glyph data lives in `packages/icons/src/glyphs/`. The social, commerce, dating and media kits import their data from there (their own `Icon`, `ShopIcon`, `DatingIcon`, `MediaIcon` components and names are unchanged). After editing a glyph run `pnpm icons`, which rewrites `generated.tsx` (one tree-shakable component per glyph) and `set.ts`. The editor kit and the form controls keep their own 20 px sets (a different optical size). The gallery's props extractor lists only `Icon` and `AnimatedIcon`, so glyphs don't inflate the component count.
- **Shaders:** one hidden WebGL context (`SharedGL` in `engine.ts`) draws each surface and copies it into that surface's own 2D canvas. Uniforms are set by name from the program's active uniforms. `uDpr` turns CSS px into canvas px. Quality steps down after about half a second of slow frames.
- **Boards:** `boards/drag.ts` is shared by `SortableList` and `KanbanBoard`. A clone follows the pointer, the real item marks the slot, and the order reaches the caller once, on drop. On touch, dragging starts from the grip only.
- **QR:** own encoder (`product/qr.ts`, byte mode, versions 1–40), checked by decoding 33 codes at all four levels with zxing.
- **Gallery:** new sections Icons and Shaders; new categories Charts (the older charts moved there), Layout & boards, Scheduling. Hero text now says what the kit is and no longer claims "every edge case".
- **Fixed on the way:** 6 px sideways overflow of the gallery header on phones; hidden chart tables no longer widen the page (`div.lk-sr-only > table`).
- **Verification (Chromium; WebKit, Firefox and React 18 came with batch 9):** `kit_8.py` 46/46; `kit_8.py --axe` 0 violations, light and dark, across all 45 new pages; `ssr_8.mjs` 67 cases, 0 problems (React 19); re-run green: components_2 72/72, shell_22 99/99, treemap 46/46, social_4ab 111/111, calls_4c 92/92, shop_5a 67/67, shop_5b 64/64, dating_6a 61/61, dating_6bc 85/85, media_7a 123/123, media_7c 154/154. **Not run:** real phones, and the shaders on a real GPU (tested on a software renderer).
- **Release:** `@aadi-ui/icons` is a new dependency of social, commerce, dating and media, so publish everything together at a new version (0.2.0), not only the new packages.

### 7c notes

- **Where:** `packages/media/src/store/`, `library/`, `account/` (exported from the package index; CSS `store.css`, `library.css`, `account.css`, classes `lkm-`). 3D showpieces follow precedent and live in `@aadi-ui/react-three` (`showpieces/Media3D.tsx`, `media3d-scenes.tsx`, `media3d-layout.ts`, `media3d.css`); gallery entries in `meta/three.ts` with `area: "media"`. Preview data: `apps/preview/src/store-model.ts` (invented apps, games, studios, people, devices; demo-only codes), layout `store-demo.css`.
- **Lazy 3D:** `Media3D.tsx` imports no three.js. Each component is a DOM/CSS piece first (real buttons, names, keys) and `lazy()`-loads its scene chunk only when `useWebGL()` is true and the context isn’t lost; the scene draws behind the same buttons and flips `data-mode` to `3d` after its first frame. Frame loop `demand` (invalidated only while a spring moves or the record spins), `never` off screen / hidden tab, DPR capped (1.5 on low power), everything disposed. Textures load “loosely” (a broken image becomes a plain face instead of killing the scene). Covers/shelf share layout maths (`coverPose`, `cameraDistance`) between CSS 3D and WebGL so hit targets line up.
- **Get button:** controlled `state` (+ `progress`); width-stable via an invisible sizer with every label; name always carries state and %; polite announcements of transitions only; a price needs a second press (“Buy”, 5 s, Esc resets).
- **Library windowing:** `GameLibrary` scrolls inside its own box (give it a height), renders visible rows ± 2, re-renders only when the row range changes (cards are memoised on primitive props), keeps the focused card mounted, and does its own roving keys (arrows by position, Home/End, PgUp/PgDn) so End reaches game 500.
- **Contained overlays:** `InBounds` (exported) portals sheets, the lightbox and stories into the nearest `[data-lks-bounds]`, the dating/commerce convention. Gotcha: `container-type` makes an element a containing block, so overlays left inside a listing or card were trapped in it.
- **Gotcha:** a grid with an `auto` track grows to a scroller’s min-content (screenshot strip → 1,200 px page). Every vertical-stack grid here sets `grid-template-columns: minmax(0, 1fr)`.
- **Gotcha:** Radix menus hand focus back to their trigger on close; fields opened from a menu item (new/rename collection) re-focus after 60 and 240 ms.
- **Gotcha:** CSS `visibility: hidden` blocks focus; far cover-flow items fade with opacity instead so End can focus them before the spring arrives.
- **Perf:** library scroll (120 px/frame) has no long tasks; p95 ≈ 39 ms on the 2-core GPU-less box, almost all SVG rasterising of generated covers (without art it matches 7b’s rows at ~20 ms), so the suite’s bound is 50 ms. Real JPEG/WebP art decodes off the main thread.
- **Security screens are UI only:** labelled Demo; number matching (a wrong pick blocks), countdown is a silent `timer`; the QR-like square is decorative and says so; no map tiles.
- **Accent:** 7c surfaces set `--lkm-accent` to the system blue (7a players keep theirs); dialogs from 7c components get `className="lkm-7c"` for the same.
- Shared edits: new 3D files and two export lines in `@aadi-ui/react-three/src/index.ts`; new `MediaIcon` glyphs; gallery `meta/three.ts` + `demos/three.tsx` entries. Nothing changed in `@aadi-ui/core` or `@aadi-ui/react`.

### 7b notes

- **Where:** `packages/media/src/browse/` (exported from the package index; CSS in `browse.css`, classes `lkm-`). Preview data: `apps/preview/src/browse-model.ts` (invented titles, people and the “Lanternbox” wordmark), demo layout `browse-demo.css`.
- **Model:** `BrowseTitle` is plain data (only `id` and `title` required): art URLs (`poster`, `still`, `backdrop`, `square`, `logo`), `accent` for placeholders, `maturity` + `maturityReasons`, `badges` (plain text HD/4K/HDR/5.1/AD/CC), `runtime` or `seasons`, `label`, `releaseDate`. Lists that can change are id arrays with `onXxxChange(next, changed)` (`myList`, `reminders`).
- **Generated art:** `generatedArt({ seed, shape, title })` and `titleArt({ title })` build small SVG strings (8 scenes × 10 palettes, 2–5 KB) as data URLs: same bytes on the server and the client, offline, nothing embedded. Missing or broken art falls back to the title set in type on the accent colour.
- **Rows:** `useRove` (exported) gives one Tab stop per row/grid over `[data-rove]` items (←/→ mirrored in RTL, Home/End); ↑/↓ call `focusAdjacentRow`, which jumps to the nearest item in the previous/next `[data-lkm-row]` inside the nearest `[data-lkm-browse]` (hero buttons count as a row). Scrolling never re-renders: the arrows read `data-can-prev/next` written in a rAF. Items use `content-visibility: auto` with padding for the focus ring. The ⋯ menu and Remind bells are in the row’s arrow order (card, ⋯, next card).
- **Preview card:** rendered outside the scroller (absolute in the row section, which gets `z-index` while open), after 600 ms of hover with a fine pointer, or calmly (fade, no scale) on keyboard focus. It is `aria-hidden` with `tabindex=-1` buttons: the same actions are on the title page.
- **Morph:** cards and the hero backdrop have a motion `layoutId` per row (`morphId` prefix), handed to `TitleDetail` via `onSelect(t, { layoutId })`; undefined under Reduce Motion (instant).
- **Hero:** the current dot’s fill is a CSS animation; `animationend` advances, `animation-play-state` pauses (hover, focus inside, hidden tab, off screen, trailer playing, Pause button). The live region is `off` while rotating and `polite` when stopped. Trailers mount a muted `<video>` after `trailerDelay` and use the 7a controller for state; Reduce Motion turns off rotation and trailers.
- **Reuse:** `@aadi-ui/react` `DropdownMenu` (⋯, genres), `NativeSelect` (seasons), `Tabs`, `BottomSheet` (rent confirm), `SegmentedControl` (quality), `OTPInput` (PIN), `SearchInput`, `EmptyState`, `ProgressBar`, `Switch`, `formatBytes`, `useNow`; 7a `VideoControls`, `useMediaController`, `useMediaTick` in the player demos.
- **Gotcha:** `.lkm-row` was already 7a’s track row: shelves are `.lkm-shelf`.
- **Gotcha:** an `<img>` that is already decoded can be complete before an effect runs; `CardArt` keys its load state by `src` instead of resetting it in an effect (which left cached art invisible).
- **Gotcha:** a modal rendered through a portal only exists after mount; `TitleDetail` starts its focus trap once mounted (otherwise Esc and the trap attach to nothing).
- **Gotcha:** Firefox makes horizontal scrollers an extra Tab stop; the row scroller has `tabindex=-1`. WebKit leaves `content-visibility`-skipped cards out of `innerText` (tests read `textContent`).
- **Gotcha:** Radix triggers open on pointerdown or Enter, not `click()`; Shift+F10 on a continue card focuses its ⋯ and sends Enter.
- **No payment entry:** `RentBuy` only confirms; prices via `Intl` per locale, tax note per currency.
- Shared edits: the gallery’s Media kit blurb now mentions streaming browse; new icons in the package’s own `MediaIcon` set. Nothing changed in `@aadi-ui/core` or `@aadi-ui/react`.

### 7a notes

- **Architecture.** `MediaController` (one per `<audio>`/`<video>`, made by `useMediaController(elOrRef)`; every component's `media` prop takes an element, a ref or the controller) has three layers: commands (`play` resolves `false` instead of throwing, `seek`, `seekBy`, `setRate`, `setVolume`, `setMuted`, `retry`, `setFade`), a coarse snapshot for `useSyncExternalStore` (`paused`, `waiting`, `stalled`, `loading`, `error`, `blocked`, `duration`, `live`, `rate`, `volume`…; never the playhead) and `onTick`, a per-frame callback while playing (paused when the tab is hidden) that components use to write CSS variables and text nodes. So a playing track never re-renders a list (the Media controller demo has a render counter). `useMediaState(c, selector)` re-renders only on the selected value.
- **Queue model.** `playlistReducer` is pure; `usePlaylist` wraps it; `usePlayer` wires it to the element (sets `src`, plays only when asked: a tap, Next while playing, auto-advance), handles `ended` (repeat one restarts), Previous restarts after 3 s, and publishes Media Session metadata and handlers. Entries have their own `key`, so a song can be queued twice; user-queued entries (`queued`) stay ahead of the album when shuffle changes; shuffle off restores the source order.
- **Sleep timer fade** is `controller.setFade(gain)` on top of the user's volume, so sliders don't move and full volume comes back after the pause. iOS ignores `volume`: there it just pauses.
- **Artwork tint**: dominant colour from a 24×24 canvas sample, darkened (`deepen`) until even 76% white text passes 4.5:1. Cross-origin art without CORS taints the canvas; the fallback colour is used.
- **Gotcha:** WebKit fires `ended` (without `pause`) when you seek to the very end while paused; `usePlayer` only auto-advances when `pause` came right before `ended`, otherwise a paused user pressing End would start the next song.
- **Gotcha:** axe's `label-content-name-mismatch` flags rows whose name is an `aria-label` that differs from their (aria-hidden) visible text. Rows, the mini player and the sleep button carry their sentence as `lk-sr-only` text inside the button instead (the 6b pattern).
- **Gotcha:** `<input type=number min=1>` inside a form blocks `onSubmit` for out-of-range values (native validation): the custom sleep length form uses `noValidate` and its own error.
- **Gotcha:** headless engines don't apply the autoplay policy consistently (Chromium even with `--autoplay-policy=user-gesture-required`, WebKit at times). The e2e suite checks the "Tap to play" path with real refusal when it happens, otherwise by making the first `play()` reject with `NotAllowedError`.
- **Captions** are drawn by `VideoControls` from the element's text tracks (mode `hidden` + `cuechange`), so they sit above the bar and look the same in every engine. Menus are inside the player (not portalled) so they work in full screen.
- **Preview media:** audio is rendered with `OfflineAudioContext` into WAV blobs at load; the video is a 20 s clip from `scripts/make-media.mjs` (ffmpeg, committed in `apps/preview/src/media-assets/`, inlined in the single-file build); artwork is canvas PNGs; captions are `VTTCue`s added in script.
- Shared edits: `ember` gradient palette in `@aadi-ui/core`; Media kit section, area and palette in the gallery; `.g-doc__sec h2` no longer styles headings inside a live preview.

### 2.0.2 notes

- Checks: `treemap_202.py` 46/46 in Chromium, WebKit and Firefox; `a11y_202.py` 0 light and dark across 6 states (picked, legend pinned, opened, smaller items, empty); `consumer/ssr_202.mjs` 6 cases render with no warnings; `components_2.py` 72/72, `shell_22.py` 99/99 and `a11y_22.py` 0 after the shared `charts.css` change.
- Each tile is a wrapper (colour, position, nested tiles) holding a `.lk-treemap__hit` button with only the tile's own text, so the accessible name starts with exactly what's drawn (“Space Racer, 25.0 GB, folder, …”). Putting nested tiles inside the button failed axe's label-content-name-mismatch.
- Legend dimming fades the fill toward the page colour and keeps the text at full contrast (opacity failed 4.5:1).
- Arrow keys move by screen position, so they stay physical in RTL (the layout itself is mirrored).
- Zoom animates transforms only: the new layer grows out of the tile it came from (or the old one shrinks back into its tile). Data changes slide tiles with `x`/`y`; sizes jump.
- Only top-level tiles are in the tab order; nested ones are reached by opening their folder. Every child of the open folder is in the hidden table, including the ones gathered into “smaller items”.

### 2.0.1 notes

- Checks: grouped bars, donut and animated number 27/27 in Chromium, WebKit and Firefox; axe 0 light and dark (focused states included); `components_2.py` 72/72 after the `BarChart` change; all three render on the server with no warnings.
- `BarChart` without `series` is unchanged (same callout, keys, table). Bars now animate `x` too, so data with `id`s slides instead of jumping.
- `DonutChart` gives every non-zero part a minimum arc (gap + a little) so a tiny share shows as its own dot; shares, the centre and the table use the real values. Dimmed legend rows dim only the swatch (dimmed text failed 4.5:1).
- Consumers importing components one by one (not through `index.ts`) must import `@aadi-ui/core/styles.css` first, or `.lk-glass { position: relative }` lands after component rules (seen with the tab-scroll arrow).

### 6b–6c notes

- **Sheets from inside scrolling content** use `InFrame` (exported) to portal into the nearest `[data-lks-bounds]`; `MatchCelebration` does the same and only starts its focus trap once the host exists.
- **Rows that are one button** (likes tiles, matches, new-match faces) hide their visible text from the accessibility tree and carry one full sentence instead, so nothing is read twice ("Robin, 29 and Sky, 31. Robin: Sunday works!… 2 unread. Your turn.").
- **Times:** `useNow`, `timeAgo`/`timeAgoSpoken`, `timeLeft`/`timeLeftSpoken`, `clock` in `utils.ts`. Countdowns are `role="timer"` with `aria-live="off"`; starts/ends are announced separately.
- **Modals inside the package:** `useModalFocus` (focus in, trap Tab, Esc, focus back).
- **Field focus after a sheet opens** retries once (80 ms and 320 ms) because WebKit focuses the sheet later than Chromium.
- **PhotoGrid** reorders by drag (nearest slot under the pointer) or its menu; the next empty slot is the only file input (other empty slots are decorative), badges sit outside the button so the name matches the visible text rule.
- **Live headings:** put `role="alert"`/`"status"` on a wrapper, not on an `h2` (axe `aria-allowed-role`).
- **3D:** `ActionDiscs3D` measures `[data-kind]` buttons in its children and draws discs under them; `@aadi-ui/dating`'s CSS hides the CSS disc faces when `.lk-discs[data-mode="3d"]`. `MatchBurst3D` renders on demand only for the 3 s of the burst. The deck's "depth" is CSS 3D (rotateY/X + sheen), off with Reduced Motion. `useTextures` now lives in `showpieces/shared.tsx`.

### 6a notes

- **Profiles are never single-person by type:** `DatingProfile.members[]` (1 = single, 2+ = couple/group). Use `profileName` ("Robin & Sky"), `profileAges` ("29 · 31") and `profileSpoken` ("Robin, 29 and Sky, 31"). Member `photo` drives the little face stack.
- **SwipeDeck is generic** (`items`, `renderCard`, `onDecision`, `getLabel`). The parent owns the list; remove the item in `onDecision`. `deckRef.swipe(d)` drives it from the action row. Undo: put the item back first and pass `returning={id, from, n}` so it flies back in from the side it left.
- **Drag physics:** tilt and stamps come from CSS variables set during the drag (no re-render per move). A decision is past 28% of the width (22% of the height for up), or a flick (> 0.6 px/ms measured over the last ~120 ms of movement, ignored if the finger rested). The decided card is drawn as a short-lived "ghost" so the next card is usable immediately.
- **Gotcha:** `calc(<length> * <angle>)` is invalid and silently kills the whole `transform`. Pass rotation as a unitless variable and multiply by `1deg`.
- **Gotcha:** after a drag, the browser may not fire a click; clear the "swallow the next click" flag on a timer or it eats the next real tap.
- **Contained sheets inside a scrolling card** (profile → like composer, ⋯ menu) are portalled to the nearest `[data-lks-bounds]` so they size to the frame, not the tall card (`useBoundsHost`).
- **Accessibility choices:** deck is a focusable region with ←/→/↑ and a hint; each decision is announced with the next name; lower cards are `aria-hidden` + `inert` (`inertAttr()` works on React 18 and 19); the action row is a toolbar with one Tab stop; locked items stay focusable and explain; chips at their limit say why; locked filters are named by their visible text with a "Needs Plus" description.
- **RangeSlider moved to `@aadi-ui/react`** (classes `lk-range*`, optional `accent`); `@aadi-ui/commerce` re-exports it, so existing imports keep working.
- Generic "adult" pieces per the plan: `InterestChips` with `max` covers desires/tribes/kink grids; single-choice chips (role picker) use the same `.lkd-chip` styles with radios. Preview labels are neutral.

### Batch 6–7 plan (from the owner's dating and entertainment inventories, Dec 2026)

- Order: dating (6a → 6c), then media (7a → 7c). Two packages: `@aadi-ui/dating`, `@aadi-ui/media`.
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
- **Decided to keep in `@aadi-ui/commerce` for now:** the pill radios and `.lkc-field*` form styles. Only commerce uses them; move them into `@aadi-ui/react` when a second package needs them, not before.
- **Preview art:** generated SVG in the single-file preview; the gallery build shows Pexels photos for products and categories (Dec 2026, see "Photos"). The watch keeps its illustration (no unbranded smartwatch photo found).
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

### 2.3 audit log

Inventory: 284 exported components, 2,029 props. Before: 1,375 props had no description, 112 components had no `className` (93 that render DOM), 28 value controls used `onChange`, 7 overlays used `onClose`, 27 components had inline prop types with no exported `XxxProps`, radii used 50 different values, focus rings came in 2 px and 3 px.

**Prop renames** (45 across 41 components; the old name keeps working):

| Component | Package | Old | New |
| --- | --- | --- | --- |
| RangeSlider | react (re-exported by commerce) | `onChange` | `onValueChange` |
| NumberField | react | `size` (characters) | `width` |
| ReactionButton, SearchField, MessageComposer, AudioRouteSheet, AudioRouteButton | social | `onChange` | `onValueChange` |
| AudioRouteButton, CallControlButton | social | `tone` ("glass" / "plain") | `variant` |
| LikeButton, CallControlButton, CallActionButton | social | `onPress` | `onClick` |
| FollowButton | social | `onChange` | `onStateChange` |
| StoryViewer | social | `onClose` / `onSeen` | `onOpenChange` / `onSegmentView` |
| SwatchPicker, SizePicker, ShopSearch, AddressList, DeliverySlotPicker, PaymentMethodPicker, UpiField, CardForm, StorePicker, AppointmentPicker | commerce | `onChange` | `onValueChange` |
| FilterSheet | commerce | `values` / `onChange` | `value` / `onValueChange` |
| AddButton | commerce | `quantity` / `onQuantityChange` | `value` / `onValueChange` |
| CartLineItem | commerce | `onQtyChange` | `onQuantityChange` |
| Scanner | commerce | `onClose` | `onOpenChange` |
| InterestChips, DiscoveryFilters, ModeSwitch, PromptEditor, MoodPicker, PlanCards | dating | `onChange` | `onValueChange` |
| ActionRow, DiscoveryFilters | dating | `onLocked` | `onLockedPress` |
| PhotoGrid | dating | `onChange` | `onPhotosChange` |
| MatchCelebration | dating | `onClose` | `onOpenChange` |
| SlashMenu, FindReplaceBar | editor | `onClose` | `onOpenChange` |
| ColumnResizer | editor | `onChange` | `onWidthsChange` |
| CropOverlay | editor | `onChange` | `onCropChange` |

Additions: `className` on every DOM component (83 that lacked it), `DropdownMenu` `defaultOpen` and `className` (panel), `ContextMenu` `className`. Kept on purpose: `ProductCard`/`BuyAgainShelf` `quantity` + `onQuantityChange` (one field of a composite, not the card's value), `WishlistButton`/`PostCard` `saved` + `onSavedChange`/`onSaveChange` (domain state), `HeaderFooterBar` `onClose` (an action that leaves header editing, not an overlay), `VoiceCallScreen` `onClose` (the Close button after a call ends), `CallControlButton` `active` (call controls that are toggles say `aria-pressed` either way).

**Duplicates**

- Merged (old exports re-export the shared one): haptics and `formatCount`/`fullCount`/`formatDuration` (social → core); `useNow` (commerce → react; dating's own `useNow` now wraps it); `inertAttr` (dating → react); initials (social, editor, 3D profile card → `initialsOf` in core; social's "first two words" became "first and last word" like the editor's, so "Mary Ann Lee" is ML everywhere); `readableInk` (social → core); the 3D profile card's compact counts now use `formatCount` (it rounded 999,950 up to "1M"; social truncates to "999K"); raw `matchMedia(reduced-motion)` calls in social and commerce → `prefersReducedMotion()`.
- Already merged before 2.3: `VerifiedBadge` (dating re-exports social), `RangeSlider` (commerce re-exports react), icon sets (`ShopIcon` and `DatingIcon` extend social's `Icon` on the same 24 px grid and 1.8 stroke), sheets (commerce and dating sheets are all `BottomSheet` or social's `ActionSheet`).
- Not merged, and why:
  - **Avatars** (social `Avatar`, editor `Avatar`/`AvatarStack`, dating `MemberAvatars`/`ExpiryAvatar`): different data (`SocialPerson` with story rings and presence vs editor `Person` with a cursor-colour ring vs plain photo URLs) and deliberately different looks (solid colour vs tinted ring). They now share the initials and ink helpers. Note that `@aadi-ui/social` and `@aadi-ui/editor` both export a component called `Avatar`; import one per file or alias it.
  - **Count badges** (social `CountBadge`, commerce `CartButton` badge, glass tab bar badge, chat list badge): the cart badge springs and glows on add, the 3D tab bar badge is drawn over WebGL. Same 99+ cap and red fill; merging would change motion.
  - **Steppers** (react `NumberField`, commerce `AddButton`): a desktop number box with units vs a touch Add ⇄ − n + control; different jobs.
  - **Star ratings** (commerce `RatingStars` display, dating `RatingFeedback` input radios): read-only vs input.
  - **`ActionSheet`** stays in `@aadi-ui/social` for now: moving it to `@aadi-ui/react` means renaming its `lks-` classes, which the 4ab/4c/6 tests and apps key on. Do it with the media batch if a second non-social package needs it.
  - **Time formatting**: social `shortTime` ("5m", feed style) and dating `timeAgo` ("5 min ago", list style) are different outputs on purpose.

**Visual fixes**: radii snapped to the scale (pills became `--lk-radius-pill` so they stay pills); 2 px focus rings (commerce links and steps, editor colour cells and keyboard bar, social rich-text links, call notices) are now 3 px; commerce field focus used a 55–60% mix of the focus colour, now the token; disabled opacity was 0.35/0.38/0.4/0.45/0.5, now 0.4; bar blur was 20/22/24 px with 1.6 or 1.8 saturation, now `--lk-glass-blur` with 1.8; editor equation hint, footnote empty state and three placeholders used `--lk-text-tertiary` (~2.9:1), now secondary (4.5:1); the reaction-scrub label was 8 px, now 10 px; duplicated dark-theme lines removed from `@aadi-ui/core`.

**Bugs fixed**

- SSR: `Commerce3D`, `Dating3D` and `GlassTabBar3D` used `useLayoutEffect` directly (React 18 server-render warning).
- Focus: after renaming with Enter or Esc, `DocumentTitle` dropped focus to `<body>`; it now returns to the title.
- Broken images: social `Avatar` showed a broken-image icon when the photo failed; it falls back to initials (like the editor's).
- Reduced motion: smooth scrolls in chat, carousel and snap feed ignored `data-lk-motion="reduce"` (they only read the OS setting).
- RTL: presence dots, story "+", activity kind badges, toolbar menu chevrons, the "Main" photo label, the map area label and the deck's progress bars were pinned left/right; now logical.
- Contrast: see the visual fixes (placeholders and hints).

**Verification (2.3)**: `pnpm typecheck` and `pnpm build` clean; all 2,029 props have descriptions; every component has an exported `XxxProps`; 201 SSR cases from `tests/consumer/ssr.mjs` render from source on React 19 with nothing on stderr; unit tests pass. Chromium: components_2 72/72, segmented OK, editor_3a 46/46, review_3b 43/43, collab_3c 60/60, social_4ab 111/111, calls_4c 92/92, shop_5a 67/67, shop_5b 64/64, shop_5c 61/61, dating_6a 61/61, dating_6bc 85/85. WebKit and Firefox: social_4ab 111/111, calls_4c 92/92, shop_5a 67/67, shop_5b 64/64, shop_5c 60/60, dating_6a 61/61 (60/60 Firefox), dating_6bc 85/85 (84/84 Firefox), editor_3a 46/46; review_3b and collab_3c green in WebKit. Every `a11y_*.py` TOTAL 0. Gallery smoke `bad: 0`. (On the shared machine some WebKit timing checks flaked once and passed when rerun alone.)

### Photos (Pexels, Dec 2026)

- **What:** 77 WebP crops of 67 Pexels photos in `apps/preview/src/photos/` (1.6 MB in all, 1–110 KB each): shop products and category tiles, social feed posts, profile grid, reel covers, reels, story scenes, and the dating "things" (dog, coffee, plate, mountains, ukulele as "guitar", plant). People (avatars, faces, dating profiles) and the media kit's art are unchanged; the 3D headphones box (`boxFaces`) stays generated.
- **Credits:** `photos/CREDITS.md` and `photos/credits.ts` (file, Pexels page, photographer, where it appears, alt text); the gallery's Docs page has a collapsible "Photo credits" section ("Photos provided by Pexels" + "Photo by <Name> on Pexels" per photo). Photographer names come from the photo file's EXIF "Artist" field; 42 of the 67 photos carry none and are credited "Photo on Pexels" (the linked page shows the name). Fill those in by hand when convenient.
- **Rules followed:** no visible logos, brand names or branded product shapes (rejected e.g. Adidas, Nike, Converse, Yeezy, New Balance, Beats, Apple Watch and iPhone shapes, a COMME des GARÇONS neck label, branded paint tubes and a FILA sandal); no identifiable faces (hands only); Indian context where it fits (chai, thali, murukku, Rishikesh, Munnar, Goa, Mumbai, Himachal). Edits are crops plus a gradient painted into the blank phone screen.
- **Two builds:** components import `@photos`. `vite.gallery.config.ts` aliases it to `photos/index.ts`: an eager `import.meta.glob("./*.webp", { query: "?url" })`, so every photo is its own hashed file and only URL strings are in the JS; images load lazily when an `<img loading="lazy">` needs them (`assetsInlineLimit` keeps WebP out of the bundle). `vite.config.ts` (the single-file preview the e2e and axe suites open) aliases it to `photos/off.ts`, which returns no photos, so `photoOr(name, art)` hands back the generated art and the inlined file stays small: 7.68 MB before, 7.70 MB after (+21 KB of credits data and code). tsconfig maps `@photos` to `index.ts` for types. A capture-phase `error` listener in `index.ts` swaps a photo that fails to load for its generated art (`photoOr`) or hides it so the gradient placeholder shows.
- **Helpers:** `photo(name)`, `photoOr(name, fallback)`, `photoAltOf(name)`, `PHOTOS_ON` from `@photos`; `productArt(key)`/`productAlt(key)`/`catArt` in `shop-art.ts`; `ScenePhoto` in `social-model.tsx` (photo filling a story or reel, with a soft top and bottom shade so the white controls stay readable on bright skies). Alt text describes the photo when photos are on and keeps the old wording otherwise (the e2e suites see the old wording).
- **CSS:** `preview.css` makes `.webp` images fill category tiles, cart and order thumbnails and compact cards edge to edge (the generated art is a cut-out that floats on the tile); keyed on the file type so the SVG art is untouched. Commerce thumbnails got `loading="lazy"`/`decoding="async"`; their boxes have fixed sizes, so no layout shift.
- **Sourcing procedure** (if more are needed): search with `site:pexels.com`, download candidates one at a time from `images.pexels.com/photos/<id>/pexels-photo-<id>.jpeg?auto=compress&cs=tinysrgb&w=400` (1 s apart; never scrape `www.pexels.com`, which blocks automated visits), check them by eye at full size for logos and faces, then fetch `w=1200`, crop and save WebP at quality ~72.

### People photos (Pexels, Dec 2026)

- **Avatars:** 25 adult head-and-shoulders portraits in `apps/preview/src/photos/people/` (320×320 WebP q75, 3–14 KB each), one per demo name and the same face wherever that name appears: social and calls (`social-model.tsx` people and `me`, the long-name caller in `CallsDemo.tsx`), collab and editor review (`CollabDemo.tsx`, `review-model.ts`, `EditorDemo.tsx`, `gallery/demos/editor.tsx`), the streaming profiles Asha, Ravi and Meera (`browse-model.ts`; the Kids profile stays generated) and the store friends Kabir, Meera and Tomás (`store-model.ts`; Meera is Meera Iyer, Kabir is Kabir Singh). "Aaditya B." (you) keeps initials. They go through `face(key)` from `@photos` into each component's existing image field (`avatar` / `image`), so the single-file build (`off.ts`) gets `undefined` and shows initials or the generated avatar; every avatar `<img>` falls back the same way if it fails to load. `ProfileAvatar` (media) gained an optional `src`, and `GameFriend`/`GameActivity` an optional `avatar`, so the profile picker, PIN dialog and game friends can show a photo. Avatar images are lazy, async-decoded and sized by their box.
- **Dating faces rule:** the main picture of every dating profile (and the nearby/likes/match faces built from it) stays generated art; the owner will make AI faces for those. A real stranger's face must never be presented as a dating profile with an invented name, age and bio: Pexels does not allow identifiable people in a context they would not agree to or that implies endorsement. The 18 extra photos (`dating-<profile>-*.webp`, 3 per profile, gallery only via `extras()` in `dating-model.ts`) come after the main picture and show no identifiable face: from behind, at a distance, silhouettes or hands.
- **Fixes:** the stool repeats and the feed/story watercolour repeats are gone (the feed keeps `social-stool` and the three sketch/paint photos that match their captions); stories now use a monsoon window, a temple at night, a railway station at dawn and rooftops at golden hour, and Kenji's reel uses wood shavings on a workbench. The shop watch is now a photo of a plain, logo-free black analogue watch (`shop-watch.webp`).
- **Sizes:** 121 photo files, 2.5 MB in the gallery build (avatars 240 KB, dating extras 550 KB); the single-file preview went from 7.70 MB to 7.72 MB (credits data only; it still shows initials and generated art).

## Later

- Test on real phones (iOS Safari, mid-range Android).
- README notes per package; maybe move general-purpose pieces (e.g. `SearchField`, `ActionSheet`) from `@aadi-ui/social` into `@aadi-ui/react`.
- A Tiptap adapter for the editor kit.
- Publish to npm (decide the package scope/name first).
