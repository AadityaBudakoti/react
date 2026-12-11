import { useEffect, useMemo, useState } from "react";
import { Button, SegmentedControl, cx } from "@aadi-ui/react";
import { Avatar } from "../title-bar/TitleBar";
import type { Person } from "../title-bar/TitleBar";
import { dayLabel, fullTime, relativeTime } from "../review/time";
import "./collab.css";

export type ActivityKind = "mention" | "reply" | "comment" | "share" | "resolve" | "edit";
export interface ActivityItem {
  id: string;
  kind: ActivityKind;
  actor: Person;
  /** "mentioned you in “Method”" */
  summary: string;
  /** Quote or snippet. */
  excerpt?: string;
  createdAt: number;
  unread?: boolean;
}

export interface ActivityPanelProps {
  /** Activity: who, what, when, read state. */
  items: ActivityItem[];
  /** Called with the id of the item opened. */
  onOpen: (id: string) => void;
  /** Called by Mark all as read. */
  onMarkAllRead: () => void;
  /** Shows a read toggle per item and is called with its new state. */
  onMarkRead?: (id: string, read: boolean) => void;
  /** Current time in ms, so previews and tests render the same every time (defaults to `Date.now()`). */
  now?: number;
  /** Extra class on the root element. */
  className?: string;
}

const KIND_GLYPH: Record<ActivityKind, string> = {
  mention: "M10 13.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM13.2 10v1.2a2 2 0 0 0 4 0V10a7.2 7.2 0 1 0-2.8 5.7",
  reply: "M8 5 3.5 9.5 8 14M3.5 9.5H12a4.5 4.5 0 0 1 4.5 4.5v1",
  comment: "M4 5h12v8H9l-3.5 3v-3H4z",
  share: "M7.5 11.5 12.5 14M12.5 6 7.5 8.5M15 7.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM5 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM15 16.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  resolve: "m5 10.5 3.2 3.2L15 7",
  edit: "M4 15.5 13 6.5l1.5 1.5-9 9H4z",
};

/** Notifications for this document: mentions first in the filter, grouped by day. */
export function ActivityPanel({ items, onOpen, onMarkAllRead, onMarkRead, now, className }: ActivityPanelProps) {
  const [filter, setFilter] = useState<"all" | "unread" | "mentions">("all");
  const [clock, setClock] = useState(now ?? 0);
  useEffect(() => {
    if (now !== undefined) return;
    setClock(Date.now());
    const id = window.setInterval(() => setClock(Date.now()), 60000);
    return () => window.clearInterval(id);
  }, [now]);
  const t = now ?? clock;
  const unread = items.filter((i) => i.unread).length;
  const shown = items.filter((i) => (filter === "unread" ? i.unread : filter === "mentions" ? i.kind === "mention" : true));
  const groups = useMemo(() => {
    const out: Array<{ label: string; items: ActivityItem[] }> = [];
    for (const i of [...shown].sort((a, b) => b.createdAt - a.createdAt)) {
      const label = t ? dayLabel(i.createdAt, t) : "";
      const last = out[out.length - 1];
      if (last && last.label === label) last.items.push(i);
      else out.push({ label, items: [i] });
    }
    return out;
  }, [shown, t]);

  return (
    <div className={cx("lk-activity", className)}>
      <div className="lk-versions__head">
        <h2 className="lk-versions__title">
          Activity {unread > 0 && <span className="lk-activity__badge">{unread}<span className="lk-sr-only"> unread</span></span>}
        </h2>
        <Button size="sm" variant="plain" magnetic={false} disabled={!unread} onClick={onMarkAllRead}>Mark All Read</Button>
      </div>
      <div className="lk-a11y__filter">
        <SegmentedControl size="sm" block aria-label="Show" value={filter} onValueChange={setFilter} options={[{ value: "all", label: "All" }, { value: "unread", label: "Unread" }, { value: "mentions", label: "Mentions" }]} />
      </div>
      {shown.length === 0 ? (
        <p className="lk-versions__empty">{filter === "unread" ? "You’re all caught up." : filter === "mentions" ? "No one has mentioned you yet." : "No activity yet."}</p>
      ) : (
        <div className="lk-activity__list">
          {groups.map((g) => (
            <section key={g.label} aria-label={g.label || "Activity"}>
              {g.label && <div className="lk-versions__day">{g.label}</div>}
              <ul className="lk-activity__ul">
                {g.items.map((i) => (
                  <li key={i.id} className="lk-activity__item" data-unread={i.unread || undefined}>
                    <button type="button" className="lk-activity__row lk-focusable" onClick={() => { onOpen(i.id); if (i.unread) onMarkRead?.(i.id, true); }}>
                      <span className="lk-activity__av">
                        <Avatar person={i.actor} size={30} />
                        <span className="lk-activity__kind" data-kind={i.kind} aria-hidden="true">
                          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={KIND_GLYPH[i.kind]} /></svg>
                        </span>
                      </span>
                      <span className="lk-activity__text">
                        <span>
                          <b>{i.actor.name}</b> {i.summary}
                        </span>
                        {i.excerpt && <span className="lk-activity__excerpt">{i.excerpt}</span>}
                        <time className="lk-comment__time" dateTime={new Date(i.createdAt).toISOString()} title={fullTime(i.createdAt)}>
                          {t ? relativeTime(i.createdAt, t) : fullTime(i.createdAt)}
                        </time>
                      </span>
                      {i.unread && <span className="lk-activity__dot"><span className="lk-sr-only">Unread</span></span>}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
