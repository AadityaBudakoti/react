/**
 * `@photos` in the single-file preview (vite.config.ts): no photos, so the inlined
 * HTML stays small and every page shows its generated art. Same API as ./index.ts.
 */
export const PHOTOS_ON = false;
export function photo(_name: string): string | undefined {
  return undefined;
}
export function photoOr(_name: string, fallback: string): string {
  return fallback;
}
export function face(_key: string): string | undefined {
  return undefined;
}
export function photoAltOf(_name: string): string | undefined {
  return undefined;
}
