import { useEffect, useRef, useState, type RefObject } from "react";

/**
 * Reads a CSS custom property (e.g. "--lk-blue-fill") from an element and keeps it
 * in sync with theme changes, so WebGL colours match the DOM in light and dark.
 */
export function useCssVar(ref: RefObject<HTMLElement | null>, name: string, fallback = "#0070ee"): string {
  const [value, setValue] = useState(fallback);
  useEffect(() => {
    const read = () => {
      const el = ref.current;
      if (!el) return;
      const v = getComputedStyle(el).getPropertyValue(name).trim();
      if (v) setValue((prev) => (prev === v ? prev : v));
    };
    read();
    // Theme switches arrive as attribute changes up the tree or an OS colour-scheme change.
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ["data-lk-theme", "data-tone", "class", "style"] });
    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    mql.addEventListener?.("change", read);
    return () => {
      mo.disconnect();
      mql.removeEventListener?.("change", read);
    };
  }, [ref, name]);
  return value;
}

/**
 * True while the element is on screen and the tab is visible. Use it to stop a
 * Canvas from rendering at all (frameloop="never") when nobody can see it.
 */
export function useVisible(ref: RefObject<HTMLElement | null>): boolean {
  const [onScreen, setOnScreen] = useState(true);
  const [pageVisible, setPageVisible] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((e) => setOnScreen(!!e[e.length - 1]?.isIntersecting), { rootMargin: "100px" });
    io.observe(el);
    const onVis = () => setPageVisible(document.visibilityState !== "hidden");
    document.addEventListener("visibilitychange", onVis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [ref]);
  return onScreen && pageVisible;
}

/** Latest value in a ref, for use inside useFrame without re-subscribing. */
export function useLatest<T>(value: T) {
  const r = useRef(value);
  r.current = value;
  return r;
}
