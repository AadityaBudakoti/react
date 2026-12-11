/**
 * DownloadMonitor: the library's downloads page. The active download with a network-speed graph
 * (the kit's Sparkline), current and peak speed, disk write speed, time left, pause/resume and a
 * bandwidth limit; the queue (drag or ↑/↓ on the handle to reorder) with “Up next”, scheduled
 * downloads, errors with Retry, and completed downloads with Play. Driven entirely by props.
 */
import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { Reorder, useDragControls } from "motion/react";
import { cx, EmptyState, formatBytes, NativeSelect, ProgressBar, Sparkline, useNow, useReducedMotion } from "@aadi-ui/react";
import { MediaIcon } from "../icons";
import { Announcer, placeholderColor, useAnnouncer } from "../browse/shared";
import type { LibraryGame } from "./model";

/** One download. */
export interface DownloadTask {
  /** Stable id. */
  id: string;
  /** The game (title and art). */
  game: Pick<LibraryGame, "id" | "title" | "capsule" | "cover" | "accent">;
  /** What is downloading: the game, an update or DLC. Default "install". */
  kind?: "install" | "update" | "dlc";
  /** Second line (“Update 1.4.2”, “Soundtrack DLC”). */
  label?: string;
  /** State. The first "downloading" or "paused" task is the active one. */
  status: "downloading" | "paused" | "queued" | "scheduled" | "done" | "error";
  /** Total bytes. */
  bytesTotal: number;
  /** Bytes done. */
  bytesDone?: number;
  /** When a scheduled download starts (ms). */
  scheduledAt?: number;
  /** Error text for `status: "error"`. */
  error?: string;
  /** When it finished (ms). */
  finishedAt?: number;
}

/** What a button asks for. */
export type DownloadTaskAction = "pause" | "resume" | "cancel" | "retry" | "play" | "start" | "remove";

/** Props for `DownloadMonitor`. */
export interface DownloadMonitorProps {
  /** Downloads; queued ones in queue order. */
  tasks: DownloadTask[];
  /** Network speed samples in bytes/s, oldest first (one per second is typical). */
  speedHistory?: number[];
  /** Current network speed (bytes/s). Default the last sample. */
  speed?: number;
  /** Disk write speed (bytes/s). */
  diskSpeed?: number;
  /** Bandwidth limit in bytes/s; null = none (controlled). */
  limit?: number | null;
  /** Called with the new limit. Omit to hide the control. */
  onLimitChange?: (limit: number | null) => void;
  /** Limit choices in bytes/s. Default 1, 5, 10 and 25 MB/s. */
  limits?: number[];
  /** Called for a task's buttons. */
  onAction?: (task: DownloadTask, action: DownloadTaskAction) => void;
  /** Called with the queued ids in their new order (drag or keys). */
  onReorder?: (ids: string[]) => void;
  /** Offline: the active download waits. */
  offline?: boolean;
  /** Clock (ms) for scheduled times. Default Date.now() after mount. */
  now?: number;
  /** Locale. Default "en-IN". */
  locale?: string;
  /** Title. Default "Downloads". */
  heading?: string;
  /** Heading level. Default 2. */
  headingLevel?: 2 | 3;
  /** Extra class on the root element. */
  className?: string;
}

const MB = 1_000_000;

/** "12.4 MB/s". */
export function speedText(bps: number | undefined, locale = "en-IN"): string {
  return bps == null ? "—" : `${formatBytes(Math.max(0, bps), locale)}/s`;
}

/** "4 min 12 s", "1 hr 3 min", "Less than a minute". */
export function etaText(seconds: number): string {
  if (!isFinite(seconds) || seconds < 0) return "—";
  if (seconds < 60) return "Less than a minute";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.round(seconds % 60);
  if (h) return `${h} hr ${m} min`;
  return s && m < 10 ? `${m} min ${s} s` : `${m} min`;
}

function Art({ t }: { t: DownloadTask }) {
  const src = t.game.capsule ?? t.game.cover;
  return (
    <span className="lkm-dm__art" aria-hidden="true" style={{ "--lkm-ph": t.game.accent ?? placeholderColor(t.game.id) } as CSSProperties}>
      {src && <img src={src} alt="" loading="lazy" decoding="async" draggable={false} />}
    </span>
  );
}

/**
 * The downloads page. Progress is a real progressbar and never announced; pausing, resuming,
 * finishing, failing and moving a download are announced once.
 */
