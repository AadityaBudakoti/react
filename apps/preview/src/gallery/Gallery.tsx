/**
 * Component gallery v2. Structure follows Untitled UI's docs (a persistent
 * sidebar grouped by purpose, an Overview page per group, one page per
 * component); browsing follows easyui.site (filter tabs, live card grid).
 * Motion: page changes use the View Transitions API, a card's preview and title
 * morph into the component page, indicators slide, grids reveal with a stagger.
 * All of it stands still under Reduce Motion.
 */
import { Component, Suspense, lazy, useDeferredValue, useEffect, useId, useMemo, useRef, useState, type ErrorInfo, type ReactNode } from "react";
import { LayoutGroup, motion } from "motion/react";
import { Button, CommandPalette, LibProvider, Popover, Reveal, SegmentedControl, ToastProvider, Tooltip, TooltipProvider, isApplePlatform, useReducedMotion, useScrollSpy, useViewTransition, type CommandItem, type ReducedMotionSetting } from "@aadi-ui/react";
import { gradientPalettes, paletteToCssFallback, springs } from "@aadi-ui/core";
import type { ShowcaseView, Theme } from "../App";
import { byId, componentDocs, entries, packagesOf, preload, sourceOf } from "./registry";
import { highlight, snippetFor } from "./code";
import { AREAS, CATEGORIES, FRAMEWORKS, areaLabel, catLabel, type Area, type Category, type Entry, type Framework } from "./types";
import { PHOTOS_ON } from "@photos";
import { PEXELS_LICENSE_URL, PEXELS_URL, photoCredits } from "../photos/credits";
import "./gallery.css";

const GITHUB = "https://github.com/AadityaBudakoti/react";

// Heavy parts load on demand so the first page is quick: three.js (hero),
// the editor package (code blocks) and the old showcase pages.
const ShowcasePage = lazy(() => import("../App").then((m) => ({ default: m.ShowcasePage })));
const GradientHeroLazy = lazy(() => import("@aadi-ui/react-three").then((m) => ({ default: m.GradientHero })));
const CodeBlockLazy = lazy(() => import("@aadi-ui/editor").then((m) => ({ default: m.CodeBlock })));
type CodeProps = { code: string; language: string; languages: { value: string; label: string }[]; lineNumbers?: boolean; className?: string; children?: ReactNode };
function CodeBlock(p: CodeProps) {
  return (
    <Suspense fallback={<pre className="g-code-fallback"><code>{p.code}</code></pre>}>
      <CodeBlockLazy {...p} />
    </Suspense>
  );
}
function GradientHero({ children, className }: { children: ReactNode; className?: string }) {
  const fallback = <div className={`${className ?? ""} g-hero--fallback`} style={{ background: paletteToCssFallback(gradientPalettes.aurora) }}>{children}</div>;
  return (
    <Suspense fallback={fallback}>
      <GradientHeroLazy palette="aurora" className={className} scrim>
        {children}
      </GradientHeroLazy>
    </Suspense>
  );
}
const mod = typeof navigator !== "undefined" && isApplePlatform() ? "⌘" : "Ctrl";
const glide = { type: "spring" as const, ...springs.glide };

/* ================================================================== sections (sidebar groups) */
interface Section {
  id: string;
  label: string;
  blurb: string;
  match: (e: Entry) => boolean;
}
export const SECTIONS: Section[] = [
  { id: "foundations", label: "Foundations", blurb: "Colour, glass and motion: the base everything else is built on.", match: (e) => e.cat === "foundations" },
  { id: "base", label: "Base components", blurb: "Buttons, form controls, overlays, menus, navigation, layout, charts, scheduling and feedback for any app.", match: (e) => e.area === "core" && e.cat !== "3d" && e.cat !== "foundations" && e.cat !== "effects" },
  { id: "icons", label: "Icons", blurb: "294 original icons in three weights, outline, duotone and filled, plus animated ones. Includes Indian civic life and payments.", match: (e) => e.area === "icons" },
  { id: "shaders", label: "Shaders", blurb: "Animated backgrounds, liquid glass and image effects. No three.js, one shared WebGL context, and a still fallback for each.", match: (e) => e.area === "shaders" },
  { id: "effects", label: "Motion & effects", blurb: "Text animations, backgrounds, spotlight cards, marquees and scroll effects. Calm by default, still under Reduce Motion.", match: (e) => e.cat === "effects" },
  { id: "editor", label: "Editor kit", blurb: "Everything around a document editor: chrome, review, insert, layout, collaboration, files and mobile.", match: (e) => e.area === "editor" && e.cat !== "3d" },
  { id: "social", label: "Social kit", blurb: "Feeds, stories, reels, profiles and messaging.", match: (e) => e.area === "social" && e.cat !== "3d" },
  { id: "calls", label: "Calls kit", blurb: "Incoming, voice, video and group calls, plus their controls and status.", match: (e) => e.area === "calls" && e.cat !== "3d" },
  { id: "ai", label: "AI", blurb: "Chat and agents: streamed replies that can’t leak data, tool calls, approvals, plans and sources. Works with any backend and any model.", match: (e) => e.area === "ai" },
  { id: "health", label: "Health", blurb: "Family profiles, medicines, readings, reports and consent. It never diagnoses: ranges and advice come from your lab and your doctor.", match: (e) => e.area === "health" },
  { id: "landing", label: "Landing pages", blurb: "Sections for a home page: heroes, features, proof, prices, sign-up and footer. Everything shows without waiting for JavaScript.", match: (e) => e.area === "landing" },
  { id: "civic", label: "Civic", blurb: "Report a problem, follow it, see your ward, and read notices and services. English and Hindi built in, made for Indian cities and districts.", match: (e) => e.area === "civic" },
  { id: "commerce", label: "Commerce kit", blurb: "Browse, product, cart, checkout, orders, loyalty and stores, in ₹, € and $.", match: (e) => e.area === "commerce" && e.cat !== "3d" },
  { id: "dating", label: "Dating kit", blurb: "Discover, connect, profile editing, safety and plans.", match: (e) => e.area === "dating" && e.cat !== "3d" },
  { id: "media", label: "Media kit", blurb: "Music and video players, streaming browse, app stores and game libraries, all on a real media element.", match: (e) => e.area === "media" && e.cat !== "3d" },
  { id: "3d", label: "3D", blurb: "WebGL showpieces for React Three Fiber and Three.js, each with a 2D fallback.", match: (e) => e.cat === "3d" },
];
const sectionOf = (e: Entry) => SECTIONS.find((s) => s.match(e))!;
const inSection = (s: Section) => entries.filter(s.match);

/* ================================================================== routing */
type Route =
  | { page: "home" }
  | { page: "components"; q: URLSearchParams }
  | { page: "section"; id: string }
  | { page: "component"; id: string; full?: boolean }
  | { page: "showcases" }
  | { page: "showcase"; id: ShowcaseView }
  | { page: "docs" };

function parseHash(): Route {
  if (typeof location === "undefined") return { page: "home" };
  const h = location.hash.replace(/^#\/?/, "");
  const [path = "", query = ""] = h.split("?");
  const parts = path.split("/").filter(Boolean);
  if (parts[0] === "components") return { page: "components", q: new URLSearchParams(query) };
  if (parts[0] === "s" && SECTIONS.some((s) => s.id === parts[1])) return { page: "section", id: parts[1]! };
  if (parts[0] === "c" && parts[1] && byId.has(parts[1])) return { page: "component", id: parts[1], full: parts[2] === "full" };
  if (parts[0] === "showcases") return { page: "showcases" };
  if (parts[0] === "showcase" && SHOWCASES.some((s) => s.id === parts[1])) return { page: "showcase", id: parts[1] as ShowcaseView };
  if (parts[0] === "docs") return { page: "docs" };
  return { page: "home" };
}

/** Morph targets: the card the user just opened, or the page they're returning from. */
let morphId: string | null = null;

function useRoute() {
  const [route, setRoute] = useState(parseHash);
  const vt = useViewTransition();
  useEffect(() => {
    const on = () => vt(() => setRoute(parseHash()));
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, [vt]);
  return route;
}
const routeKey = (r: Route) => r.page + ("id" in r ? `/${r.id}` : "");

/* ================================================================== showcases */
const SHOWCASES: { id: ShowcaseView; title: string; summary: string; batch: string; palette: keyof typeof gradientPalettes; area: Area }[] = [
  { id: "dating", title: "Dating app", summary: "Discover, likes, matches, crossed paths, nearby, profile editing, safety, verification and plans.", batch: "6a–6c", palette: "dusk", area: "dating" },
  { id: "shop", title: "Shop: browse to doorstep", summary: "Quick-commerce home, search and filters, product page, checkout, orders, returns, loyalty and stores in ₹, € and $.", batch: "5a–5c", palette: "aurora", area: "commerce" },
  { id: "calls", title: "Calls", summary: "Recents, incoming, voice, 1:1 and group video calls, plus the glass tab bar, reaction burst and 3D profile card.", batch: "4c", palette: "graphite", area: "calls" },
  { id: "social", title: "Social: feed and messages", summary: "A working mini app with stories, posts, reels, live, profile, comments and a full messaging thread.", batch: "4ab", palette: "sea", area: "social" },
  { id: "collab", title: "Collaboration and files", summary: "Live cursors, sharing, permissions, offline states, the document browser, import/export and mobile editing.", batch: "3c", palette: "aurora", area: "editor" },
  { id: "review", title: "Review, insert and layout", summary: "A working document with find, spelling, comments, track changes, versions, tables, images, equations, ruler and print.", batch: "3b", palette: "sea", area: "editor" },
  { id: "editor", title: "Editor window", summary: "Pages-style editor chrome: menu bar, title, toolbar, inspector, floating toolbar, slash menu and status bar.", batch: "3a", palette: "graphite", area: "editor" },
  { id: "components", title: "Core components tour", summary: "The original batch 1–2 page: buttons, controls, overlays, stats, particle text, charts, model viewer and in-canvas panel.", batch: "1–2", palette: "dusk", area: "core" },
];

/* ================================================================== settings */
interface Settings {
  theme: Theme;
  motion: ReducedMotionSetting;
  transparency: "normal" | "reduce";
  webgl: "auto" | "off";
  dir: "ltr" | "rtl";
}
const SETTINGS_KEY = "lk-gallery-settings";
function loadSettings(): Settings {
  const d: Settings = { theme: "system", motion: "user", transparency: "normal", webgl: "auto", dir: "ltr" };
  try {
    return { ...d, ...(JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "{}") as Partial<Settings>) };
  } catch {
    return d;
  }
}
type SetSetting = <K extends keyof Settings>(k: K, v: Settings[K]) => void;

/* ================================================================== app */
export function Gallery() {
  const [s, setS] = useState<Settings>(loadSettings);
  const set: SetSetting = (k, v) => setS((x) => ({ ...x, [k]: v }));
  useEffect(() => {
    const root = document.documentElement;
    if (s.theme === "system") root.removeAttribute("data-lk-theme");
    else root.setAttribute("data-lk-theme", s.theme);
    if (s.transparency === "reduce") root.setAttribute("data-lk-transparency", "reduce");
    else root.removeAttribute("data-lk-transparency");
    root.dir = s.dir;
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
    } catch {
      /* private mode */
    }
  }, [s]);
  return (
    <LibProvider reducedMotion={s.motion} webgl={s.webgl}>
      <ToastProvider>
        <TooltipProvider>
          <Shell settings={s} set={set} />
        </TooltipProvider>
      </ToastProvider>
    </LibProvider>
  );
}

