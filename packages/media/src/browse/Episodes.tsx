/**
 * EpisodeList: a season picker and the season's episodes (still, number, title, runtime,
 * synopsis, progress and a download button). The next episode to watch is highlighted.
 */
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { NativeSelect, cx, useControllableState } from "@aadi-ui/react";
import { MediaIcon } from "../icons";
import { Announcer, placeholderColor, runtimeSpoken, runtimeText, useAnnouncer } from "./shared";

/** One episode. */
export interface Episode {
  /** Stable id. */
  id: string;
  /** Episode number in its season. */
  number: number;
  /** Title. */
  title: string;
  /** Runtime in minutes. */
  runtime?: number;
  /** Synopsis (long ones collapse to two lines with "more"). */
  synopsis?: string;
  /** 16:9 still. */
  still?: string;
  /** Watched so far, 0–1. */
  progress?: number;
  /** Not out yet: shows the date instead of Play. */
  comingOn?: string;
}

/** One season. */
export interface Season {
  /** Stable id. */
  id: string;
  /** Label ("Season 1", "Limited series"). */
  label: string;
  /** Episodes in order. */
  episodes: Episode[];
}

/** Download state of one episode (drives the download button). */
export interface EpisodeDownload {
  /** Where it is. */
  status: "queued" | "downloading" | "paused" | "done" | "error";
  /** 0–1 while downloading or paused. */
  progress?: number;
}

/** What the download button asks for. */
export type EpisodeDownloadAction = "start" | "pause" | "resume" | "retry" | "open";

/** Props for `EpisodeList`. */
export interface EpisodeListProps {
  /** Seasons in order. */
  seasons: Season[];
  /** Selected season id (controlled). */
  value?: string;
  /** Initial season when uncontrolled. Default: the season of the next episode. */
  defaultValue?: string;
  /** Called with the new season id. */
  onValueChange?: (seasonId: string) => void;
  /** Plays (or resumes) an episode. */
  onPlay?: (episode: Episode, season: Season) => void;
  /** Episode to highlight as next. Default: the first unfinished episode after the last one watched. */
  nextUpId?: string;
  /** Download states by episode id. */
  downloads?: Record<string, EpisodeDownload>;
  /** Download button. Omit to hide download buttons. */
  onDownloadAction?: (episode: Episode, action: EpisodeDownloadAction) => void;
  /** Show name, for names ("Play The Long Road, episode 3"). */
  titleName?: string;
  /** Heading level of the "Episodes" heading. Default 3. */
  headingLevel?: 2 | 3 | 4;
  /** Extra class on the root element. */
  className?: string;
}

/** The next episode to watch: the last one started if unfinished, otherwise the one after it. */
export function nextEpisode(seasons: Season[]): { season: Season; episode: Episode } | null {
  const flat = seasons.flatMap((s) => s.episodes.filter((e) => !e.comingOn).map((e) => ({ season: s, episode: e })));
  if (!flat.length) return null;
  let last = -1;
  flat.forEach((x, i) => {
    if ((x.episode.progress ?? 0) > 0) last = i;
  });
  if (last < 0) return flat[0]!;
  const cur = flat[last]!;
  if ((cur.episode.progress ?? 0) < 0.95) return cur;
  return flat[last + 1] ?? cur;
}

function DownloadButton({ ep, d, onAction, label }: { ep: Episode; d?: EpisodeDownload; onAction: (a: EpisodeDownloadAction) => void; label: string }) {
  const p = Math.round((d?.progress ?? 0) * 100);
  let name: string;
  let action: EpisodeDownloadAction;
  let icon: "download" | "downloaded" | "pause" | "retry" = "download";
  switch (d?.status) {
    case "queued":
      name = `Waiting to download ${label}. Pause`;
      action = "pause";
      icon = "pause";
      break;
    case "downloading":
      name = `Downloading ${label}, ${p}%. Pause`;
      action = "pause";
      icon = "pause";
      break;
    case "paused":
      name = `Download of ${label} paused at ${p}%. Resume`;
      action = "resume";
      break;
    case "done":
      name = `${label} downloaded. Open downloads`;
      action = "open";
      icon = "downloaded";
      break;
    case "error":
      name = `Download of ${label} failed. Retry`;
      action = "retry";
      icon = "retry";
      break;
    default:
      name = `Download ${label}`;
      action = "start";
  }
  const ring = d?.status === "downloading" || d?.status === "paused" || d?.status === "queued";
  return (
    <button type="button" className="lkm-epdl" data-status={d?.status ?? "none"} aria-label={name} onClick={() => onAction(action)}>
      {ring && (
        <svg className="lkm-epdl__ring" viewBox="0 0 36 36" aria-hidden="true">
          <circle cx="18" cy="18" r="15" pathLength={100} />
          <circle cx="18" cy="18" r="15" pathLength={100} style={{ strokeDasharray: `${p} 100` }} data-v="" />
        </svg>
      )}
      <MediaIcon name={icon} size={ring ? 14 : 22} />
    </button>
  );
}