export function DownloadMonitor({ tasks, speedHistory = [], speed, diskSpeed, limit = null, onLimitChange, limits = [1 * MB, 5 * MB, 10 * MB, 25 * MB], onAction, onReorder, offline, now, locale = "en-IN", heading = "Downloads", headingLevel = 2, className }: DownloadMonitorProps) {
  const live = useNow(30_000, now == null);
  const t = now ?? live;
  const [msg, say] = useAnnouncer();
  const id = useId();
  const H = `h${headingLevel}` as "h2";
  const S = `h${headingLevel + 1}` as "h3";
  const active = tasks.find((x) => x.status === "downloading" || x.status === "paused");
  const queue = tasks.filter((x) => x.status === "queued" || x.status === "error");
  const scheduled = tasks.filter((x) => x.status === "scheduled");
  const done = tasks.filter((x) => x.status === "done");
  const cur = speed ?? speedHistory[speedHistory.length - 1] ?? 0;
  const peak = speedHistory.length ? Math.max(...speedHistory) : cur;

  // Announce status changes once.
  const prev = useRef(new Map<string, DownloadTask["status"]>());
  useEffect(() => {
    const m = prev.current;
    for (const x of tasks) {
      const was = m.get(x.id);
      if (was && was !== x.status) {
        const n = x.game.title;
        if (x.status === "done") say(`${n} finished downloading`);
        else if (x.status === "error") say(`${n} couldn’t download${x.error ? `: ${x.error}` : ""}`);
        else if (x.status === "paused") say(`${n} paused`);
        else if (x.status === "downloading" && was === "paused") say(`${n} resumed`);
        else if (x.status === "downloading") say(`Downloading ${n}`);
      }
      m.set(x.id, x.status);
    }
  }, [tasks, say]);

  const act = (x: DownloadTask, a: DownloadTaskAction) => {
    onAction?.(x, a);
    if (a === "remove" || a === "cancel") say(`Removed ${x.game.title} from downloads`);
    if (a === "start") say(`Starting ${x.game.title} now`);
  };
  const move = (taskId: string, to: number, viaKeys?: boolean) => {
    const ids = queue.map((x) => x.id);
    const from = ids.indexOf(taskId);
    if (from < 0 || to < 0 || to >= ids.length || to === from) return;
    ids.splice(to, 0, ids.splice(from, 1)[0]!);
    onReorder?.(ids);
    const x = queue[from]!;
    say(`${x.game.title} moved to position ${to + 1} of ${ids.length}${to === 0 ? ", up next" : ""}`);
    if (viaKeys) requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-dm-grip="${CSS.escape(taskId)}"]`)?.focus());
  };

  const done0 = active?.bytesDone ?? 0;
  const left = active ? active.bytesTotal - done0 : 0;
  const eff = limit ? Math.min(cur, limit) : cur;
  const eta = active?.status === "downloading" && eff > 0 && !offline ? left / eff : NaN;

  return (
    <section className={cx("lkm-dm", className)} aria-labelledby={id}>
      <div className="lkm-dm__head">
        <H id={id} className="lkm-dm__h">{heading}</H>
        {onLimitChange && (
          <label className="lkm-dm__limit">
            <MediaIcon name="gauge" size={16} />
            <span>Limit bandwidth</span>
            <NativeSelect size="sm" value={limit ? String(limit) : ""} onValueChange={(v) => { const n = v ? Number(v) : null; onLimitChange(n); say(n ? `Downloads limited to ${speedText(n, locale)}` : "No bandwidth limit"); }} options={[{ value: "", label: "No limit" }, ...limits.map((l) => ({ value: String(l), label: speedText(l, locale) }))]} />
          </label>
        )}
      </div>
      {offline && <p className="lkm-dls__off" role="status"><MediaIcon name="offline" size={18} /> You’re offline. Downloads will continue when you reconnect.</p>}

      {active ? (
        <div className="lkm-dm__active" data-status={active.status}>
          <Art t={active} />
          <div className="lkm-dm__info">
            <p className="lkm-dm__eyebrow">{active.status === "paused" ? "Paused" : offline ? "Waiting for a connection" : "Downloading"}</p>
            <S className="lkm-dm__t">{active.game.title}</S>
            {active.label && <p className="lkm-dm__s">{active.label}</p>}
            <ProgressBar value={active.bytesTotal ? (done0 / active.bytesTotal) * 100 : 0} label={`Downloading ${active.game.title}`} tone={active.status === "paused" ? "gray" : "blue"} formatValue={() => `${formatBytes(done0, locale)} of ${formatBytes(active.bytesTotal, locale)}`} showValue className="lkm-dm__bar" />
          </div>
          <button type="button" className="lkm-dm__pp" onClick={() => act(active, active.status === "paused" ? "resume" : "pause")} disabled={offline && active.status !== "downloading"}>
            <MediaIcon name={active.status === "paused" ? "play" : "pause"} size={18} />
            <span>{active.status === "paused" ? "Resume" : "Pause"}</span>
            <span className="lk-sr-only"> {active.game.title}</span>
          </button>
          <div className="lkm-dm__graph">
            <Sparkline data={speedHistory.length ? speedHistory : [0, 0]} area height={88} tone="blue" label={`Network speed over the last ${speedHistory.length} seconds: now ${speedText(cur, locale)}, peak ${speedText(peak, locale)}`} formatValue={(v) => speedText(v, locale)} />
            {limit && <span className="lkm-dm__cap">Limited to {speedText(limit, locale)}</span>}
          </div>
          <dl className="lkm-dm__stats">
            <div><dt>Current</dt><dd>{active.status === "paused" ? "—" : speedText(eff, locale)}</dd></div>
            <div><dt>Peak</dt><dd>{speedText(peak, locale)}</dd></div>
            <div><dt>Disk</dt><dd>{diskSpeed != null && active.status === "downloading" ? speedText(diskSpeed, locale) : "—"}</dd></div>
            <div><dt>Time left</dt><dd>{active.status === "paused" ? "Paused" : etaText(eta)}</dd></div>
          </dl>
        </div>
      ) : (
        <EmptyState size="sm" headingLevel={3} icon={<MediaIcon name="download" size={20} />} title="Nothing downloading">
          {queue.length || scheduled.length ? "Start a download from the queue below." : "Games you install or update show up here."}
        </EmptyState>
      )}

      {queue.length > 0 && (
        <section className="lkm-dm__sec" aria-labelledby={`${id}-q`}>
          <S id={`${id}-q`} className="lkm-dm__sh">Up next <span className="lkm-dm__n">{queue.length}</span></S>
          <p id={`${id}-hint`} className="lk-sr-only">Use the up and down arrow keys on a handle to move a download.</p>
          <QueueList items={queue} hintId={`${id}-hint`} onMove={onReorder ? move : undefined} onAction={act} locale={locale} offline={offline} />
        </section>
      )}

      {scheduled.length > 0 && (
        <section className="lkm-dm__sec" aria-labelledby={`${id}-s`}>
          <S id={`${id}-s`} className="lkm-dm__sh">Scheduled</S>
          <ul className="lkm-dm__list">
            {scheduled.map((x) => (
              <li key={x.id} className="lkm-dm__row">
                <Art t={x} />
                <span className="lkm-dm__rt"><strong>{x.game.title}</strong><span className="lkm-dm__s">{x.label ? `${x.label} · ` : ""}{formatBytes(x.bytesTotal, locale)} · starts {x.scheduledAt ? new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", ...(t != null && x.scheduledAt - t > 86_400_000 ? { weekday: "short" } : {}) }).format(x.scheduledAt) : "later"}</span></span>
                <button type="button" className="lkm-btn" data-size="sm" onClick={() => act(x, "start")}>Start now<span className="lk-sr-only"> {x.game.title}</span></button>
                <button type="button" className="lkm-dl__btn" aria-label={`Remove ${x.game.title}`} onClick={() => act(x, "remove")}><MediaIcon name="close" size={16} /></button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {done.length > 0 && (
        <section className="lkm-dm__sec" aria-labelledby={`${id}-d`}>
          <S id={`${id}-d`} className="lkm-dm__sh">Completed</S>
          <ul className="lkm-dm__list">
            {done.map((x) => (
              <li key={x.id} className="lkm-dm__row">
                <Art t={x} />
                <span className="lkm-dm__rt"><strong>{x.game.title}</strong><span className="lkm-dm__s">{x.label ? `${x.label} · ` : ""}{formatBytes(x.bytesTotal, locale)}</span></span>
                <button type="button" className="lkm-btn" data-size="sm" data-kind="play" onClick={() => act(x, "play")}><MediaIcon name="play" size={14} /> Play<span className="lk-sr-only"> {x.game.title}</span></button>
                <button type="button" className="lkm-dl__btn" aria-label={`Clear ${x.game.title} from the list`} onClick={() => act(x, "remove")}><MediaIcon name="close" size={16} /></button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Announcer message={msg} />
    </section>
  );
}

function QueueList({ items, hintId, onMove, onAction, locale, offline }: { items: DownloadTask[]; hintId: string; onMove?: (id: string, to: number, viaKeys?: boolean) => void; onAction: (t: DownloadTask, a: DownloadTaskAction) => void; locale: string; offline?: boolean }) {
  const [order, setOrder] = useState<string[] | null>(null);
  const keys = order ?? items.map((x) => x.id);
  const byId = new Map(items.map((x) => [x.id, x]));
  const shown = keys.map((k) => byId.get(k)).filter((x): x is DownloadTask => !!x);
  return (
    <Reorder.Group as="ol" axis="y" values={keys} onReorder={(n: string[]) => setOrder(n)} className="lkm-dm__list" aria-label="Download queue">
      {shown.map((x, i) => (
        <QueueRow
          key={x.id}
          task={x}
          index={i}
          count={shown.length}
          hintId={hintId}
          locale={locale}
          offline={offline}
          onAction={onAction}
          onKeyMove={onMove ? (to) => onMove(x.id, to, true) : undefined}
          onDragEnd={() => {
            if (order) {
              const to = order.indexOf(x.id);
              setOrder(null);
              onMove?.(x.id, to);
            }
          }}
        />
      ))}
    </Reorder.Group>
  );
}

function QueueRow({ task: x, index, count, hintId, locale, offline, onAction, onKeyMove, onDragEnd }: { task: DownloadTask; index: number; count: number; hintId: string; locale: string; offline?: boolean; onAction: (t: DownloadTask, a: DownloadTaskAction) => void; onKeyMove?: (to: number) => void; onDragEnd: () => void }) {
  const controls = useDragControls();
  const reduced = useReducedMotion();
  const onGripKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (!onKeyMove) return;
    if (e.key === "ArrowUp" && index > 0) (e.preventDefault(), onKeyMove(index - 1));
    else if (e.key === "ArrowDown" && index < count - 1) (e.preventDefault(), onKeyMove(index + 1));
  };
  const err = x.status === "error";
  return (
    <Reorder.Item as="li" value={x.id} dragListener={false} dragControls={controls} onDragEnd={onDragEnd} className="lkm-dm__row" data-status={x.status} data-first={index === 0 || undefined} transition={reduced ? { duration: 0 } : undefined}>
      {onKeyMove && (
        <button type="button" className="lkm-iconbtn lkm-dm__grip" data-dm-grip={x.id} aria-label={`Reorder ${x.game.title}, position ${index + 1} of ${count}`} aria-describedby={hintId} onPointerDown={(e) => (e.preventDefault(), controls.start(e))} onKeyDown={onGripKey} style={{ touchAction: "none" }}>
          <MediaIcon name="grip" size={18} />
        </button>
      )}
      <Art t={x} />
      <span className="lkm-dm__rt">
        <strong>{x.game.title}</strong>
        {err ? (
          <span className="lkm-dl__err"><MediaIcon name="alert" size={14} /> {x.error ?? "Download failed"}</span>
        ) : (
          <span className="lkm-dm__s">{index === 0 ? "Up next · " : ""}{x.label ? `${x.label} · ` : ""}{x.bytesDone ? `${formatBytes(x.bytesDone, locale)} of ` : ""}{formatBytes(x.bytesTotal, locale)}</span>
        )}
      </span>
      {err ? (
        <button type="button" className="lkm-btn" data-size="sm" data-kind="outline" onClick={() => onAction(x, "retry")} disabled={offline}><MediaIcon name="retry" size={14} /> Retry<span className="lk-sr-only"> {x.game.title}</span></button>
      ) : (
        <button type="button" className="lkm-btn" data-size="sm" onClick={() => onAction(x, "start")}>Start now<span className="lk-sr-only"> {x.game.title}</span></button>
      )}
      <button type="button" className="lkm-dl__btn" aria-label={`Remove ${x.game.title} from the queue`} onClick={() => onAction(x, "remove")}><MediaIcon name="close" size={16} /></button>
    </Reorder.Item>
  );
}