function Shell({ settings: s, set }: { settings: Settings; set: SetSetting }) {
  const route = useRoute();
  const [search, setSearch] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const key = routeKey(route);

  // New page: title, scroll to top, focus the heading for screen readers.
  const first = useRef(true);
  useEffect(() => {
    const t = route.page === "component" ? byId.get(route.id)?.title : route.page === "section" ? SECTIONS.find((x) => x.id === route.id)?.label : route.page === "showcase" ? SHOWCASES.find((x) => x.id === route.id)?.title : { home: "", components: "All components", showcases: "Showcases", docs: "Getting started" }[route.page];
    document.title = t ? `${t} · aadi ui` : "aadi ui: components for React and Three.js";
    setDrawer(false);
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo({ top: 0 });
    document.querySelector<HTMLElement>("main h1")?.focus({ preventScroll: true });
    // Let the morph finish, then release the shared names.
    const t2 = setTimeout(() => (morphId = null), 700);
    return () => clearTimeout(t2);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const items = useMemo<CommandItem[]>(
    () => [
      { id: "p-home", label: "Introduction", group: "Get started", onSelect: () => (location.hash = "#/") },
      { id: "p-docs", label: "Installation and setup", group: "Get started", keywords: ["install", "docs", "theme", "tailwind"], onSelect: () => (location.hash = "#/docs") },
      { id: "p-components", label: "All components", group: "Get started", onSelect: () => (location.hash = "#/components") },
      { id: "p-showcases", label: "Showcases", group: "Get started", onSelect: () => (location.hash = "#/showcases") },
      ...SECTIONS.map((x) => ({ id: `s-${x.id}`, label: `${x.label} overview`, group: "Get started", keywords: [x.blurb], onSelect: () => (location.hash = `#/s/${x.id}`) })),
      { id: "t-theme", label: s.theme === "dark" ? "Switch to light mode" : "Switch to dark mode", group: "Settings", keywords: ["theme", "appearance"], onSelect: () => set("theme", s.theme === "dark" ? "light" : "dark") },
      { id: "t-rtl", label: s.dir === "rtl" ? "Left-to-right layout" : "Right-to-left layout", group: "Settings", keywords: ["rtl", "arabic", "direction"], onSelect: () => set("dir", s.dir === "rtl" ? "ltr" : "rtl") },
      ...entries.map((e) => ({
        id: `c-${e.id}`,
        label: e.title,
        group: sectionOf(e).label,
        keywords: [...e.tags, ...e.components.map((c) => componentDocs[c]?.name ?? ""), catLabel(e.cat), e.summary],
        onSelect: () => (location.hash = `#/c/${e.id}`),
      })),
      ...SHOWCASES.map((x) => ({ id: `sc-${x.id}`, label: `${x.title} (showcase)`, group: "Showcases", keywords: [x.summary], onSelect: () => (location.hash = `#/showcase/${x.id}`) })),
    ],
    [s.theme, s.dir], // eslint-disable-line react-hooks/exhaustive-deps
  );

  if (route.page === "component" && route.full) {
    const e = byId.get(route.id)!;
    return (
      <main className="g-full">
        <h1 className="lk-sr-only">{e.title}</h1>
        <Stage e={e} />
      </main>
    );
  }

  const withSidebar = route.page !== "home" && route.page !== "showcase";
  const current = route.page === "component" ? route.id : route.page === "section" ? `s:${route.id}` : route.page === "components" ? "p:components" : route.page === "docs" ? "p:docs" : route.page === "showcases" ? "p:showcases" : "";

  return (
    <>
      <a className="g-skip" href="#g-main" onClick={(ev) => { ev.preventDefault(); document.getElementById("g-main")?.focus(); }}>Skip to content</a>
      <Header route={route} settings={s} set={set} onSearch={() => setSearch(true)} onMenu={() => setDrawer(true)} />
      <div className={withSidebar ? "g-layout" : "g-layout g-layout--bare"}>
        {withSidebar && (
          <aside className="g-layout__side" style={{ viewTransitionName: "g-side" }}>
            <Sidebar current={current} />
          </aside>
        )}
        <main id="g-main" tabIndex={-1} className="g-main" key={key}>
          {route.page === "home" && <Home />}
          {route.page === "components" && <Index q={route.q} />}
          {route.page === "section" && <SectionPage s={SECTIONS.find((x) => x.id === route.id)!} />}
          {route.page === "component" && <Detail e={byId.get(route.id)!} />}
          {route.page === "showcases" && <Showcases />}
          {route.page === "showcase" && <Showcase id={route.id} theme={s.theme} />}
          {route.page === "docs" && <Docs />}
        </main>
      </div>
      <Footer />
      <Drawer open={drawer} onClose={() => setDrawer(false)}>
        <Sidebar current={current} />
      </Drawer>
      <CommandPalette items={items} open={search} onOpenChange={setSearch} placeholder={`Search ${entries.length} demos…`} emptyMessage={(q) => `Nothing matches “${q}”. Try a component name, like “sheet” or “price”.`} />
    </>
  );
}

/* ================================================================== header */
const NAV = [
  { href: "#/docs", label: "Docs", match: ["docs"] },
  { href: "#/components", label: "Components", match: ["components", "component", "section"] },
  { href: "#/showcases", label: "Showcases", match: ["showcases", "showcase"] },
];

/**
 * Back/forward within the gallery. Every new route gets a position in history.state, so we know
 * whether there is somewhere to go back or forward to (the browser doesn't expose that).
 */
const NAV_MAX = "lk-gallery-navmax";
function useGalleryHistory() {
  const [pos, setPos] = useState({ idx: 0, max: 0 });
  useEffect(() => {
    const readMax = () => {
      try { return Number(sessionStorage.getItem(NAV_MAX) ?? 0) || 0; } catch { return 0; }
    };
    const writeMax = (m: number) => {
      try { sessionStorage.setItem(NAV_MAX, String(m)); } catch { /* storage may be blocked */ }
    };
    let idx = typeof history.state?.lkIdx === "number" ? (history.state.lkIdx as number) : -1;
    if (idx < 0) {
      idx = 0;
      history.replaceState({ ...(history.state ?? {}), lkIdx: 0 }, "");
      writeMax(0);
    }
    setPos({ idx, max: Math.max(idx, readMax()) });
    const on = () => {
      const known = history.state?.lkIdx;
      if (typeof known === "number") {
        idx = known; // moved through history: back, forward or a jump
      } else {
        idx += 1; // a new page: everything after it is gone
        history.replaceState({ ...(history.state ?? {}), lkIdx: idx }, "");
        writeMax(idx);
      }
      setPos({ idx, max: Math.max(idx, readMax()) });
    };
    window.addEventListener("hashchange", on);
    window.addEventListener("popstate", on);
    return () => {
      window.removeEventListener("hashchange", on);
      window.removeEventListener("popstate", on);
    };
  }, []);
  return { canBack: pos.idx > 0, canForward: pos.idx < pos.max };
}

function HistoryNav() {
  const { canBack, canForward } = useGalleryHistory();
  return (
    <div className="g-histnav" role="group" aria-label="History">
      <Tooltip label="Back">
        <button type="button" className="g-iconbtn" aria-label="Back" disabled={!canBack} onClick={() => history.back()}>
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
      </Tooltip>
      <Tooltip label="Forward">
        <button type="button" className="g-iconbtn" aria-label="Forward" disabled={!canForward} onClick={() => history.forward()}>
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5l7 7-7 7" /></svg>
        </button>
      </Tooltip>
    </div>
  );
}

function Logo() {
  return (
    <a href="#/" className="g-logo" aria-label="aadi ui home">
      <span className="g-logo__mark" aria-hidden="true">
        <svg viewBox="0 0 64 64"><defs><linearGradient id="g-lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2ec5ce" /><stop offset=".55" stopColor="#3a7bd5" /><stop offset="1" stopColor="#5b4bdb" /></linearGradient><linearGradient id="g-lglass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset="1" stopColor="#fff" stopOpacity=".55" /></linearGradient></defs><path d="M32 0C51 0 64 0 64 32S51 64 32 64 0 64 0 32 13 0 32 0Z" fill="url(#g-lg)" /><rect x="37" y="21" width="12" height="30" rx="6" fill="#fff" /><circle cx="25" cy="36" r="14.5" fill="url(#g-lglass)" fillOpacity=".72" /><path d="M14 30a12.5 12.5 0 0 1 9.5-7" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" /><circle cx="25" cy="36" r="14.5" fill="none" stroke="#fff" strokeOpacity=".9" strokeWidth="1.6" /></svg>
      </span>
      <span className="g-logo__text">aadi ui</span>
      <span className="g-logo__tag">preview</span>
    </a>
  );
}

function Header({ route, settings: s, set, onSearch, onMenu }: { route: Route; settings: Settings; set: SetSetting; onSearch: () => void; onMenu: () => void }) {
  const osDark = useMedia("(prefers-color-scheme: dark)");
  const dark = s.theme === "dark" || (s.theme === "system" && osDark);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 4);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header className="g-header" data-scrolled={scrolled || undefined} style={{ viewTransitionName: "g-header" }}>
      <div className="g-header__in">
        {route.page !== "home" && (
          <button type="button" className="g-iconbtn g-menubtn" aria-label="Open navigation" onClick={onMenu}>
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
          </button>
        )}
        <HistoryNav />
        <Logo />
        <LayoutGroup id="g-nav">
          <nav aria-label="Main" className="g-nav">
            {NAV.map((n) => {
              const on = n.match.includes(route.page);
              return (
                <a key={n.href} href={n.href} className="g-nav__a" aria-current={on ? "page" : undefined}>
                  {on && <motion.span layoutId="g-nav-pill" className="g-nav__pill" transition={glide} />}
                  <span className="g-nav__t">{n.label}</span>
                </a>
              );
            })}
          </nav>
        </LayoutGroup>
        <span className="g-header__sp" />
        <button type="button" className="g-searchbtn" onClick={onSearch} aria-label="Search components" aria-keyshortcuts={mod === "⌘" ? "Meta+K" : "Control+K"}>
          <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="9" cy="9" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="m13.2 13.2 3.6 3.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          <span className="g-searchbtn__label">Search</span>
          <kbd aria-hidden="true">{mod} K</kbd>
        </button>
        <Tooltip label={dark ? "Light mode" : "Dark mode"}>
          <button type="button" className="g-iconbtn" aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} onClick={() => set("theme", dark ? "light" : "dark")}>
            <motion.span key={dark ? "sun" : "moon"} initial={{ rotate: -90, scale: 0.6, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }} transition={{ type: "spring", ...springs.press }} style={{ display: "grid" }}>
              {dark ? (
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="currentColor" /><g stroke="currentColor" strokeWidth="2" strokeLinecap="round">{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <path key={a} d="M12 2.8v2" transform={`rotate(${a} 12 12)`} />)}</g></svg>
              ) : (
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" fill="currentColor" /></svg>
              )}
            </motion.span>
          </button>
        </Tooltip>
        <Popover
          label="Preview settings"
          align="end"
          content={
            <div className="g-settings">
              <p className="g-settings__h">Preview settings</p>
              <SettingRow label="Theme"><SegmentedControl size="sm" aria-label="Theme" value={s.theme} onValueChange={(v) => set("theme", v)} options={[{ value: "system", label: "Auto" }, { value: "light", label: "Light" }, { value: "dark", label: "Dark" }]} /></SettingRow>
              <SettingRow label="Motion"><SegmentedControl size="sm" aria-label="Motion" value={s.motion} onValueChange={(v) => set("motion", v)} options={[{ value: "user", label: "System" }, { value: "always", label: "Reduced" }, { value: "never", label: "Full" }]} /></SettingRow>
              <SettingRow label="Transparency"><SegmentedControl size="sm" aria-label="Transparency" value={s.transparency} onValueChange={(v) => set("transparency", v)} options={[{ value: "normal", label: "Normal" }, { value: "reduce", label: "Reduced" }]} /></SettingRow>
              <SettingRow label="WebGL"><SegmentedControl size="sm" aria-label="WebGL" value={s.webgl} onValueChange={(v) => set("webgl", v)} options={[{ value: "auto", label: "On" }, { value: "off", label: "Fallback" }]} /></SettingRow>
              <SettingRow label="Direction"><SegmentedControl size="sm" aria-label="Direction" value={s.dir} onValueChange={(v) => set("dir", v)} options={[{ value: "ltr", label: "LTR" }, { value: "rtl", label: "RTL" }]} /></SettingRow>
              <p className="g-settings__note">Applies to every preview. Saved in this browser.</p>
            </div>
          }
        >
          <button type="button" className="g-iconbtn" aria-label="Preview settings">
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2.2" /><circle cx="10" cy="17" r="2.2" /></svg>
          </button>
        </Popover>
        <a className="g-iconbtn g-gh" href={GITHUB} target="_blank" rel="noreferrer" aria-label="GitHub repository (opens in a new tab)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.2a9.8 9.8 0 0 0-3.1 19.1c.5.1.7-.2.7-.5v-1.8c-2.7.6-3.3-1.2-3.3-1.2-.5-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.3-1.1.6-1.3-2.2-.3-4.5-1.1-4.5-4.9 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.6 0 0 .8-.3 2.7 1a9.4 9.4 0 0 1 4.9 0c1.9-1.3 2.7-1 2.7-1 .5 1.3.2 2.3.1 2.6.6.7 1 1.6 1 2.7 0 3.8-2.3 4.6-4.5 4.9.4.3.7.9.7 1.8v2.7c0 .3.2.6.7.5A9.8 9.8 0 0 0 12 2.2z" /></svg>
        </a>
      </div>
    </header>
  );
}

function SettingRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="g-settings__row">
      <span>{label}</span>
      {children}
    </div>
  );
}

function useMedia(q: string) {
  const [m, setM] = useState(() => typeof matchMedia !== "undefined" && matchMedia(q).matches);
  useEffect(() => {
    const mq = matchMedia(q);
    const on = () => setM(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [q]);
  return m;
}

/* ================================================================== sidebar */
const OPEN_KEY = "lk-gallery-open";
function useOpenGroups(current: string) {
  const [open, setOpen] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem(OPEN_KEY) ?? "{}") as Record<string, boolean>;
    } catch {
      return {};
    }
  });
  // The group holding the current page is always open.
  const curSection = current.startsWith("s:") ? current.slice(2) : byId.get(current) ? sectionOf(byId.get(current)!).id : null;
  useEffect(() => {
    if (curSection && open[curSection] === false) setOpen((o) => ({ ...o, [curSection]: true }));
  }, [curSection]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    try {
      localStorage.setItem(OPEN_KEY, JSON.stringify(open));
    } catch {
      /* ignore */
    }
  }, [open]);
  const isOpen = (id: string) => open[id] ?? (id === curSection || !curSection);
  return { isOpen, toggle: (id: string) => setOpen((o) => ({ ...o, [id]: !isOpen(id) })) };
}

