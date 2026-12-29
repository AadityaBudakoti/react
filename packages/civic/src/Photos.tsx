import { useEffect, useId, useRef, useState } from "react";
import { Button, cx, useControllableState } from "@aadi-ui/react";
import { CameraIcon, CloseIcon, ImageIcon } from "@aadi-ui/icons";
import { useCivic } from "./lang";
import type { PhotoItem } from "./types";
import { uid } from "./utils";
import "./civic.css";

/** Redraws a photo as a fresh JPEG: smaller, upright, and without GPS or any other hidden data. */
export async function cleanPhoto(file: Blob, maxSide = 1600, quality = 0.82): Promise<Blob> {
  let src: ImageBitmap | HTMLImageElement, w: number, h: number, done = () => {};
  try {
    const b = await createImageBitmap(file, { imageOrientation: "from-image" });
    src = b; w = b.width; h = b.height; done = () => b.close();
  } catch {
    const url = URL.createObjectURL(file), img = new Image();
    done = () => URL.revokeObjectURL(url);
    try { img.src = url; await img.decode(); } catch (e) { done(); throw e; }
    src = img; w = img.naturalWidth; h = img.naturalHeight;
  }
  try {
    if (!w || !h) throw new Error("empty image");
    const k = Math.min(1, maxSide / Math.max(w, h)), c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    const g = c.getContext("2d");
    if (!g) throw new Error("no canvas");
    g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(src, 0, 0, c.width, c.height);
    return await new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("encode"))), "image/jpeg", quality));
  } finally { done(); }
}

export interface EvidencePhotosProps {
  /** Photos (controlled). */
  value?: PhotoItem[];
  defaultValue?: PhotoItem[];
  onValueChange?: (photos: PhotoItem[]) => void;
  /** Most photos allowed. Default 3. */
  max?: number;
  /** Largest file accepted before shrinking, in bytes. Default 25 MB. */
  maxSize?: number;
  /** Longest side after shrinking, in px. Default 1600. */
  maxSide?: number;
  /** Visible label. Default "Photos". */
  label?: string;
  className?: string;
}

/**
 * Photos as evidence, from the camera or the gallery. Each one is shrunk and
 * redrawn before you get it, so the location hidden in phone photos never leaves
 * the device. Problems are named file by file.
 */
