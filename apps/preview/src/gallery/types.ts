import type { ComponentType } from "react";

export type Category = "foundations" | "effects" | "buttons" | "forms" | "navigation" | "menus" | "overlays" | "feedback" | "data" | "cards" | "media" | "screens" | "3d" | "charts" | "layout" | "scheduling" | "icons" | "shaders";
export type Area = "core" | "editor" | "social" | "calls" | "commerce" | "dating" | "media" | "icons" | "shaders" | "civic" | "landing" | "health" | "ai";
export type Framework = "react" | "r3f" | "three";

/** How the preview is framed. */
export type Stage =
  | "center" // centred on a plain surface
  | "wide" // full width, top-aligned (editor windows, tables)
  | "screen" // inside a 390-wide phone screen (mobile UI, contained sheets)
  | "dark" // centred on a dark surface (call controls)
  | "photo" // centred on a gradient "photo" (glass)
  | "canvas"; // full bleed, no padding (3D)

export interface DemoProps {
  /** True when rendered small inside a grid card: show the most telling state, no timers that matter. */
  thumb?: boolean;
}

export interface Meta {
  id: string;
  /** Name of the exported demo function in the same file. */
  fn: string;
  title: string;
  summary: string;
  cat: Category;
  /** props.json keys, e.g. "react/Button". The first one is the headline component. */
  components: string[];
  stage?: Stage;
  /** Preview height on the detail page (px). Default 360. */
  height?: number;
  /** Grid card: live (default) or a poster (3D, so we never open dozens of WebGL contexts). */
  thumb?: "live" | "poster";
  /** Grid card scale (default depends on the stage). */
  scale?: number;
  fw?: Framework[];
  area?: Area;
  batch?: string;
  isNew?: boolean;
  featured?: boolean;
  tags?: string[];
  /** Short "what's handled" list shown under the preview. */
  notes?: string[];
  /** Keyboard / screen reader notes. */
  a11y?: string[];
}

export interface FileDefaults {
  area: Area;
  pkg: string;
  batch: string;
  fw?: Framework[];
}

export interface Entry extends Required<Pick<Meta, "id" | "fn" | "title" | "summary" | "cat" | "components">> {
  stage: Stage;
  height: number;
  thumb: "live" | "poster";
  scale?: number;
  fw: Framework[];
  area: Area;
  pkg: string;
  batch: string;
  isNew: boolean;
  featured: boolean;
  tags: string[];
  notes: string[];
  a11y: string[];
  file: string;
  Demo: ComponentType<DemoProps>;
  /** Position in the overall order (for "Recommended" sort and prev/next). */
  order: number;
}

export const CATEGORIES: { id: Category; label: string; blurb: string }[] = [
  { id: "foundations", label: "Foundations", blurb: "Colour, glass and motion the rest is built on." },
  { id: "buttons", label: "Buttons", blurb: "Actions, toggles and steppers." },
  { id: "forms", label: "Forms", blurb: "Inputs, pickers and real form controls." },
  { id: "navigation", label: "Navigation", blurb: "Tabs, bars, steps and switches." },
  { id: "menus", label: "Menus & toolbars", blurb: "Menus, toolbars and command surfaces." },
  { id: "overlays", label: "Overlays", blurb: "Dialogs, sheets, popovers and tooltips." },
  { id: "feedback", label: "Feedback", blurb: "Toasts, banners and status." },
  { id: "data", label: "Data display", blurb: "Numbers, tables, badges and trees." },
  { id: "charts", label: "Charts", blurb: "Bars, lines, parts of a whole, heatmaps, gauges and rings." },
  { id: "layout", label: "Layout & boards", blurb: "Panels, scroll areas, boards and sortable lists." },
  { id: "scheduling", label: "Scheduling", blurb: "Calendars and timelines." },
  { id: "cards", label: "Cards & lists", blurb: "Cards, rows, feeds and browsers." },
  { id: "media", label: "Media", blurb: "Stories, video, voice and photos." },
  { id: "screens", label: "Screens", blurb: "Whole screens and multi-step flows." },
  { id: "effects", label: "Effects", blurb: "Text animations, backgrounds, spotlight cards, marquees and scroll effects. Calm by default." },
  { id: "icons", label: "Icons", blurb: "Static and animated icons." },
  { id: "shaders", label: "Shaders", blurb: "Animated backgrounds and image effects on the GPU, each with a still fallback." },
  { id: "3d", label: "3D", blurb: "WebGL showpieces, each with a 2D fallback." },
];

export const AREAS: { id: Area; label: string }[] = [
  { id: "core", label: "Core" },
  { id: "editor", label: "Editor" },
  { id: "social", label: "Social" },
  { id: "calls", label: "Calls" },
  { id: "commerce", label: "Commerce" },
  { id: "dating", label: "Dating" },
  { id: "media", label: "Media" },
  { id: "icons", label: "Icons" },
  { id: "shaders", label: "Shaders" },
  { id: "civic", label: "Civic" },
  { id: "landing", label: "Landing pages" },
  { id: "health", label: "Health" },
  { id: "ai", label: "AI" },
];

export const FRAMEWORKS: { id: Framework; label: string; long: string }[] = [
  { id: "react", label: "React", long: "React DOM" },
  { id: "r3f", label: "R3F", long: "React Three Fiber" },
  { id: "three", label: "Three.js", long: "Plain Three.js" },
];

export const catLabel = (c: Category) => CATEGORIES.find((x) => x.id === c)?.label ?? c;
export const areaLabel = (a: Area) => AREAS.find((x) => x.id === a)?.label ?? a;