function Sidebar({ current }: { current: string }) {
  const [f, setF] = useState("");
  const words = f.toLowerCase().split(/\s+/).filter(Boolean);
  const match = (e: Entry) => !words.length || words.every((w) => `${e.title} ${e.tags.join(" ")} ${e.components.join(" ")}`.toLowerCase().includes(w));
  const { isOpen, toggle } = useOpenGroups(current);
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const nav = ref.current;
    const a = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !a) return;
    const nr = nav.getBoundingClientRect();
    const ar = a.getBoundingClientRect();
    if (ar.top < nr.top + 60 || ar.bottom > nr.bottom - 40) nav.scrollTop += ar.top - nr.top - nav.clientHeight / 2;
  }, [current]);
  const link = (href: string, id: string, label: ReactNode, extra?: ReactNode) => (
    <li key={id}>
      <a href={href} aria-current={current === id ? "page" : undefined} onPointerEnter={() => byId.get(id) && preload(byId.get(id)!)}>
        {current === id && <motion.span layoutId="g-side-pill" className="g-side__pill" transition={reduced ? { duration: 0 } : glide} />}
        <span className="g-side__t">{label}</span>
        {extra}
      </a>
    </li>
  );
  return (
    <LayoutGroup id="g-side">
      <nav ref={ref} className="g-side" aria-label="Components">
        <label className="g-field g-field--sm">
          <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="9" cy="9" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="m13.2 13.2 3.6 3.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          <span className="lk-sr-only">Filter the list</span>
          <input type="search" value={f} onChange={(e) => setF(e.target.value)} placeholder="Filter" />
        </label>
        {!words.length && (
          <div className="g-side__group">
            <p className="g-side__h g-side__h--static">Get started</p>
            <ul>
              {link("#/", "p:home", "Introduction")}
              {link("#/docs", "p:docs", "Installation and setup")}
              {link("#/components", "p:components", "All components", <span className="g-side__n">{entries.length}</span>)}
              {link("#/showcases", "p:showcases", "Showcases")}
            </ul>
          </div>
        )}
        {SECTIONS.map((s) => {
          const items = inSection(s).filter(match).sort((a, b) => a.title.localeCompare(b.title));
          if (!items.length) return null;
          const open = words.length > 0 || isOpen(s.id);
          const listId = `g-side-${s.id}`;
          return (
            <div key={s.id} className="g-side__group">
              <button type="button" className="g-side__h" aria-expanded={open} aria-controls={listId} onClick={() => toggle(s.id)}>
                <span>{s.label}</span>
                <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 4 4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
              <div className="g-side__collapse" data-open={open}>
                <ul id={listId} inert={!open}>
                  {!words.length && link(`#/s/${s.id}`, `s:${s.id}`, "Overview")}
                  {items.map((e) => link(`#/c/${e.id}`, e.id, e.title, null))}
                </ul>
              </div>
            </div>
          );
        })}
        {words.length > 0 && !entries.some(match) && <p className="g-p g-p--muted g-side__empty">No matches.</p>}
      </nav>
    </LayoutGroup>
  );
}