export function EvidencePhotos({ value, defaultValue = [], onValueChange, max = 3, maxSize = 25e6, maxSide = 1600, label, className }: EvidencePhotosProps) {
  const { s, num } = useCivic();
  const [photos, setPhotos] = useControllableState(value, defaultValue, onValueChange, "EvidencePhotos");
  const [errors, setErrors] = useState<string[]>([]);
  const now = useRef(photos), seen = useRef(new Map<string, string>()), alive = useRef(true), made = useRef(new Set<string>());
  const cam = useRef<HTMLInputElement>(null), pick = useRef<HTMLInputElement>(null), list = useRef<HTMLUListElement>(null);
  const id = useId();
  now.current = photos;
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const put = (next: PhotoItem[]) => { now.current = next; setPhotos(next); };

  const add = async (files: File[]) => {
    const bad: string[] = [], good: { item: PhotoItem; file: File }[] = [];
    let room = max - now.current.length;
    for (const f of files) {
      const name = f.name || s("photoN", { n: 1 }), key = `${f.name}|${f.size}|${f.lastModified}`;
      const known = seen.current.get(key);
      if (f.type ? !f.type.startsWith("image/") : !/\.(jpe?g|png|webp|gif|heic|heif|avif|bmp)$/i.test(name)) bad.push(s("errType", { name }));
      else if (!f.size) bad.push(s("errEmpty", { name }));
      else if (f.size > maxSize) bad.push(s("errBig", { name, max: `${num(Math.round(maxSize / 1e6))} MB` }));
      else if ((known && now.current.some((p) => p.id === known)) || good.some((g) => g.item.id === known)) bad.push(s("errSame", { name }));
      else if (room <= 0) bad.push(s("errMany", { n: num(max), name }));
      else { room--; const item: PhotoItem = { id: uid(), name, src: "", status: "preparing" }; seen.current.set(key, item.id); good.push({ item, file: f }); }
    }
    setErrors(bad);
    if (good.length) put([...now.current, ...good.map((g) => g.item)]);
    // One at a time: several 12-megapixel photos at once can crash a cheap phone.
    for (const { item, file } of good) {
      try {
        const blob = await cleanPhoto(file, maxSide);
        if (!alive.current || !now.current.some((p) => p.id === item.id)) continue;
        const src = URL.createObjectURL(blob);
        made.current.add(src);
        put(now.current.map((p) => (p.id === item.id ? { ...p, blob, src, status: "ready" } : p)));
      } catch {
        if (!alive.current) return;
        seen.current.forEach((v, k) => v === item.id && seen.current.delete(k));
        if (now.current.some((p) => p.id === item.id)) { put(now.current.filter((p) => p.id !== item.id)); setErrors((e) => [...e, s("errRead", { name: item.name })]); }
      }
    }
  };
  const remove = (p: PhotoItem, i: number) => {
    if (made.current.delete(p.src)) URL.revokeObjectURL(p.src);
    put(now.current.filter((x) => x.id !== p.id)); setErrors([]);
    requestAnimationFrame(() => { const b = list.current?.querySelectorAll("button"); const next = b?.[Math.min(i, b.length - 1)] ?? document.getElementById(`${id}-pick`); (next as HTMLElement | null)?.focus(); });
  };
  const input = (ref: typeof cam, camera: boolean) => (
    <input ref={ref} type="file" accept="image/*" hidden multiple={!camera && max > 1} {...(camera ? { capture: "environment" as const } : null)} data-camera={camera || undefined}
      onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ""; void add(f); }} />
  );
  const full = photos.length >= max;
  return (
    <div className={cx("lkv-photos", className)} role="group" aria-labelledby={`${id}-l`} aria-describedby={`${id}-h`}
      onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) e.preventDefault(); }}
      onDrop={(e) => { if (e.dataTransfer.files.length) { e.preventDefault(); void add([...e.dataTransfer.files]); } }}>
      <span className="lkv-label" id={`${id}-l`}>{label ?? s("photos")} <small>{s("optional")}</small></span>
      <p className="lkv-hint" id={`${id}-h`}>{s("photosHint", { n: num(max) })}</p>
      {photos.length > 0 && (
        <ul ref={list} className="lkv-photos__list">
          {photos.map((p, i) => (
            <li key={p.id} data-status={p.status}>
              {p.src ? <img src={p.src} alt={s("photoN", { n: num(i + 1) })} /> : <span className="lkv-photos__wait"><i aria-hidden="true" />{s("preparing")}</span>}
              <button type="button" aria-label={`${s("remove")}: ${s("photoN", { n: num(i + 1) })}`} onClick={() => remove(p, i)}><CloseIcon size={14} weight="bold" /></button>
            </li>
          ))}
        </ul>
      )}
      <div className="lkv-photos__add">
        <span className="lkv-touch"><Button variant="tinted" tone="blue" disabled={full} leadingIcon={<CameraIcon size={18} />} onClick={() => cam.current?.click()}>{s("takePhoto")}</Button></span>
        <Button id={`${id}-pick`} variant="tinted" tone="gray" disabled={full} leadingIcon={<ImageIcon size={18} />} onClick={() => pick.current?.click()}>{s("choosePhotos")}</Button>
        {input(cam, true)}{input(pick, false)}
      </div>
      <div role="status" className="lkv-hint">{full ? s("photosFull") : photos.length ? s("photosLeft", { n: num(max - photos.length) }) : ""}</div>
      <div role="alert" className="lkv-errors">{errors.map((e, i) => <p key={i}>{e}</p>)}</div>
      <p className="lkv-hint">{s("photosPrivacy")}</p>
    </div>
  );
}
