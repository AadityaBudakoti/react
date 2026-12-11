/**
 * Downloads: a page of downloaded and downloading titles with progress, pause / resume / cancel,
 * errors with retry, expiry notices, a storage bar, a Smart downloads switch and an empty state.
 * Driven entirely by props: the app owns the downloads.
 */
import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from "react";
import { EmptyState, ProgressBar, Switch, cx, formatBytes, useNow } from "@aadi-ui/react";
import { MediaIcon } from "../icons";
import { CardArt, plainArt } from "./Rows";
import { Announcer, daysUntil, useAnnouncer, type BrowseTitle } from "./shared";

/** One download. */
export interface DownloadItem {
  /** Stable id. */
  id: string;
  /** The title (art and name). */
  title: BrowseTitle;
  /** Second line ("S1 · E3 · Night Shift"). */
  subtitle?: string;
  /** State. */
  status: "queued" | "downloading" | "paused" | "done" | "error";
  /** 0–1 while downloading or paused. */
  progress?: number;
  /** Size in bytes (full size). */
  bytes?: number;
  /** Picture quality ("HD", "SD", "4K"). */
  quality?: string;
  /** When the licence runs out (ms or ISO). Past = expired. */
  expiresAt?: number | string;
  /** Error message for `status: "error"` ("Not enough storage"). */
  error?: string;
}

/** Storage numbers in bytes. */
export interface DownloadStorage {
  /** Used by this app's downloads. */
  app: number;
  /** Used by everything else. */
  other: number;
  /** Free. */
  free: number;
}

/** What a row's buttons ask for. */
export type DownloadAction = "pause" | "resume" | "cancel" | "retry" | "delete" | "play" | "renew";

/** Props for `Downloads`. */
export interface DownloadsProps {
  /** Downloads in order. */
  items: DownloadItem[];
  /** Called for a row's buttons. */
  onAction?: (item: DownloadItem, action: DownloadAction) => void;
  /** Storage numbers. Omit to hide the bar. */
  storage?: DownloadStorage;
  /** Smart downloads on (controlled). Omit `onSmartChange` to hide the switch. */
  smart?: boolean;
  /** Called with the new Smart downloads state. */
  onSmartChange?: (on: boolean) => void;
  /** Offline: downloaded titles still play; others say so. */
  offline?: boolean;
  /** Empty-state action ("Find something to download"). */
  onBrowse?: () => void;
  /** Clock for expiry (ms). Pass for stable previews and tests. Default Date.now() after mount. */
  now?: number;
  /** Locale for sizes. Default "en-IN". */
  locale?: string;
  /** Heading level of the page title. Default 2. */
  headingLevel?: 2 | 3;
  /** Page title. Default "Downloads". */
  heading?: string;
  /** Extra class on the root element. */
  className?: string;
}

function expiry(at: DownloadItem["expiresAt"], now: number | null): { text: string; tone: "warn" | "bad" | null } | null {
  if (at == null || now == null) return null;
  const d = daysUntil(at, now);
  if (d == null) return null;
  if (d <= 0) return { text: "Expired", tone: "bad" };
  if (d === 1) return { text: "Expires tomorrow", tone: "warn" };
  return { text: `Expires in ${d} days`, tone: d <= 3 ? "warn" : null };
}

function Btn({ icon, label, onClick, children }: { icon: "pause" | "play" | "close" | "retry" | "trash"; label: string; onClick: () => void; children?: ReactNode }) {
  return (
    <button type="button" className="lkm-dl__btn" aria-label={label} onClick={onClick}>
      <MediaIcon name={icon} size={icon === "pause" || icon === "play" ? 16 : 18} />
      {children}
    </button>
  );
}

/**
 * Downloads page. Progress is a real progressbar per row (named with the title) and is never
 * announced; actions and completions are, once ("Night Ferry downloaded"). Expired downloads
 * offer Renew, errors offer Retry, and offline mode keeps playable rows enabled.
 */