function Drawer({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="g-drawer" aria-label="Navigation" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <div className="g-drawer__in">
        <div className="g-drawer__top">
          <Logo />
          <button type="button" className="g-iconbtn" aria-label="Close navigation" onClick={onClose}>
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

/* ================================================================== home */
function Home() {
  const featured = entries.filter((e) => e.featured).slice(0, 9);
  const exportsCount = Object.keys(componentDocs).length;
  return (
    <>
      <GradientHero className="g-hero">
        <div className="g-hero__in">
          <Reveal appear y={10}><p className="g-eyebrow">Open source · React, React Three Fiber and Three.js</p></Reveal>
          <Reveal appear delay={60} y={16}><h1 tabIndex={-1}>React components that feel built into the device.</h1></Reveal>
          <Reveal appear delay={140}><p className="g-lede">{exportsCount} components with Apple-style glass and spring motion. Keyboard, screen reader, right-to-left and Reduce Motion support is built in.</p></Reveal>
          <Reveal appear delay={200}>
            <div className="g-hero__cta">
              <Button size="lg" onClick={() => (location.hash = "#/components")} trailingIcon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>}>
                Browse components
              </Button>
              <Button size="lg" variant="glass" onClick={() => (location.hash = "#/docs")}>Get started</Button>
            </div>
          </Reveal>
          <Reveal appear delay={260}>
            <dl className="g-stats">
              <div><dt>Components</dt><dd>{exportsCount}</dd></div>
              <div><dt>Live demos</dt><dd>{entries.length}</dd></div>
              <div><dt>Kits</dt><dd>{SECTIONS.length}</dd></div>
              <div><dt>Renderers</dt><dd>3</dd></div>
            </dl>
          </Reveal>
        </div>
      </GradientHero>

      <section className="g-sec" aria-labelledby="g-kits">
        <Reveal><div className="g-sec__head"><h2 id="g-kits">Start with a kit</h2><a href="#/components" className="g-more">All components</a></div></Reveal>
        <ul className="g-kits">
          {SECTIONS.map((s, i) => (
            <Reveal as="li" key={s.id} delay={Math.min(i * 50, 300)}>
              <a href={`#/s/${s.id}`} className="g-kit">
                <KitArt id={s.id} />
                <span className="g-kit__t">{s.label}</span>
                <span className="g-kit__b">{s.blurb}</span>
                <span className="g-kit__n">{inSection(s).length} demos</span>
              </a>
            </Reveal>
          ))}
        </ul>
      </section>


      <section className="g-sec" aria-labelledby="g-feat">
        <Reveal><div className="g-sec__head"><h2 id="g-feat">Featured</h2></div></Reveal>
        <CardGrid list={featured} />
      </section>

      <section className="g-sec" aria-labelledby="g-why">
        <Reveal>
          <div className="g-why">
            <h2 id="g-why">Built to the details</h2>
            <ul className="g-why__list">
              {[
                ["Every gesture has a key", "Swipes, drags and long-presses all have buttons or shortcuts, and screen readers hear what changed."],
                ["Motion that respects you", "Springs and trails where they mean something; Reduce Motion turns them into calm fades."],
                ["Glass with a fallback", "Real frosted glass and WebGL showpieces, each with a solid or 2D version that still works."],
                ["Ready for the world", "Right-to-left layouts, Indian, European and US number and money formats, long names and huge counts."],
              ].map(([t, d]) => (
                <li key={t}>
                  <strong>{t}</strong>
                  <span>{d}</span>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </section>
    </>
  );
}

const KIT_ART: Record<string, keyof typeof gradientPalettes> = { icons: "graphite", shaders: "ember", effects: "dusk", foundations: "aurora", base: "sea", editor: "graphite", social: "dusk", calls: "graphite", commerce: "aurora", civic: "sea", landing: "dusk", health: "aurora", ai: "graphite", dating: "dusk", media: "ember", "3d": "sea" };
const KIT_GLYPH: Record<string, Category> = { icons: "icons", shaders: "shaders", effects: "effects", foundations: "foundations", base: "buttons", editor: "menus", social: "media", calls: "screens", commerce: "cards", civic: "screens", landing: "screens", health: "screens", ai: "screens", dating: "cards", media: "media", "3d": "3d" };
/** Kits with an icon of their own, so no two kit cards share one. */
const KIT_OWN_GLYPH: Record<string, ReactNode> = {
  ai: <><path d="M12 3.500l1.900 5.100a2.500 2.500 0 0 0 1.500 1.500l5.100 1.900-5.100 1.900a2.500 2.500 0 0 0-1.500 1.500L12 20.500l-1.900-5.100a2.500 2.500 0 0 0-1.500-1.500L3.500 12l5.100-1.900a2.500 2.500 0 0 0 1.500-1.500z" /></>,
  health: <><path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.2 4.3 4.3 0 0 1 19.500 10c0 5.600-7.500 10-7.500 10z" /><path d="M7.500 12.500h2.500l1.300-2.500 1.700 4 1.200-1.500h2.300" /></>,
  landing: <><rect x="3.5" y="4" width="17" height="16" rx="3" /><path d="M7.5 8.5h9M9.5 11.5h5" /><rect x="8.5" y="14.5" width="7" height="2.6" rx="1.3" /></>,
  civic: <><path d="M4 20h16M5.5 20v-8M10 20v-8M14 20v-8M18.5 20v-8" /><path d="M3.5 12h17L12 5z" /></>,
  social: <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4h0A2.5 2.5 0 0 1 4 13.5z" />,
  calls: <path d="M6.6 3.5h2.6l1.4 4-2 1.4a11 11 0 0 0 6.5 6.5l1.4-2 4 1.4v2.6a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2z" />,
  commerce: <><path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z" /><path d="M9 10V7a3 3 0 0 1 6 0v3" /></>,
  dating: <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20z" />,
};
function KitArt({ id }: { id: string }) {
  return (
    <span className="g-kit__art" aria-hidden="true" style={{ background: paletteToCssFallback(gradientPalettes[KIT_ART[id] ?? "aurora"]) }}>
      {KIT_OWN_GLYPH[id] ? <span className="g-glyph" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{KIT_OWN_GLYPH[id]}</svg></span> : <CatGlyph c={KIT_GLYPH[id] ?? "buttons"} />}
    </span>
  );
}

function CatGlyph({ c }: { c: Category }) {
  const paths: Record<Category, ReactNode> = {
    foundations: <><circle cx="9" cy="10" r="5" /><circle cx="15" cy="10" r="5" /><circle cx="12" cy="15" r="5" /></>,
    effects: <><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" /><circle cx="12" cy="12" r="2.5" /></>,
    buttons: <><rect x="3" y="8" width="18" height="8" rx="4" /><path d="M9 12h6" /></>,
    forms: <><rect x="3" y="6" width="18" height="5" rx="2.5" /><rect x="3" y="14" width="9" height="5" rx="2.5" /><circle cx="17.5" cy="16.5" r="2.5" /></>,
    navigation: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M3 15h18M8 15v4M16 15v4" /></>,
    menus: <><rect x="5" y="4" width="14" height="16" rx="3" /><path d="M8 9h8M8 12.5h8M8 16h5" /></>,
    overlays: <><rect x="3" y="4" width="14" height="11" rx="2.5" /><rect x="7" y="9" width="14" height="11" rx="2.5" /></>,
    feedback: <><rect x="3" y="7" width="18" height="10" rx="5" /><circle cx="8" cy="12" r="1.6" /><path d="M11.5 12h6" /></>,
    data: <><path d="M5 19V11M10 19V6M15 19v-5M20 19V9" /></>,
    cards: <><rect x="3" y="4" width="8" height="16" rx="2.5" /><rect x="13" y="4" width="8" height="7" rx="2.5" /><rect x="13" y="13" width="8" height="7" rx="2.5" /></>,
    media: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m10 9 5 3-5 3z" /></>,
    charts: <><path d="M4 4v14a2 2 0 0 0 2 2h14" /><path d="m7.5 14 3.5-4.5 3 2.5L19 6.5" /></>,
    layout: <><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M9 4v16M9 12h12" /></>,
    scheduling: <><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4M8 14h4" /></>,
    icons: <><circle cx="7.5" cy="7.5" r="4" /><rect x="13" y="3.5" width="8" height="8" rx="2" /><path d="m7.5 13.5 4 7h-8z" /><path d="M17 13.5v7M13.5 17h7" /></>,
    shaders: <><rect x="3" y="4" width="18" height="16" rx="4" /><path d="M3 13c3-4 6 3 9 0s6-4 9-1M3 17c3-3 6 2 9 0s6-3 9-1" /></>,
    screens: <><rect x="7" y="2.5" width="10" height="19" rx="3" /><path d="M11 18.5h2" /></>,
    "3d": <><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z" /><path d="m4 7.5 8 4.5 8-4.5M12 12v9" /></>,
  };
  return (
    <span className="g-glyph" data-cat={c} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[c]}</svg>
    </span>
  );
}

/* ================================================================== section overview */
function SectionPage({ s }: { s: Section }) {
  const list = inSection(s);
  const cats = CATEGORIES.filter((c) => list.some((e) => e.cat === c.id));
  return (
    <div className="g-page">
      <nav aria-label="Breadcrumb" className="g-crumbs">
        <ol>
          <li><a href="#/components">Components</a></li>
          <li aria-current="page">{s.label}</li>
        </ol>
      </nav>
      <div className="g-pagehead">
        <h1 tabIndex={-1}>{s.label}</h1>
        <p className="g-sub">{s.blurb}</p>
        <p className="g-pills"><span className="g-pill">{list.length} demos</span></p>
      </div>
      {cats.length > 1 && (
        <nav className="g-jump" aria-label="Jump to">
          {cats.map((c) => (
            <a key={c.id} href={`#/s/${s.id}`} onClick={(ev) => { ev.preventDefault(); document.getElementById(`g-cat-${c.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>
              {c.label} <span>{list.filter((e) => e.cat === c.id).length}</span>
            </a>
          ))}
        </nav>
      )}
      {cats.map((c) => (
        <section key={c.id} id={`g-cat-${c.id}`} className="g-group" aria-labelledby={`g-cat-h-${c.id}`}>
          {cats.length > 1 && <h2 id={`g-cat-h-${c.id}`} className="g-group__h">{c.label}</h2>}
          <CardGrid list={list.filter((e) => e.cat === c.id)} />
        </section>
      ))}
    </div>
  );
}

/* ================================================================== all components (index) */
type Sort = "recommended" | "az";

function Index({ q }: { q: URLSearchParams }) {
  const [text, setText] = useState(q.get("q") ?? "");
  const deferred = useDeferredValue(text);
  // Filters update the URL without a page transition (it's the same page).
  const setQ = (k: string, v: string | null) => {
    const n = new URLSearchParams(q);
    if (v == null || v === "all" || (k === "sort" && v === "recommended") || v === "") n.delete(k);
    else n.set(k, v);
    const s = n.toString();
    history.replaceState(null, "", `#/components${s ? `?${s}` : ""}`);
    setLocalQ(new URLSearchParams(s));
  };
  const [localQ, setLocalQ] = useState(q);
  useEffect(() => setLocalQ(q), [q]);
  // Old links may still say ?cat=new; there is no "new" filter any more, so they show everything.
  const rawCat = localQ.get("cat") ?? "all";
  const lc = (rawCat === "new" ? "all" : rawCat) as Category | "all";
  const la = (localQ.get("area") ?? "all") as Area | "all";
  const lf = (localQ.get("fw") ?? "all") as Framework | "all";
  const ls = (localQ.get("sort") ?? "recommended") as Sort;
  useEffect(() => {
    if ((localQ.get("q") ?? "") !== deferred) setQ("q", deferred || null);
  }, [deferred]); // eslint-disable-line react-hooks/exhaustive-deps

  const base = useMemo(() => filterEntries(deferred, la, lf), [deferred, la, lf]);
  const shown = useMemo(() => {
    let list = lc === "all" ? base : base.filter((e) => e.cat === lc);
    if (ls === "az") list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    return list;
  }, [base, lc, ls]);
  const count = (c: Category | "all") => (c === "all" ? base.length : base.filter((e) => e.cat === c).length);
  const tabs: { id: Category | "all"; label: string }[] = [{ id: "all", label: "All" }, ...CATEGORIES.map((c) => ({ id: c.id, label: c.label }))];
  const filtersOn = la !== "all" || lf !== "all" || !!deferred;
  const reduced = useReducedMotion();

  return (
    <div className="g-page">
      <div className="g-pagehead">
        <h1 tabIndex={-1}>All components</h1>
        <p className="g-sub">Every live demo in one place. Narrow it down by type, kit or renderer, or press <kbd>{mod} K</kbd> to jump straight to one.</p>
      </div>

      <div className="g-filters" role="search">
        <label className="g-field">
          <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="9" cy="9" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="m13.2 13.2 3.6 3.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          <span className="lk-sr-only">Filter components</span>
          <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Filter by name, prop or tag" />
        </label>
        <SegmentedControl size="sm" aria-label="Renderer" value={lf} onValueChange={(v) => setQ("fw", v)} options={[{ value: "all", label: "All" }, ...FRAMEWORKS.map((f) => ({ value: f.id, label: f.label }))]} />
        <SegmentedControl size="sm" aria-label="Sort" value={ls} onValueChange={(v) => setQ("sort", v)} options={[{ value: "recommended", label: "Recommended" }, { value: "az", label: "A–Z" }]} />
      </div>

      <div className="g-chips" role="group" aria-label="Kit">
        {[{ id: "all" as const, label: "All kits" }, ...AREAS].map((a) => (
          <button key={a.id} type="button" className="g-chip" aria-pressed={la === a.id} onClick={() => setQ("area", a.id)}>
            {a.label}
          </button>
        ))}
      </div>

      <LayoutGroup id="g-tabs">
        <nav className="g-tabs" aria-label="Types">
          {tabs.map((t) => {
            const n = count(t.id);
            if (!n && t.id !== lc && t.id !== "all") return null;
            const on = lc === t.id;
            return (
              <a key={t.id} href={`#/components?cat=${t.id}`} className="g-tab" aria-current={on ? "page" : undefined} onClick={(ev) => { ev.preventDefault(); setQ("cat", t.id); }}>
                {t.label}
                <span className="g-tab__n">{n}</span>
                {on && <motion.span layoutId="g-tab-line" className="g-tab__line" transition={reduced ? { duration: 0 } : glide} />}
              </a>
            );
          })}
        </nav>
      </LayoutGroup>

      <p className="g-count" role="status">
        {shown.length} {shown.length === 1 ? "component" : "components"}
        {lc !== "all" ? ` in ${catLabel(lc)}` : ""}
        {filtersOn && (
          <>
            {" · "}
            <button type="button" className="g-linkbtn" onClick={() => { setText(""); const n = new URLSearchParams(); if (lc !== "all") n.set("cat", lc); history.replaceState(null, "", `#/components${n.toString() ? `?${n}` : ""}`); setLocalQ(n); }}>
              Clear filters
            </button>
          </>
        )}
      </p>

      {shown.length ? (
        <CardGrid list={shown} keyed={`${lc}|${la}|${lf}|${ls}|${deferred}`} />
      ) : (
        <div className="g-empty">
          <strong>No components match.</strong>
          <span>Try a shorter word, another type, or clear the filters.</span>
        </div>
      )}
    </div>
  );
}

function filterEntries(text: string, area: Area | "all", fw: Framework | "all") {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  return entries.filter((e) => {
    if (area !== "all" && e.area !== area) return false;
    if (fw !== "all" && !e.fw.includes(fw)) return false;
    if (!words.length) return true;
    const hay = [e.title, e.summary, e.id, ...e.tags, catLabel(e.cat), areaLabel(e.area), ...e.components.map((c) => c.split("/")[1] ?? ""), ...e.components.flatMap((c) => componentDocs[c]?.props.map((p) => p.name) ?? [])].join(" ").toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

/* ================================================================== cards */
/** A grid whose cards rise in with a short stagger each time its contents change. */
function CardGrid({ list, keyed }: { list: Entry[]; keyed?: string }) {
  return (
    <div className="g-grid" key={keyed}>
      {list.map((e, i) => (
        <Reveal key={e.id} appear={!!keyed} delay={Math.min(i, 8) * 40} y={16} scale>
          <Card e={e} />
        </Reveal>
      ))}
    </div>
  );
}

function Card({ e }: { e: Entry }) {
  const id = useId();
  const thumb = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLSpanElement>(null);
  const morphing = morphId === e.id;
  return (
    <article className="g-card" aria-labelledby={id}>
      <div ref={thumb} style={{ viewTransitionName: morphing ? "g-morph" : undefined }}>
        <Thumb e={e} />
      </div>
      <div className="g-card__body">
        <h3 id={id} className="g-card__t">
          <a
            href={`#/c/${e.id}`}
            className="g-card__a"
            onPointerEnter={() => preload(e)}
            onFocus={() => preload(e)}
            onClick={() => {
              // Name this card's preview and title so they morph into the component page.
              morphId = e.id;
              if (thumb.current) thumb.current.style.viewTransitionName = "g-morph";
              if (title.current) title.current.style.viewTransitionName = "g-morph-title";
            }}
          >
            <span ref={title} style={{ viewTransitionName: morphing ? "g-morph-title" : undefined }}>{e.title}</span>
          </a>
          
        </h3>
        <p className="g-card__s">{e.summary}</p>
        <p className="g-card__meta">
          <span>{areaLabel(e.area)}</span>
          {e.fw.filter((f) => f !== "react").map((f) => <span key={f}>{FRAMEWORKS.find((x) => x.id === f)!.label}</span>)}
        </p>
      </div>
    </article>
  );
}

const THUMB_H = 220;

function Thumb({ e }: { e: Entry }) {
  const ref = useRef<HTMLDivElement>(null);
  const [vis, setVis] = useState(false);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Mount once it comes near the viewport, then keep it (re-mounting would replay intros).
    const io = new IntersectionObserver(
      ([x]) => {
        if (x?.isIntersecting) {
          setVis(true);
          io.disconnect();
        }
      },
      { rootMargin: "300px 0px" },
    );
    const ro = new ResizeObserver(([x]) => setW(Math.round(x?.contentRect.width ?? 0)));
    io.observe(el);
    ro.observe(el);
    return () => {
      io.disconnect();
      ro.disconnect();
    };
  }, []);
  if (e.thumb === "poster") return <Poster e={e} />;
  const scale = e.scale ?? (e.stage === "screen" ? THUMB_H / (e.height + 40) : e.stage === "wide" ? 0.62 : 0.85);
  return (
    <div ref={ref} className="g-thumb" data-stage={e.stage} aria-hidden="true" inert>
      {!vis || !w ? (
        <div className="g-skel" />
      ) : (
        <Suspense fallback={<div className="g-skel" />}>
          <div className="g-thumb__in g-fadein" style={{ width: w / scale, height: THUMB_H / scale, transform: `scale(${scale})` }}>
            <Boundary title={e.title} small>
              <StageBody e={e} thumb />
            </Boundary>
          </div>
        </Suspense>
      )}
    </div>
  );
}

const POSTER_PALETTE: Record<string, keyof typeof gradientPalettes> = { core: "aurora", social: "sea", calls: "graphite", commerce: "dusk", dating: "dusk", media: "ember", editor: "sea" };

function Poster({ e }: { e: Entry }) {
  return (
    <div className="g-thumb g-poster" aria-hidden="true" style={{ background: paletteToCssFallback(gradientPalettes[POSTER_PALETTE[e.area] ?? "aurora"]) }}>
      <CatGlyph c={e.cat} />
      <span className="g-poster__t">{e.title}</span>
      <span className="g-poster__b">{e.cat === "3d" ? "WebGL · opens live on its page" : "Opens as a dialog · try it on its page"}</span>
    </div>
  );
}

/* ================================================================== stage */
function StageBody({ e, thumb }: { e: Entry; thumb?: boolean }) {
  const D = e.Demo;
  if (e.stage === "screen")
    return (
      <div className="g-stagebody" data-stage="screen">
        <div className="g-screen" data-lks-bounds="" style={{ height: e.height }}>
          <D thumb={thumb} />
        </div>
      </div>
    );
  return (
    <div className="g-stagebody" data-stage={e.stage} data-lk-theme={e.stage === "dark" ? "dark" : undefined} style={e.stage === "canvas" ? { height: e.height } : { minHeight: thumb ? undefined : e.height }}>
      <D thumb={thumb} />
    </div>
  );
}

type StageTheme = "inherit" | "light" | "dark";
type Width = "full" | "tablet" | "phone";

function Stage({ e, toolbar }: { e: Entry; toolbar?: boolean }) {
  const [theme, setTheme] = useState<StageTheme>("inherit");
  const [dir, setDir] = useState<"inherit" | "rtl">("inherit");
  const [width, setWidth] = useState<Width>("full");
  const [n, setN] = useState(0);
  const max = width === "phone" ? 390 : width === "tablet" ? 768 : undefined;
  return (
    <div className="g-stage" data-has-toolbar={toolbar || undefined}>
      {toolbar && (
        <div className="g-stage__bar" role="toolbar" aria-label="Preview options">
          <SegmentedControl size="sm" aria-label="Preview theme" value={theme} onValueChange={setTheme} options={[{ value: "inherit", label: "Auto" }, { value: "light", label: "Light" }, { value: "dark", label: "Dark" }]} />
          {e.stage !== "screen" && e.stage !== "canvas" && <SegmentedControl size="sm" aria-label="Preview width" value={width} onValueChange={setWidth} options={[{ value: "full", label: "Full" }, { value: "tablet", label: "768" }, { value: "phone", label: "390" }]} />}
          <span className="g-stage__sp" />
          <Tooltip label={dir === "rtl" ? "Left to right" : "Right to left"}>
            <button type="button" className="g-toolbtn" aria-pressed={dir === "rtl"} aria-label="Right-to-left preview" onClick={() => setDir((d) => (d === "rtl" ? "inherit" : "rtl"))}>
              <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M10 4h9M14 4v16M10 4a4 4 0 0 0 0 8h4M3 18h8M6 15l-3 3 3 3" /></svg>
            </button>
          </Tooltip>
          <Tooltip label="Replay (reset the demo)">
            <button type="button" className="g-toolbtn" aria-label="Reset the demo" onClick={() => setN((x) => x + 1)}>
              <motion.svg key={n} initial={{ rotate: 0 }} animate={{ rotate: n ? -360 : 0 }} transition={{ type: "spring", ...springs.surface }} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.7M4 4v4.7h4.7" /></motion.svg>
            </button>
          </Tooltip>
          <Tooltip label="Open on its own">
            <a className="g-toolbtn" href={`#/c/${e.id}/full`} target="_blank" rel="noreferrer" aria-label="Open the preview on its own in a new tab">
              <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M14 4h6v6M20 4l-8 8M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></svg>
            </a>
          </Tooltip>
        </div>
      )}
      <div className="g-stage__view" data-lk-theme={theme === "inherit" ? undefined : theme} dir={dir === "rtl" ? "rtl" : undefined} data-stage={e.stage}>
        <div className="g-stage__frame" style={{ maxWidth: max }}>
          <Boundary title={e.title}>
            <Suspense fallback={<div className="g-skel g-skel--stage" style={{ height: e.stage === "screen" ? e.height + 40 : e.height }} />}>
              <StageBody key={n} e={e} />
            </Suspense>
          </Boundary>
        </div>
      </div>
    </div>
  );
}

class Boundary extends Component<{ title: string; small?: boolean; children: ReactNode }, { err: Error | null }> {
  state = { err: null as Error | null };
  static getDerivedStateFromError(err: Error) {
    return { err };
  }
  componentDidCatch(err: Error, info: ErrorInfo) {
    console.error(`Demo “${this.props.title}” crashed`, err, info.componentStack);
  }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div className="g-crash" role="alert">
        <strong>{this.props.small ? "Preview unavailable" : `The “${this.props.title}” demo hit an error.`}</strong>
        {!this.props.small && <code>{this.state.err.message}</code>}
      </div>
    );
  }
}

/* ================================================================== detail */
function useSnippet(e: Entry, active: boolean) {
  const [code, setCode] = useState<string | null>(null);
  useEffect(() => {
    if (!active || code) return;
    let live = true;
    void sourceOf(e.file).then((src) => live && setCode(snippetFor(src, e.fn)));
    return () => {
      live = false;
    };
  }, [active, e, code]);
  return code;
}

function Detail({ e }: { e: Entry }) {
  const [tab, setTab] = useState<"preview" | "code">("preview");
  const code = useSnippet(e, tab === "code");
  const pkgs = packagesOf(e);
  const sec = sectionOf(e);
  const siblings = inSection(sec).sort((a, b) => a.title.localeCompare(b.title));
  const idx = siblings.indexOf(e);
  const prev = siblings[idx - 1];
  const next = siblings[idx + 1];
  const related = siblings.filter((x) => x.cat === e.cat && x.id !== e.id).slice(0, 3);
  const docs = e.components.map((c) => ({ key: c, doc: componentDocs[c] })).filter((x) => x.doc);
  const toc = [
    { id: "preview", label: "Preview" },
    { id: "install", label: "Installation" },
    ...(docs.length ? [{ id: "api", label: "Props" }] : []),
    ...(e.notes.length ? [{ id: "edge", label: "Edge cases" }] : []),
    ...(e.a11y.length ? [{ id: "a11y", label: "Accessibility" }] : []),
    ...(related.length ? [{ id: "related", label: "Related" }] : []),
  ];
  const active = useScrollSpy(toc.map((t) => t.id));
  const peers = pkgs.some((p) => p === "@aadi-ui/react-three") ? " three @react-three/fiber @react-three/drei" : "";
  const install = `pnpm add ${pkgs.join(" ")} motion radix-ui${peers}`;
  const names = e.components.map((c) => componentDocs[c]?.name ?? c.split("/")[1]).filter((v, i, a) => a.indexOf(v) === i);
  const imports = `import "${pkgs[0]}/styles.css";\nimport { ${names.join(", ")} } from "${pkgs[0]}";`;
  const morphing = morphId === e.id;
  const reduced = useReducedMotion();

  return (
    <div className="g-doc">
      <article className="g-doc__main">
        <nav aria-label="Breadcrumb" className="g-crumbs">
          <ol>
            <li><a href="#/components">Components</a></li>
            <li><a href={`#/s/${sec.id}`}>{sec.label}</a></li>
            <li aria-current="page">{e.title}</li>
          </ol>
        </nav>
        <header className="g-doc__head">
          <h1 tabIndex={-1} style={{ viewTransitionName: morphing ? "g-morph-title" : undefined }}>{e.title}</h1>
          <p className="g-sub">{e.summary}</p>
          <p className="g-pills">
            <span className="g-pill">{pkgs.join(" · ")}</span>
            <span className="g-pill">{catLabel(e.cat)}</span>
            {e.fw.map((f) => <span key={f} className="g-pill">{FRAMEWORKS.find((x) => x.id === f)!.long}</span>)}
            <span className="g-pill">Batch {e.batch}</span>
            
          </p>
        </header>

        <section id="preview" aria-label="Preview and code" className="g-doc__sec">
          <div className="g-viewtabs">
            <SegmentedControl aria-label="Show" value={tab} onValueChange={setTab} options={[{ value: "preview", label: "Preview" }, { value: "code", label: "Code" }]} />
          </div>
          <div style={{ viewTransitionName: morphing ? "g-morph" : undefined }}>
            {tab === "preview" ? (
              <Stage e={e} toolbar />
            ) : code ? (
              <motion.div initial={reduced ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
                <CodeBlock code={code} language="tsx" languages={[{ value: "tsx", label: "TSX" }]} className="g-code">
                  {highlight(code)}
                </CodeBlock>
              </motion.div>
            ) : (
              <div className="g-skel g-skel--stage" style={{ height: 320 }} aria-label="Loading code" role="status" />
            )}
          </div>
        </section>

        <Reveal as="section" id="install" className="g-doc__sec">
          <h2 id="h-install">Installation</h2>
          <p className="g-p">Packages aren’t on npm yet (0.0.0, pre-release). In this repo they resolve through the pnpm workspace; once published, this is all you need:</p>
          <CodeBlock code={install} language="bash" languages={[{ value: "bash", label: "Terminal" }]} lineNumbers={false} className="g-code g-code--short">{install}</CodeBlock>
          <CodeBlock code={imports} language="tsx" languages={[{ value: "tsx", label: "TSX" }]} lineNumbers={false} className="g-code g-code--short">{highlight(imports)}</CodeBlock>
          <p className="g-p g-p--muted">Wrap your app once in <code>&lt;LibProvider reducedMotion="user"&gt;</code>. See <a href="#/docs">Installation and setup</a> for theming and Tailwind.</p>
        </Reveal>

        {docs.length > 0 && (
          <Reveal as="section" id="api" className="g-doc__sec">
            <h2>Props</h2>
            {docs.map(({ key, doc }) => <PropsTable key={key} name={doc!.name} pkg={doc!.pkg} props={doc!.props} inheritsDom={doc!.inheritsDom} />)}
          </Reveal>
        )}

        {e.notes.length > 0 && (
          <Reveal as="section" id="edge" className="g-doc__sec">
            <h2>Edge cases handled</h2>
            <ul className="g-checks">{e.notes.map((x) => <li key={x}>{x}</li>)}</ul>
          </Reveal>
        )}
        {e.a11y.length > 0 && (
          <Reveal as="section" id="a11y" className="g-doc__sec">
            <h2>Accessibility</h2>
            <ul className="g-checks g-checks--a11y">{e.a11y.map((x) => <li key={x}>{x}</li>)}</ul>
          </Reveal>
        )}

        {related.length > 0 && (
          <section id="related" className="g-doc__sec" aria-labelledby="h-rel">
            <h2 id="h-rel">More {catLabel(e.cat).toLowerCase()} in {sec.label}</h2>
            <CardGrid list={related} />
          </section>
        )}

        <nav className="g-pager" aria-label={`Previous and next in ${sec.label}`}>
          {prev ? <a href={`#/c/${prev.id}`} className="g-pager__a" onPointerEnter={() => preload(prev)}><span>Previous</span>{prev.title}</a> : <a href={`#/s/${sec.id}`} className="g-pager__a"><span>Back to</span>{sec.label}</a>}
          {next ? <a href={`#/c/${next.id}`} className="g-pager__a g-pager__a--next" onPointerEnter={() => preload(next)}><span>Next</span>{next.title}</a> : <span />}
        </nav>
      </article>
      <aside className="g-toc" aria-label="On this page">
        <p className="g-toc__h">On this page</p>
        <LayoutGroup id="g-toc">
          <ul>
            {toc.map((t) => (
              <li key={t.id}>
                <a href={`#/c/${e.id}`} aria-current={active === t.id ? "location" : undefined} onClick={(ev) => { ev.preventDefault(); document.getElementById(t.id)?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" }); }}>
                  {active === t.id && <motion.span layoutId="g-toc-bar" className="g-toc__bar" transition={reduced ? { duration: 0 } : glide} />}
                  {t.label}
                </a>
              </li>
            ))}
          </ul>
        </LayoutGroup>
      </aside>
    </div>
  );
}

function PropsTable({ name, pkg, props, inheritsDom }: { name: string; pkg: string; props: { name: string; type: string; required: boolean; default: string | null; description: string | null }[]; inheritsDom: boolean }) {
  const sorted = [...props].sort((a, b) => Number(b.required) - Number(a.required));
  return (
    <div className="g-props">
      <h3>
        <code>{`<${name}>`}</code> <span className="g-props__pkg">{pkg}</span>
      </h3>
      {sorted.length ? (
        <div className="g-props__scroll" tabIndex={0} role="region" aria-label={`${name} props`}>
          <table>
            <thead>
              <tr>
                <th scope="col">Prop</th>
                <th scope="col">Type</th>
                <th scope="col">Default</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((p) => (
                <tr key={p.name}>
                  <th scope="row">
                    <code>{p.name}</code>
                    {p.required && <span className="g-req" aria-label="required">*</span>}
                  </th>
                  <td>
                    <code className="g-type">{p.type}</code>
                    {p.description && <p>{p.description}</p>}
                  </td>
                  <td>{p.default ? <code>{p.default}</code> : <span className="g-dash">—</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="g-p g-p--muted">No props of its own.</p>
      )}
      {inheritsDom && <p className="g-p g-p--muted">Also accepts the usual HTML attributes (className, style, aria-*, event handlers) for its root element.</p>}
    </div>
  );
}

/* ================================================================== showcases */
function Showcases() {
  return (
    <div className="g-page">
      <div className="g-pagehead">
        <h1 tabIndex={-1}>Showcases</h1>
        <p className="g-sub">The components working together in full demo apps: the original batch previews, one page each.</p>
      </div>
      <ul className="g-showcases">
        {SHOWCASES.map((x, i) => (
          <Reveal as="li" key={x.id} delay={Math.min(i, 6) * 50} appear>
            <a href={`#/showcase/${x.id}`} className="g-showcase">
              <span className="g-showcase__art" aria-hidden="true" style={{ background: paletteToCssFallback(gradientPalettes[x.palette]) }}>
                <span>{areaLabel(x.area)}</span>
              </span>
              <span className="g-showcase__t">{x.title}</span>
              <span className="g-showcase__s">{x.summary}</span>
              <span className="g-showcase__b">Batch {x.batch}</span>
            </a>
          </Reveal>
        ))}
      </ul>
    </div>
  );
}

function Showcase({ id, theme }: { id: ShowcaseView; theme: Theme }) {
  const x = SHOWCASES.find((s) => s.id === id)!;
  const i = SHOWCASES.indexOf(x);
  return (
    <div className="g-page g-page--wide">
      <nav aria-label="Breadcrumb" className="g-crumbs">
        <ol>
          <li><a href="#/showcases">Showcases</a></li>
          <li aria-current="page">{x.title}</li>
        </ol>
      </nav>
      <div className="g-pagehead">
        <h1 tabIndex={-1}>{x.title}</h1>
        <p className="g-sub">{x.summary}</p>
      </div>
      <div className="pv-main pv-main--wide g-showcase-body">
        <Boundary title={x.title}>
          <Suspense fallback={<div className="g-skel g-skel--stage" style={{ height: 600 }} role="status" aria-label="Loading showcase" />}>
            <ShowcasePage view={id} theme={theme} />
          </Suspense>
        </Boundary>
      </div>
      <nav className="g-pager" aria-label="Other showcases">
        {SHOWCASES[i - 1] ? <a href={`#/showcase/${SHOWCASES[i - 1]!.id}`} className="g-pager__a"><span>Previous</span>{SHOWCASES[i - 1]!.title}</a> : <span />}
        {SHOWCASES[i + 1] ? <a href={`#/showcase/${SHOWCASES[i + 1]!.id}`} className="g-pager__a g-pager__a--next"><span>Next</span>{SHOWCASES[i + 1]!.title}</a> : <span />}
      </nav>
    </div>
  );
}

/* ================================================================== docs */
function Docs() {
  const snippets = {
    install: "pnpm add @aadi-ui/react motion radix-ui\n# 3D pieces also need\npnpm add @aadi-ui/react-three three @react-three/fiber @react-three/drei @react-three/uikit",
    app: `import "@aadi-ui/react/styles.css";\nimport "@aadi-ui/social/styles.css"; // one per package you use\nimport { LibProvider, ToastProvider, Button } from "@aadi-ui/react";\n\nexport function App() {\n  return (\n    <LibProvider reducedMotion="user">\n      <ToastProvider>\n        <Button>Continue</Button>\n      </ToastProvider>\n    </LibProvider>\n  );\n}`,
    tailwind: `@layer theme, base, lk, components, utilities;\n@import "tailwindcss";`,
    theme: `<html data-lk-theme="dark" data-lk-transparency="reduce" dir="rtl">`,
    motion: `import { Reveal, Stagger, useViewTransition } from "@aadi-ui/react";\n\n<Stagger>\n  {items.map((it) => (\n    <Reveal key={it.id}><Card item={it} /></Reveal>\n  ))}\n</Stagger>`,
  };
  const toc = [
    { id: "d-install", label: "Install" },
    { id: "d-setup", label: "Set up your app" },
    { id: "d-theme", label: "Theme and direction" },
    { id: "d-motion", label: "Motion" },
    { id: "d-tailwind", label: "Tailwind and your CSS" },
    { id: "d-packages", label: "Packages" },
    { id: "d-photos", label: "Photo credits" },
  ];
  const active = useScrollSpy(toc.map((t) => t.id));
  return (
    <div className="g-doc">
      <article className="g-doc__main">
        <div className="g-pagehead">
          <h1 tabIndex={-1}>Installation and setup</h1>
          <p className="g-sub">Six packages, one look. Use as many or as few as you need.</p>
        </div>
        <section id="d-install" className="g-doc__sec">
          <h2>Install</h2>
          <p className="g-p">Pre-release (0.0.0): packages aren’t published yet. Inside the repo they resolve through the pnpm workspace.</p>
          <CodeBlock code={snippets.install} language="bash" languages={[{ value: "bash", label: "Terminal" }]} lineNumbers={false} className="g-code g-code--short">{snippets.install}</CodeBlock>
        </section>
        <section id="d-setup" className="g-doc__sec">
          <h2>Set up your app</h2>
          <CodeBlock code={snippets.app} language="tsx" languages={[{ value: "tsx", label: "TSX" }]} className="g-code">{highlight(snippets.app)}</CodeBlock>
          <ul className="g-checks">
            <li>React 18.2+ and 19, including server rendering (Next.js and friends).</li>
            <li>Peer dependencies: react, react-dom, motion, radix-ui; for 3D also three, @react-three/fiber, @react-three/drei, @react-three/uikit.</li>
          </ul>
        </section>
        <section id="d-theme" className="g-doc__sec">
          <h2>Theme, transparency and direction</h2>
          <p className="g-p">Everything follows the system by default. Override on any element, not just the page: a preview here can be dark inside a light page.</p>
          <CodeBlock code={snippets.theme} language="html" languages={[{ value: "html", label: "HTML" }]} lineNumbers={false} className="g-code g-code--short">{highlight(snippets.theme)}</CodeBlock>
        </section>
        <section id="d-motion" className="g-doc__sec">
          <h2>Motion</h2>
          <p className="g-p">Calm by default. <code>Reveal</code> and <code>Stagger</code> lift content in as it scrolls into view, <code>useViewTransition</code> cross-fades page changes and morphs shared elements, and <code>useScrollSpy</code> tracks the section being read. Everything stands still under Reduce Motion.</p>
          <CodeBlock code={snippets.motion} language="tsx" languages={[{ value: "tsx", label: "TSX" }]} lineNumbers={false} className="g-code g-code--short">{highlight(snippets.motion)}</CodeBlock>
        </section>
        <section id="d-tailwind" className="g-doc__sec">
          <h2>Tailwind and your own CSS</h2>
          <p className="g-p">All library CSS lives in the <code>lk</code> cascade layer, so your unlayered styles always win. With Tailwind v4, declare the order once:</p>
          <CodeBlock code={snippets.tailwind} language="css" languages={[{ value: "css", label: "CSS" }]} lineNumbers={false} className="g-code g-code--short">{snippets.tailwind}</CodeBlock>
          <p className="g-p g-p--muted">Class names are prefixed <code>lk-</code> (<code>lks-</code> social, <code>lkc-</code> commerce, <code>lkd-</code> dating, <code>lkm-</code> media, <code>lkv-</code> civic, <code>lkl-</code> landing pages, <code>lkh-</code> health, <code>lkai-</code> AI), so they won’t clash with yours.</p>
        </section>
        <section id="d-packages" className="g-doc__sec">
          <h2>Packages</h2>
          <div className="g-props__scroll">
            <table className="g-pkgs">
              <thead><tr><th scope="col">Package</th><th scope="col">What’s in it</th></tr></thead>
              <tbody>
                {[
                  ["@aadi-ui/core", "Tokens, springs, colour tones, glass, base styles"],
                  ["@aadi-ui/react", "Buttons, controls, overlays, menus, toolbars, charts, toasts, motion"],
                  ["@aadi-ui/react-three", "3D showpieces with 2D fallbacks"],
                  ["@aadi-ui/editor", "Document editor kit: chrome, review, insert, layout, collaboration, files, mobile"],
                  ["@aadi-ui/social", "Feeds, stories, video, profiles, messaging and calls"],
                  ["@aadi-ui/commerce", "Prices, product cards, cart, checkout, orders, loyalty, stores"],
                  ["@aadi-ui/dating", "Discover, connect, profile editing, safety, plans"],
                  ["@aadi-ui/media", "Music and video playback: controller, mini player, Now Playing, queue, lyrics, outputs, sleep timer, video controls"],
                ].map(([p, d]) => (
                  <tr key={p}>
                    <th scope="row"><code>{p}</code></th>
                    <td>{d}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <PhotoCredits />
      </article>
      <aside className="g-toc" aria-label="On this page">
        <p className="g-toc__h">On this page</p>
        <LayoutGroup id="g-toc-d">
          <ul>
            {toc.map((t) => (
              <li key={t.id}>
                <a href="#/docs" aria-current={active === t.id ? "location" : undefined} onClick={(ev) => { ev.preventDefault(); document.getElementById(t.id)?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>
                  {active === t.id && <motion.span layoutId="g-toc-bar" className="g-toc__bar" transition={glide} />}
                  {t.label}
                </a>
              </li>
            ))}
          </ul>
        </LayoutGroup>
      </aside>
    </div>
  );
}

/** Docs: who took the demo photos. One row per Pexels photo (a photo can appear in several crops). */
function PhotoCredits() {
  const photos = [...new Map(photoCredits.map((c) => [c.id, c])).values()].map((c) => ({ ...c, uses: photoCredits.filter((x) => x.id === c.id).map((x) => x.where) }));
  return (
    <section id="d-photos" className="g-doc__sec">
      <h2>Photo credits</h2>
      <p className="g-p">
        <a href={PEXELS_URL} target="_blank" rel="noreferrer">Photos provided by Pexels</a>
      </p>
      <p className="g-p g-p--muted">
        The product, food, place, lifestyle and portrait photos in the shop, social, calls, collaboration, editor, streaming, store and dating demos are used under the <a href={PEXELS_LICENSE_URL} target="_blank" rel="noreferrer">Pexels License</a>. Avatars are adult portraits, one face per name across the kits. Dating profiles keep a generated main picture: a real person&rsquo;s face is never shown as a dating profile with an invented name, age and bio, so their extra photos show people from behind, at a distance, in silhouette or just their hands.
        {!PHOTOS_ON && " This single-file preview shows the generated art and initials in their place; the photos load in the gallery build."}
      </p>
      <details className="g-credits">
        <summary>{photos.length} photos, {photoCredits.length} crops</summary>
        <ul>
          {photos.map((c) => (
            <li key={c.id}>
              <a href={c.url} target="_blank" rel="noreferrer">{c.photographer ? `Photo by ${c.photographer} on Pexels` : "Photo on Pexels"}</a>
              <span className="g-credits__use"> · {[...new Set(c.uses)].join(", ")}</span>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}

/* ================================================================== footer */
function Footer() {
  return (
    <footer className="g-footer">
      <div className="g-footer__in">
        <Logo />
        <nav aria-label="Footer" className="g-footer__nav">
          <a href="#/docs">Docs</a>
          <a href="#/components">Components</a>
          <a href="#/showcases">Showcases</a>
          <a href={GITHUB} target="_blank" rel="noreferrer">GitHub</a>
        </nav>
        <p>Pre-release. Working names. Demo people, products and places are made up.</p>
      </div>
    </footer>
  );
}

