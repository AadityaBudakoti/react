/**
 * Layout maths shared by the media showpieces' DOM fallbacks and their WebGL scenes (batch 7c), so
 * the proxy buttons and the 3D objects land in the same place. No three.js here: the DOM shells
 * import this without pulling the renderer in.
 */

/** Vertical field of view of the pixel-perfect camera (matches CSS `perspective`). */
export const MEDIA3D_FOV = 30;

/** Camera distance for a viewport `h` px tall: 1 world unit = 1 CSS px on the z = 0 plane. */
export const cameraDistance = (h: number) => h / 2 / Math.tan((MEDIA3D_FOV * Math.PI) / 360);

/** Cover size for a cover-flow box. */
export const coverSize = (w: number, h: number) => Math.round(Math.max(80, Math.min(h * 0.6, w * 0.34)));

/** Where a cover sits for offset `o` from the centre (in items): x and z in px, rotateY in degrees. */
export function coverPose(o: number, s: number): { x: number; z: number; ry: number } {
  const a = Math.abs(o);
  const sg = Math.sign(o);
  const near = Math.min(a, 1);
  return { x: sg * (near * s * 0.74 + Math.max(0, a - 1) * s * 0.3), z: -near * s * 0.6 - Math.max(0, a - 1) * s * 0.05, ry: -sg * near * 60 };
}

/** One step of a critically damped-ish spring toward `target` (returns true while moving). */
export function springStep(st: { v: number; x: number }, target: number, dt: number, k = 170, c = 26): boolean {
  const d = Math.min(dt, 1 / 30);
  const f = -k * (st.x - target) - c * st.v;
  st.v += f * d;
  st.x += st.v * d;
  if (Math.abs(st.x - target) < 0.0005 && Math.abs(st.v) < 0.0005) {
    st.x = target;
    st.v = 0;
    return false;
  }
  return true;
}