export function Downloads({ items, onAction, storage, smart, onSmartChange, offline, onBrowse, now, locale = "en-IN", headingLevel = 2, heading = "Downloads", className }: DownloadsProps) {
  const [msg, say] = useAnnouncer();
  const hid = useId();
  const live = useNow(60_000, now == null);
  const t = now ?? live;
  // Announce completions and failures once (not progress).
  const prev = useRef<Map<string, DownloadItem["status"]>>(new Map());
  useEffect(() => {
    const m = prev.current;
    for (const it of items) {
      const was = m.get(it.id);
      if (was && was !== it.status) {
        if (it.status === "done") say(`${it.title.title} downloaded`);
        else if (it.status === "error") say(`${it.title.title} couldn’t download${it.error ? `: ${it.error}` : ""}`);
      }
      m.set(it.id, it.status);
    }
  }, [items, say]);
  const act = (it: DownloadItem, a: DownloadAction) => {
    onAction?.(it, a);
    const name = it.title.title;
    const said: Partial<Record<DownloadAction, string>> = { pause: `Paused ${name}`, resume: `Resuming ${name}`, cancel: `Cancelled ${name}`, retry: `Retrying ${name}`, delete: `Deleted ${name}`, renew: `Renewing ${name}` };
    if (said[a]) say(said[a]!);
  };
  const H = `h${headingLevel}` as "h2";
  const total = storage ? storage.app + storage.other + storage.free : 0;
  const pct = (n: number) => (total ? (n / total) * 100 : 0);

  return (
    <section className={cx("lkm-dls", className)} aria-labelledby={hid}>
      <div className="lkm-dls__head">
        <H id={hid} className="lkm-dls__h">{heading}</H>
        {onSmartChange && (
          <div className="lkm-dls__smart">
            <Switch checked={!!smart} onCheckedChange={onSmartChange} aria-describedby={`${hid}-sd`}>
              <span className="lkm-dls__sl"><MediaIcon name="sparkle" size={16} /> Smart downloads</span>
            </Switch>
            <p id={`${hid}-sd`} className="lkm-dls__hint">Deletes an episode you’ve finished and downloads the next one, on Wi‑Fi only.</p>
          </div>
        )}
      </div>
      {offline && (
        <p className="lkm-dls__off" role="status">
          <MediaIcon name="offline" size={18} /> You’re offline. Downloaded titles still play.
        </p>
      )}
      {items.length === 0 ? (
        <EmptyState size="md" headingLevel={headingLevel === 2 ? 3 : 4} icon={<MediaIcon name="download" size={22} />} title="No downloads yet" primaryAction={onBrowse ? <button type="button" className="lkm-btn" data-kind="accent" onClick={onBrowse}>Find something to download</button> : undefined}>
          Download films and shows to watch on a plane, a train or anywhere without a connection.
        </EmptyState>
      ) : (
        <ul className="lkm-dl__list">
          {items.map((it) => {
            const ex = expiry(it.expiresAt, t);
            const expired = ex?.tone === "bad";
            const p = Math.max(0, Math.min(1, it.progress ?? 0));
            const size = it.bytes ? formatBytes(it.bytes, locale) : "";
            const done = it.status === "done" && !expired;
            const name = it.title.title;
            return (
              <li key={it.id} className="lkm-dl" data-status={expired ? "expired" : it.status}>
                <button type="button" className="lkm-dl__art" disabled={!done} onClick={() => act(it, "play")} aria-label={done ? `Play ${name}${it.subtitle ? `, ${it.subtitle}` : ""}` : `${name}${it.subtitle ? `, ${it.subtitle}` : ""}`}>
                  <CardArt title={plainArt(it.title)} variant="landscape" />
                  {done && (
                    <span className="lkm-cw__play" aria-hidden="true">
                      <span><MediaIcon name="play" size={18} /></span>
                    </span>
                  )}
                </button>
                <div className="lkm-dl__text">
                  <p className="lkm-dl__t">{name}</p>
                  {it.subtitle && <p className="lkm-dl__s">{it.subtitle}</p>}
                  {it.status === "downloading" || it.status === "paused" || it.status === "queued" ? (
                    <>
                      <ProgressBar size="sm" value={it.status === "queued" ? null : p * 100} label={`Downloading ${name}`} tone="blue" className="lkm-dl__bar" formatValue={() => `${Math.round(p * 100)}%`} />
                      <p className="lkm-dl__s">
                        {it.status === "queued" ? "Waiting…" : it.status === "paused" ? `Paused · ${Math.round(p * 100)}%` : `${Math.round(p * 100)}%`}
                        {it.bytes ? ` · ${formatBytes(it.bytes * p, locale)} of ${size}` : ""}
                        {offline && it.status !== "paused" ? " · Waiting for a connection" : ""}
                      </p>
                    </>
                  ) : it.status === "error" ? (
                    <p className="lkm-dl__err">
                      <MediaIcon name="alert" size={16} /> {it.error ?? "Download failed"}
                    </p>
                  ) : (
                    <p className="lkm-dl__s">
                      {expired ? (
                        <span className="lkm-dl__exp" data-tone="bad">Expired · renew to watch again</span>
                      ) : (
                        <>
                          <span className="lkm-dl__ok"><MediaIcon name="downloaded" size={15} /> Downloaded</span>
                          {[size, it.quality].filter(Boolean).map((x) => ` · ${x}`).join("")}
                          {ex && (
                            <span className="lkm-dl__exp" data-tone={ex.tone ?? undefined}>
                              {" · "}
                              {ex.text}
                            </span>
                          )}
                        </>
                      )}
                    </p>
                  )}
                </div>
                <div className="lkm-dl__acts">
                  {it.status === "downloading" || it.status === "queued" ? (
                    <>
                      <Btn icon="pause" label={`Pause ${name}`} onClick={() => act(it, "pause")} />
                      <Btn icon="close" label={`Cancel ${name}`} onClick={() => act(it, "cancel")} />
                    </>
                  ) : it.status === "paused" ? (
                    <>
                      <Btn icon="play" label={`Resume ${name}`} onClick={() => act(it, "resume")} />
                      <Btn icon="close" label={`Cancel ${name}`} onClick={() => act(it, "cancel")} />
                    </>
                  ) : it.status === "error" ? (
                    <>
                      <button type="button" className="lkm-btn" data-kind="outline" data-size="sm" onClick={() => act(it, "retry")} disabled={offline}>
                        <MediaIcon name="retry" size={16} /> Retry<span className="lk-sr-only"> {name}</span>
                      </button>
                      <Btn icon="trash" label={`Remove ${name}`} onClick={() => act(it, "delete")} />
                    </>
                  ) : expired ? (
                    <>
                      <button type="button" className="lkm-btn" data-kind="outline" data-size="sm" onClick={() => act(it, "renew")} disabled={offline}>
                        Renew<span className="lk-sr-only"> {name}</span>
                      </button>
                      <Btn icon="trash" label={`Delete ${name}`} onClick={() => act(it, "delete")} />
                    </>
                  ) : (
                    <Btn icon="trash" label={`Delete ${name}`} onClick={() => act(it, "delete")} />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {storage && total > 0 && (
        <div className="lkm-dls__store">
          <div className="lkm-dls__bar" role="img" aria-label={`Storage: ${formatBytes(storage.app, locale)} used by downloads, ${formatBytes(storage.other, locale)} other, ${formatBytes(storage.free, locale)} free`}>
            <span data-k="app" style={{ "--w": `${pct(storage.app)}%` } as CSSProperties} />
            <span data-k="other" style={{ "--w": `${pct(storage.other)}%` } as CSSProperties} />
          </div>
          <p className="lkm-dls__legend" aria-hidden="true">
            <span data-k="app">Downloads {formatBytes(storage.app, locale)}</span>
            <span data-k="other">Other {formatBytes(storage.other, locale)}</span>
            <span data-k="free">Free {formatBytes(storage.free, locale)}</span>
          </p>
          {storage.free < 1e9 && <p className="lkm-dls__low">Storage is nearly full: downloads may fail.</p>}
        </div>
      )}
      <Announcer message={msg} />
    </section>
  );
}
