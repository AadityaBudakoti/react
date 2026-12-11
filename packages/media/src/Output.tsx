import { useEffect, useId, useState } from "react";
import { Slider, cx } from "@aadi-ui/react";
import { useMediaController, type MediaInput } from "./controller";
import { MediaIcon, type MediaIconName } from "./icons";

/** Kinds of output, for the icon. */
export type OutputKind = "device" | "phone" | "speaker" | "headphones" | "tv" | "car";

/** One output device. */
export interface OutputDevice {
  /** Stable id. */
  id: string;
  /** Name ("Living Room", "This device"). */
  name: string;
  /** Icon kind. Default "speaker". */
  kind?: OutputKind;
  /** Second line ("Connected", "Battery 80%"). */
  detail?: string;
  /** Device volume 0–1, when it has its own. */
  volume?: number;
  /** Browser audio output id for `setSinkId` (from `useAudioOutputs`). */
  sinkId?: string;
  /** Can't be picked right now (says `detail` as the reason). */
  disabled?: boolean;
}

const ICON: Record<OutputKind, MediaIconName> = { device: "phone", phone: "phone", speaker: "speaker", headphones: "headphones", tv: "tv", car: "car" };

/** True when the browser can route an element's audio to another output (`setSinkId`). */
export function supportsSinkId(): boolean {
  return typeof HTMLMediaElement !== "undefined" && "setSinkId" in HTMLMediaElement.prototype;
}

/**
 * The browser's audio outputs (`enumerateDevices`, "audiooutput"), as `OutputDevice`s with a
 * `sinkId`. Empty where unsupported. Names may be blank until the page has microphone
 * permission (browser privacy rule); those get "Output 1", "Output 2"…
 */
export function useAudioOutputs(): OutputDevice[] {
  const [list, setList] = useState<OutputDevice[]>([]);
  useEffect(() => {
    const md = typeof navigator !== "undefined" ? navigator.mediaDevices : undefined;
    if (!md?.enumerateDevices || !supportsSinkId()) return;
    let live = true;
    const read = () =>
      md
        .enumerateDevices()
        .then((ds) => {
          if (!live) return;
          const outs = ds.filter((d) => d.kind === "audiooutput");
          setList(outs.map((d, i) => ({ id: `sink:${d.deviceId}`, name: d.label || (d.deviceId === "default" ? "System default" : `Output ${i + 1}`), kind: /head|ear|bud/i.test(d.label) ? "headphones" : "speaker", sinkId: d.deviceId })));
        })
        .catch(() => {});
    void read();
    md.addEventListener?.("devicechange", read);
    return () => {
      live = false;
      md.removeEventListener?.("devicechange", read);
    };
  }, []);
  return list;
}

/** Props for `OutputPicker`. */
export interface OutputPickerProps {
  /** Devices to list. */
  devices: OutputDevice[];
  /** Selected device id. */
  value: string;
  /** Called with the picked device id. */
  onValueChange: (id: string) => void;
  /** Per-device volume changes. Omit to hide the sliders. */
  onVolumeChange?: (id: string, volume: number) => void;
  /** The media element: devices with a `sinkId` are applied with `setSinkId` where supported. */
  media?: MediaInput;
  /** Heading. Default "Audio output". */
  title?: string;
  /** Level of the heading. Default 3; use 2 on a page of its own. */
  headingLevel?: 2 | 3 | 4;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * A generic output list (this device, speakers, headphones, TV) with a volume per device. It is
 * plain UI fed by props; devices that carry a `sinkId` are really switched with `setSinkId`
 * (feature-detected). Put it in a popover or a `BottomSheet`.
 */
export function OutputPicker({ devices, value, onValueChange, onVolumeChange, media, title = "Audio output", headingLevel = 3, className }: OutputPickerProps) {
  const H = `h${headingLevel}` as "h3";
  const c = useMediaController(media);
  const name = useId();
  const headId = useId();
  const [status, setStatus] = useState("");
  const pick = async (d: OutputDevice) => {
    if (d.disabled) return;
    onValueChange(d.id);
    const el = c.el as (HTMLMediaElement & { setSinkId?: (id: string) => Promise<void> }) | null;
    if (d.sinkId != null && el?.setSinkId) {
      try {
        await el.setSinkId(d.sinkId);
        setStatus(`Playing on ${d.name}.`);
      } catch {
        setStatus(`Couldn’t switch to ${d.name}.`);
      }
    } else setStatus(`Playing on ${d.name}.`);
  };
  return (
    <div className={cx("lkm-out", className)} role="group" aria-labelledby={headId}>
      <H id={headId} className="lkm-out__h">{title}</H>
      <ul className="lkm-out__list">
        {devices.map((d) => {
          const on = d.id === value;
          return (
            <li key={d.id} className="lkm-out__row" data-on={on || undefined} data-disabled={d.disabled || undefined}>
              <label className="lkm-out__pick">
                <input type="radio" name={name} className="lk-sr-only" checked={on} disabled={d.disabled} onChange={() => void pick(d)} />
                <span className="lkm-out__icon" aria-hidden="true">
                  <MediaIcon name={ICON[d.kind ?? "speaker"]} size={22} />
                </span>
                <span className="lkm-out__text">
                  <span className="lkm-out__name">{d.name}</span>
                  {d.detail && <span className="lkm-out__detail">{d.detail}</span>}
                </span>
                <span className="lkm-out__check" aria-hidden="true">{on && <MediaIcon name="check" size={20} />}</span>
              </label>
              {on && onVolumeChange && d.volume != null && (
                <div className="lkm-out__vol">
                  <MediaIcon name="volumeLow" size={16} />
                  <Slider aria-label={`${d.name} volume`} value={Math.round(d.volume * 100)} min={0} max={100} step={5} onValueChange={(v) => onVolumeChange(d.id, v / 100)} formatValue={(v) => `${v}%`} />
                  <MediaIcon name="volumeHigh" size={16} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="lk-sr-only" role="status">{status}</p>
    </div>
  );
}
