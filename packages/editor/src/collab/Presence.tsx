import { useId } from "react";
import { DropdownMenu, Popover, Switch, cx } from "@aadi-ui/react";
import type { MenuEntry } from "@aadi-ui/react";
import { Avatar, AvatarStack } from "../title-bar/TitleBar";
import type { Person } from "../title-bar/TitleBar";
import "./collab.css";

export type PresenceStatus = "editing" | "viewing" | "idle";
export interface Collaborator extends Person {
  status: PresenceStatus;
  /** Where they are, e.g. "Page 3" or a heading. */
  location?: string;
  isYou?: boolean;
}

export interface PresencePopoverProps {
  /** People in the document now. */
  people: Collaborator[];
  /** Shows Go to per person and is called by it. */
  onGoTo?: (id: string) => void;
  /** Id of the person being followed (your view tracks their cursor). */
  following?: string | null;
  /** Shows Follow and is called with the person followed, or null. */
  onFollowChange?: (id: string | null) => void;
  /** Faces in the trigger before "+n". Default 3. */
  max?: number;
  /** Extra class on the root element. */
  className?: string;
}

const STATUS: Record<PresenceStatus, string> = { editing: "Editing", viewing: "Viewing", idle: "Away" };

/** Avatar stack that opens a list of who's here, with Go To and Follow. */
export function PresencePopover({ people, onGoTo, following, onFollowChange, max = 3, className }: PresencePopoverProps) {
  const others = people.filter((p) => !p.isYou);
  const me = people.find((p) => p.isYou);
  const headId = useId();
  return (
    <Popover
      label="People in this document"
      align="end"
      className={cx("lk-presence", className)}
      content={
        <div className="lk-presence__body">
          <p id={headId} className="lk-presence__head">
            {others.length === 0 ? "Only you are here" : `${others.length + (me ? 1 : 0)} people here`}
          </p>
          <ul className="lk-presence__list" aria-labelledby={headId}>
            {[...(me ? [me] : []), ...others].map((p) => (
              <li key={p.id} className="lk-presence__row" data-status={p.status}>
                <span className="lk-presence__av">
                  <Avatar person={p} size={30} />
                  <span className="lk-presence__dot" aria-hidden="true" />
                </span>
                <span className="lk-presence__who">
                  <span className="lk-presence__name">{p.name}{p.isYou && " (you)"}</span>
                  <span className="lk-presence__meta">
                    {STATUS[p.status]}
                    {p.location && ` · ${p.location}`}
                  </span>
                </span>
                {!p.isYou && onGoTo && (
                  <button type="button" className="lk-presence__go lk-focusable" onClick={() => onGoTo(p.id)} aria-label={`Go to ${p.name}’s cursor`}>
                    Go to
                  </button>
                )}
              </li>
            ))}
          </ul>
          {onFollowChange && others.length > 0 && (
            <div className="lk-presence__follow">
              <Switch checked={!!following} onCheckedChange={(v) => onFollowChange(v ? (following ?? others[0]!.id) : null)}>
                Follow {following ? others.find((o) => o.id === following)?.name.split(" ")[0] ?? "" : others[0]!.name.split(" ")[0]}
              </Switch>
              {others.length > 1 && (
                <DropdownMenu
                  align="end"
                  items={[{ type: "radio", value: following ?? "", onValueChange: (v) => onFollowChange(v || null), options: others.map((o) => ({ value: o.id, label: o.name })) } as MenuEntry]}
                >
                  <button type="button" className="lk-presence__pick lk-focusable" aria-label="Choose who to follow">
                    <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2.5 4 5 6.5 7.5 4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
                  </button>
                </DropdownMenu>
              )}
            </div>
          )}
        </div>
      }
    >
      <button type="button" className={cx("lk-presence__trigger lk-focusable")}>
        <span className="lk-sr-only">{`${following ? "Following. " : ""}${people.length} ${people.length === 1 ? "person" : "people"} here. Show list.`}</span>
        <AvatarStack people={people.filter((p) => !p.isYou)} max={max} size={26} decorative />
        {following && <span className="lk-presence__following" aria-hidden="true">Following</span>}
      </button>
    </Popover>
  );
}

export type EditMode = "editing" | "suggesting" | "viewing";
export interface ModeSwitcherProps {
  /** Current mode: editing, suggesting or viewing. */
  value: EditMode;
  /** Called with the new value. */
  onValueChange: (m: EditMode) => void;
  /** Modes the current user's role allows. */
  allowed?: EditMode[];
  /** Extra class on the root element. */
  className?: string;
}

const MODES: Record<EditMode, { label: string; hint: string; d: string }> = {
  editing: { label: "Editing", hint: "Edit the document directly", d: "M4 15.5 13 6.5l1.5 1.5-9 9H4z" },
  suggesting: { label: "Suggesting", hint: "Edits become suggestions", d: "M4 15.5 13 6.5l1.5 1.5-9 9H4zM12 16.5h4" },
  viewing: { label: "Viewing", hint: "Read or print the final document", d: "M2.5 10S5.5 4.5 10 4.5 17.5 10 17.5 10 14.5 15.5 10 15.5 2.5 10 2.5 10zM10 12.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4z" },
};

/** Editing / Suggesting / Viewing switcher (Google Docs' mode menu). */
export function ModeSwitcher({ value, onValueChange, allowed = ["editing", "suggesting", "viewing"], className }: ModeSwitcherProps) {
  const items: MenuEntry[] = (Object.keys(MODES) as EditMode[]).map((m) => ({
    label: `${MODES[m].label} — ${MODES[m].hint}`,
    disabled: !allowed.includes(m),
    icon: m === value ? <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="m5 10.5 3.2 3.2L15 7" /></svg> : <span />,
    onSelect: () => onValueChange(m),
  }));
  return (
    <DropdownMenu className={className} items={items} align="end">
      <button type="button" className="lk-mode lk-focusable" data-mode={value} aria-label={`Mode: ${MODES[value].label}`}>
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={MODES[value].d} /></svg>
        <span>{MODES[value].label}</span>
        <svg viewBox="0 0 10 10" className="lk-mode__chev" aria-hidden="true"><path d="M2.5 4 5 6.5 7.5 4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
      </button>
    </DropdownMenu>
  );
}