function EpisodeSynopsis({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = useState(false);
  const [clamped, setClamped] = useState(false);
  const id = useId();
  useEffect(() => {
    const el = ref.current;
    if (!el || open) return;
    const m = () => setClamped(el.scrollHeight > el.clientHeight + 2);
    m();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(m) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [text, open]);
  return (
    <>
      <p ref={ref} id={id} className="lkm-ep__syn" data-open={open || undefined}>{text}</p>
      {(clamped || open) && (
        <button type="button" className="lkm-link lkm-ep__more" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
          {open ? "less" : "more"}
        </button>
      )}
    </>
  );
}

/**
 * Season picker (the system select, so phones get their native picker) and the episode list.
 * The next episode is marked "Up next" (or "Resume" when started) and read as such. Changing
 * season is announced with its episode count.
 */
export function EpisodeList({ seasons, value, defaultValue, onValueChange, onPlay, nextUpId, downloads, onDownloadAction, titleName, headingLevel = 3, className }: EpisodeListProps) {
  const next = useMemo(() => nextEpisode(seasons), [seasons]);
  const [sid, setSid] = useControllableState(value, defaultValue ?? next?.season.id ?? seasons[0]?.id ?? "", onValueChange, "EpisodeList");
  const season = seasons.find((s) => s.id === sid) ?? seasons[0];
  const nextId = nextUpId ?? next?.episode.id;
  const [msg, say] = useAnnouncer();
  const hid = useId();
  const sel = useId();
  const H = `h${headingLevel}` as "h3";
  if (!season) return <p className="lkm-shelf__empty">No episodes yet.</p>;
  return (
    <section className={cx("lkm-eps", className)} aria-labelledby={hid}>
      <div className="lkm-eps__head">
        <H id={hid} className="lkm-eps__h">Episodes</H>
        {seasons.length > 1 ? (
          <>
            <label htmlFor={sel} className="lk-sr-only">Season</label>
            <NativeSelect
              id={sel}
              className="lkm-eps__sel"
              size="sm"
              value={season.id}
              options={seasons.map((s) => ({ value: s.id, label: s.label }))}
              onValueChange={(v) => {
                setSid(v);
                const s = seasons.find((x) => x.id === v);
                if (s) say(`${s.label}, ${s.episodes.length} ${s.episodes.length === 1 ? "episode" : "episodes"}`);
              }}
            />
          </>
        ) : (
          <span className="lkm-eps__one">{season.label}</span>
        )}
      </div>
      {season.episodes.length === 0 ? (
        <p className="lkm-shelf__empty">Episodes for {season.label} are coming soon.</p>
      ) : (
        <ol className="lkm-eps__list">
          {season.episodes.map((ep) => {
            const p = Math.max(0, Math.min(1, ep.progress ?? 0));
            const isNext = ep.id === nextId;
            const started = p > 0 && p < 0.95;
            const label = `episode ${ep.number}`;
            const state = p >= 0.95 ? "watched" : started ? `${Math.round(p * 100)}% watched${ep.runtime ? `, ${runtimeSpoken(Math.round(ep.runtime * (1 - p)))} left` : ""}` : "";
            const verb = ep.comingOn ? "" : isNext && started ? "Resume" : "Play";
            return (
              <li key={ep.id} className="lkm-ep" data-next={isNext || undefined} data-watched={p >= 0.95 || undefined}>
                <button type="button" className="lkm-ep__play" disabled={!!ep.comingOn} onClick={() => onPlay?.(ep, season)}>
                  <span className="lkm-ep__still" style={{ "--lkm-ph": placeholderColor(ep.id) } as CSSProperties}>
                    {ep.still && <img src={ep.still} alt="" loading="lazy" decoding="async" draggable={false} />}
                    {!ep.comingOn && (
                      <span className="lkm-ep__pi" aria-hidden="true">
                        <span>
                          <MediaIcon name="play" size={18} />
                        </span>
                      </span>
                    )}
                    {p > 0 && <span className="lkm-cw__bar" aria-hidden="true" style={{ "--p": p } as CSSProperties} data-done={p >= 0.95 || undefined} />}
                  </span>
                  <span className="lk-sr-only">
                    {[ep.comingOn ? `Episode ${ep.number}, ${ep.title}, coming ${ep.comingOn}` : `${verb} ${label}, ${ep.title}`, ep.runtime ? runtimeSpoken(ep.runtime) : "", state, isNext ? "up next" : ""].filter(Boolean).join(", ")}
                  </span>
                </button>
                <div className="lkm-ep__text">
                  <p className="lkm-ep__t" aria-hidden="true">
                    <span className="lkm-ep__n">{ep.number}.</span> {ep.title}
                  </p>
                  <p className="lkm-ep__m" aria-hidden="true">
                    {isNext && <span className="lkm-ep__badge">{started ? "Resume" : "Up next"}</span>}
                    {ep.comingOn ? <span>Coming {ep.comingOn}</span> : ep.runtime ? <span>{runtimeText(ep.runtime)}</span> : null}
                    {p >= 0.95 && <span>Watched</span>}
                  </p>
                  {ep.synopsis && <EpisodeSynopsis text={ep.synopsis} />}
                </div>
                {onDownloadAction && !ep.comingOn && <DownloadButton ep={ep} d={downloads?.[ep.id]} label={`${label}${titleName ? ` of ${titleName}` : ""}`} onAction={(a) => onDownloadAction(ep, a)} />}
              </li>
            );
          })}
        </ol>
      )}
      <Announcer message={msg} />
    </section>
  );
}
