/**
 * Stock photos for the gallery build (`pnpm gallery`, vite.gallery.config.ts).
 *
 * Each photo is its own file in the build (hashed URL), so nothing loads until an
 * `<img loading="lazy">` asks for it. The single-file preview (vite.config.ts) maps
 * `@photos` to `./off.ts` instead, so its inlined HTML stays small and its pages
 * show the generated art. Import from `@photos`, never from this file directly.
 */
import { photoAlt } from "./credits";

const files = import.meta.glob<string>("./**/*.webp", { eager: true, query: "?url", import: "default" });
const byName = new Map<string, string>();
for (const [path, url] of Object.entries(files)) byName.set(path.slice(2, -".webp".length), url);

/** True in the gallery build, false in the single-file preview. */
export const PHOTOS_ON = true;

/** URL of a photo by name (path from this folder without `.webp`, e.g. "people/mira"), or undefined. */
export function photo(name: string): string | undefined {
  return byName.get(name);
}

const fallbacks = new Map<string, string>();

/**
 * The photo's URL, or `fallback` (generated art) when there is none. If the photo
 * later fails to load, any `<img>` showing it switches to the fallback.
 */
export function photoOr(name: string, fallback: string): string {
  const url = byName.get(name);
  if (!url) return fallback;
  fallbacks.set(url, fallback);
  return url;
}

/** Portrait photo of a demo person (`people/<key>.webp`), or undefined (initials or generated art then). */
export function face(key: string): string | undefined {
  return byName.get(`people/${key}`);
}

/** Alt text for a photo, or undefined when photos are off. */
export function photoAltOf(name: string): string | undefined {
  return byName.has(name) ? photoAlt(name) || undefined : undefined;
}

// One capture-phase listener for every <img> in the page: a photo that fails to
// load is swapped for its generated art, or hidden so the gradient behind it shows.
if (typeof document !== "undefined") {
  const urls = new Set(byName.values());
  document.addEventListener(
    "error",
    (e) => {
      const img = e.target;
      if (!(img instanceof HTMLImageElement)) return;
      const src = img.getAttribute("src") ?? "";
      const alt = fallbacks.get(src);
      if (alt) img.src = alt;
      else if (urls.has(src)) img.style.visibility = "hidden";
    },
    true,
  );
}
