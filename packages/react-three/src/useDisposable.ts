import { useEffect, useMemo, type DependencyList } from "react";

interface Disposable {
  dispose(): void;
}

/**
 * useMemo for Three.js resources: the previous value is disposed when deps
 * change and on unmount, so GPU memory is released instead of leaking.
 *
 * Note for React StrictMode (dev only): the effect runs cleanup once and
 * re-subscribes, so the object is disposed while still in use. Three.js
 * re-uploads disposed geometries/materials/textures on next render, so this
 * is safe for those types; avoid it for objects that cannot be revived.
 */
export function useDisposable<T extends Disposable>(factory: () => T, deps: DependencyList): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const value = useMemo(factory, deps);
  useEffect(() => () => value.dispose(), [value]);
  return value;
}
