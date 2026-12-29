import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { DemoProps, Entry, FileDefaults, Meta } from "./types";
import propsJson from "./props.json";
import * as coreMeta from "./meta/core";
import * as threeMeta from "./meta/three";
import * as editorMeta from "./meta/editor";
import * as socialMeta from "./meta/social";
import * as callsMeta from "./meta/calls";
import * as commerceMeta from "./meta/commerce";
import * as datingMeta from "./meta/dating";
import * as mediaMeta from "./meta/media";
import * as formsMeta from "./meta/forms";
import * as shellMeta from "./meta/shell";
import * as effectsMeta from "./meta/effects";
import * as actionsMeta from "./meta/actions";
import * as generalMeta from "./meta/general";
import * as iconsMeta from "./meta/icons";
import * as shadersMeta from "./meta/shaders";
import * as civicMeta from "./meta/civic";
import * as landingMeta from "./meta/landing";
import * as aiMeta from "./meta/ai";
import * as healthMeta from "./meta/health";
import * as three10Meta from "./meta/three10";

export interface PropDoc {
  name: string;
  type: string;
  required: boolean;
  default: string | null;
  description: string | null;
}
export interface ComponentDoc {
  name: string;
  pkg: string;
  props: PropDoc[];
  inheritsDom: boolean;
}
export const componentDocs = propsJson as Record<string, ComponentDoc>;

type DemoModule = Record<string, unknown>;

/**
 * Each demo file is its own chunk: it downloads the first time one of its demos
 * is shown (card scrolled into view or page opened), and its source text only
 * when the Code tab opens.
 */
const files: { key: string; meta: { meta: Meta[]; defaults: FileDefaults }; load: () => Promise<DemoModule>; src: () => Promise<string> }[] = [
  { key: "core", meta: coreMeta, load: () => import("./demos/core"), src: () => import("./demos/core.tsx?raw").then((m) => m.default) },
  { key: "actions", meta: actionsMeta, load: () => import("./demos/actions"), src: () => import("./demos/actions.tsx?raw").then((m) => m.default) },
  { key: "forms", meta: formsMeta, load: () => import("./demos/forms"), src: () => import("./demos/forms.tsx?raw").then((m) => m.default) },
  { key: "shell", meta: shellMeta, load: () => import("./demos/shell"), src: () => import("./demos/shell.tsx?raw").then((m) => m.default) },
  { key: "general", meta: generalMeta, load: () => import("./demos/general"), src: () => import("./demos/general.tsx?raw").then((m) => m.default) },
  { key: "effects", meta: effectsMeta, load: () => import("./demos/effects"), src: () => import("./demos/effects.tsx?raw").then((m) => m.default) },
  { key: "icons", meta: iconsMeta, load: () => import("./demos/icons"), src: () => import("./demos/icons.tsx?raw").then((m) => m.default) },
  { key: "shaders", meta: shadersMeta, load: () => import("./demos/shaders"), src: () => import("./demos/shaders.tsx?raw").then((m) => m.default) },
  { key: "editor", meta: editorMeta, load: () => import("./demos/editor"), src: () => import("./demos/editor.tsx?raw").then((m) => m.default) },
  { key: "social", meta: socialMeta, load: () => import("./demos/social"), src: () => import("./demos/social.tsx?raw").then((m) => m.default) },
  { key: "calls", meta: callsMeta, load: () => import("./demos/calls"), src: () => import("./demos/calls.tsx?raw").then((m) => m.default) },
  { key: "ai", meta: aiMeta, load: () => import("./demos/ai"), src: () => import("./demos/ai.tsx?raw").then((m) => m.default) },
  { key: "health", meta: healthMeta, load: () => import("./demos/health"), src: () => import("./demos/health.tsx?raw").then((m) => m.default) },
  { key: "landing", meta: landingMeta, load: () => import("./demos/landing"), src: () => import("./demos/landing.tsx?raw").then((m) => m.default) },
  { key: "civic", meta: civicMeta, load: () => import("./demos/civic"), src: () => import("./demos/civic.tsx?raw").then((m) => m.default) },
  { key: "commerce", meta: commerceMeta, load: () => import("./demos/commerce"), src: () => import("./demos/commerce.tsx?raw").then((m) => m.default) },
  { key: "dating", meta: datingMeta, load: () => import("./demos/dating"), src: () => import("./demos/dating.tsx?raw").then((m) => m.default) },
  { key: "media", meta: mediaMeta, load: () => import("./demos/media"), src: () => import("./demos/media.tsx?raw").then((m) => m.default) },
  { key: "three10", meta: three10Meta, load: () => import("./demos/three10"), src: () => import("./demos/three10.tsx?raw").then((m) => m.default) },
  { key: "three", meta: threeMeta, load: () => import("./demos/three"), src: () => import("./demos/three.tsx?raw").then((m) => m.default) },
];

const loaded = new Map<string, Promise<DemoModule>>();
const loadFile = (key: string) => {
  let p = loaded.get(key);
  if (!p) {
    p = files.find((f) => f.key === key)!.load();
    loaded.set(key, p);
  }
  return p;
};
/** Start downloading a demo file early (e.g. on hover of a link). */
export const preload = (e: Entry) => void loadFile(e.file);

const srcCache = new Map<string, Promise<string>>();
export const sourceOf = (file: string) => {
  let p = srcCache.get(file);
  if (!p) {
    p = files.find((f) => f.key === file)!.src();
    srcCache.set(file, p);
  }
  return p;
};

export const entries: Entry[] = files
  .flatMap(({ key, meta: { meta, defaults } }) =>
    meta.map((m) => {
      const Demo: LazyExoticComponent<ComponentType<DemoProps>> = lazy(() =>
        loadFile(key).then((mod) => {
          const D = mod[m.fn] as ComponentType<DemoProps> | undefined;
          if (!D) throw new Error(`Demo ${m.fn} missing in ${key}`);
          return { default: D };
        }),
      );
      return {
        id: m.id,
        fn: m.fn,
        title: m.title,
        summary: m.summary,
        cat: m.cat,
        components: m.components,
        stage: m.stage ?? (m.cat === "3d" ? "canvas" : "center"),
        height: m.height ?? 360,
        thumb: m.thumb ?? (m.cat === "3d" ? "poster" : "live"),
        scale: m.scale,
        fw: m.fw ?? defaults.fw ?? ["react"],
        area: m.area ?? defaults.area,
        pkg: componentDocs[m.components[0] ?? ""]?.pkg ?? defaults.pkg,
        batch: m.batch ?? defaults.batch,
        isNew: m.isNew ?? false,
        featured: m.featured ?? false,
        tags: m.tags ?? [],
        notes: m.notes ?? [],
        a11y: m.a11y ?? [],
        file: key,
        Demo,
        order: 0,
      } satisfies Entry;
    }),
  )
  .map((e, i) => ({ ...e, order: i }));

if (import.meta.env.DEV) {
  const seen = new Set<string>();
  for (const e of entries) {
    if (seen.has(e.id)) console.error(`Duplicate gallery id: ${e.id}`);
    seen.add(e.id);
    for (const c of e.components) if (!componentDocs[c]) console.warn(`${e.id}: no props for ${c}`);
  }
}

export const byId = new Map(entries.map((e) => [e.id, e]));

/** Packages a demo's headline components come from, for the install line. */
export function packagesOf(e: Entry): string[] {
  const set = new Set(e.components.map((c) => componentDocs[c]?.pkg).filter((x): x is string => !!x));
  if (!set.size) set.add(e.pkg);
  return [...set];
}
