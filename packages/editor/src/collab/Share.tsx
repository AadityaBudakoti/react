import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Button, Checkbox, Dialog, DropdownMenu, cx } from "@aadi-ui/react";
import type { MenuEntry } from "@aadi-ui/react";
import { Avatar } from "../title-bar/TitleBar";
import type { Person } from "../title-bar/TitleBar";
import "./collab.css";

export type ShareRole = "viewer" | "commenter" | "editor";
export interface SharePerson extends Person {
  email: string;
}
export interface ShareMember {
  person: SharePerson;
  role: ShareRole | "owner";
  /** Invitation sent but not accepted yet. */
  pending?: boolean;
}

export interface ShareDialogProps {
  /** Whether it is shown (controlled). */
  open: boolean;
  /** Called with the new open state; `false` when it is dismissed (close button, Escape, backdrop). */
  onOpenChange: (open: boolean) => void;
  /** Name in the title ("Share “Plan”"). */
  documentName: string;
  /** People with access and their roles. */
  members: ShareMember[];
  /** Your id (you can't remove yourself; owners can transfer). */
  currentUserId: string;
  /** Directory to suggest from as people type. */
  directory?: SharePerson[];
  /** Called with the emails, role, message and whether to notify. */
  onInvite: (v: { emails: string[]; role: ShareRole; message: string; notify: boolean }) => void;
  /** Called with a person's id and their new role. */
  onRoleChange: (personId: string, role: ShareRole) => void;
  /** Called with the id of the person removed. */
  onRemove: (personId: string) => void;
  /** Adds Make owner to the role menu and is called by it. */
  onTransferOwnership?: (personId: string) => void;
  /** Who the link works for: "restricted" or "anyone". */
  linkAccess: "restricted" | "anyone";
  /** Called with the new link access. */
  onLinkAccessChange: (v: "restricted" | "anyone") => void;
  /** Role for people with the link. */
  linkRole: ShareRole;
  /** Called with the new link role. */
  onLinkRoleChange: (r: ShareRole) => void;
  /** The share link (Copy link copies it). */
  link: string;
  /** Optional expiry for "anyone with the link". */
  linkExpires?: Date | null;
  /** Shows the expiry picker and is called with the date, or null for never. */
  onLinkExpiresChange?: (d: Date | null) => void;
  /** Domains allowed to be invited (e.g. ["northwind.com"]); empty = any. */
  allowedDomains?: string[];
  /** Extra class on the root element. */
  className?: string;
}

const ROLE_LABEL: Record<ShareRole | "owner", string> = { viewer: "Can view", commenter: "Can comment", editor: "Can edit", owner: "Owner" };
const EMAIL = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/;

function parseEmails(raw: string): string[] {
  // Accept "Name <a@b.com>, c@d.com; e@f.com" and newlines.
  return raw
    .split(/[\s,;]+/)
    .map((s) => s.replace(/^.*<|>$/g, "").trim())
    .filter(Boolean);
}

/** Share sheet: invite by email (chips), roles, people list, general link access. */
export function ShareDialog(p: ShareDialogProps) {
  const [chips, setChips] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [role, setRole] = useState<ShareRole>("editor");
  const [message, setMessage] = useState("");
  const [notify, setNotify] = useState(true);
  const [copied, setCopied] = useState<"idle" | "copied" | "failed">("idle");
  const [sugg, setSugg] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const linkRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const errId = useId();

  useEffect(() => {
    if (!p.open) {
      setChips([]);
      setText("");
      setMessage("");
      setCopied("idle");
    }
  }, [p.open]);
  useEffect(() => {
    if (copied !== "copied") return;
    const t = window.setTimeout(() => setCopied("idle"), 2000);
    return () => window.clearTimeout(t);
  }, [copied]);

  const memberEmails = new Set(p.members.map((m) => m.person.email.toLowerCase()));
  const issue = (e: string): string | null => {
    if (!EMAIL.test(e)) return "Not a valid email address";
    if (memberEmails.has(e.toLowerCase())) return "Already has access";
    if (p.allowedDomains?.length && !p.allowedDomains.some((d) => e.toLowerCase().endsWith(`@${d.toLowerCase()}`))) return `Only ${p.allowedDomains.join(", ")} addresses can be invited`;
    return null;
  };
  const addChips = (raw: string) => {
    const next = parseEmails(raw).filter((e) => !chips.some((c) => c.toLowerCase() === e.toLowerCase()));
    if (next.length) setChips((c) => [...c, ...next]);
  };

  const q = text.trim().toLowerCase();
  const suggestions = useMemo(
    () =>
      q
        ? (p.directory ?? [])
            .filter((d) => !memberEmails.has(d.email.toLowerCase()) && !chips.includes(d.email) && (d.name.toLowerCase().includes(q) || d.email.toLowerCase().includes(q)))
            .slice(0, 5)
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [q, p.directory, chips, p.members],
  );
  useEffect(() => setSugg(0), [q]);

  const bad = chips.filter((c) => issue(c));
  const inviting = chips.length > 0;
  const me = p.members.find((m) => m.person.id === p.currentUserId);
  const iOwn = me?.role === "owner";
  const canManage = iOwn || me?.role === "editor";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(p.link);
      setCopied("copied");
    } catch {
      setCopied("failed");
      requestAnimationFrame(() => linkRef.current?.select());
    }
  };

  const roleMenu = (value: ShareRole, on: (r: ShareRole) => void, extra: MenuEntry[] = []): MenuEntry[] => [
    { type: "radio", value, onValueChange: (v) => on(v as ShareRole), options: (["viewer", "commenter", "editor"] as ShareRole[]).map((r) => ({ value: r, label: ROLE_LABEL[r] })) },
    ...(extra.length ? [{ type: "separator" } as MenuEntry, ...extra] : []),
  ];

  const byName = (e: string) => p.directory?.find((d) => d.email.toLowerCase() === e.toLowerCase());

  return (
    <Dialog
      className={p.className}
      open={p.open}
      onOpenChange={p.onOpenChange}
      title={`Share “${p.documentName}”`}
      width={520}
      footer={
        inviting ? (
          <>
            <Button variant="tinted" tone="gray" magnetic={false} onClick={() => { setChips([]); setText(""); }}>Cancel</Button>
            <Button
              magnetic={false}
              disabled={bad.length > 0}
              onClick={() => {
                p.onInvite({ emails: chips, role, message: message.trim(), notify });
                setChips([]);
                setText("");
                setMessage("");
              }}
            >
              {notify ? "Send" : "Share"}
            </Button>
          </>
        ) : (
          <Button magnetic={false} onClick={() => p.onOpenChange(false)}>Done</Button>
        )
      }
    >
      <div className="lk-share">
        {canManage && (
          <div className="lk-share__invite">
            <div
              className="lk-share__chips lk-focusable-within"
              data-invalid={bad.length > 0 || undefined}
              onClick={() => inputRef.current?.focus()}
            >
              {chips.map((c) => {
                const err = issue(c);
                const person = byName(c);
                return (
                  <span key={c} className="lk-chip" data-invalid={!!err || undefined} title={err ?? c}>
                    {person ? person.name : c}
                    <button
                      type="button"
                      className="lk-chip__x"
                      aria-label={`Remove ${c}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setChips((cs) => cs.filter((x) => x !== c));
                        inputRef.current?.focus();
                      }}
                    >
                      <svg viewBox="0 0 10 10" aria-hidden="true"><path d="m3 3 4 4M7 3 3 7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
                    </button>
                  </span>
                );
              })}
              <input
                ref={inputRef}
                className="lk-share__input"
                value={text}
                type="email"
                multiple
                autoComplete="off"
                placeholder={chips.length ? "" : "Add people by name or email"}
                aria-label="Add people"
                role="combobox"
                aria-expanded={suggestions.length > 0}
                aria-controls={listId}
                aria-activedescendant={suggestions[sugg] ? `${listId}-${sugg}` : undefined}
                aria-describedby={bad.length ? errId : undefined}
                aria-invalid={bad.length > 0 || undefined}
                onChange={(e) => {
                  const v = e.target.value;
                  if (/[,;\s]$/.test(v) && v.trim()) {
                    addChips(v);
                    setText("");
                  } else setText(v);
                }}
                onPaste={(e) => {
                  const t = e.clipboardData.getData("text");
                  if (/[,;\s]/.test(t.trim())) {
                    e.preventDefault();
                    addChips(t);
                  }
                }}
                onBlur={() => {
                  if (text.trim() && !suggestions.length) {
                    addChips(text);
                    setText("");
                  }
                }}
                onKeyDown={(e) => {
                  if (e.nativeEvent.isComposing) return;
                  if (e.key === "ArrowDown" && suggestions.length) {
                    e.preventDefault();
                    setSugg((s) => (s + 1) % suggestions.length);
                  } else if (e.key === "ArrowUp" && suggestions.length) {
                    e.preventDefault();
                    setSugg((s) => (s - 1 + suggestions.length) % suggestions.length);
                  } else if (e.key === "Enter" || e.key === "Tab") {
                    if (suggestions[sugg]) {
                      e.preventDefault();
                      addChips(suggestions[sugg]!.email);
                      setText("");
                    } else if (text.trim()) {
                      e.preventDefault();
                      addChips(text);
                      setText("");
                    }
                  } else if (e.key === "Backspace" && !text && chips.length) {
                    setChips((c) => c.slice(0, -1));
                  } else if (e.key === "Escape" && (text || chips.length)) {
                    // First Esc clears what you typed, the next cancels the invite, then the dialog closes.
                    e.preventDefault();
                    e.stopPropagation();
                    if (text) setText("");
                    else setChips([]);
                  }
                }}
              />
            </div>
            {inviting && (
              <DropdownMenu items={roleMenu(role, setRole)} align="end">
                <button type="button" className="lk-share__role lk-focusable" aria-label={`Invite as: ${ROLE_LABEL[role]}`}>
                  {ROLE_LABEL[role]}
                  <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2.5 4 5 6.5 7.5 4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
                </button>
              </DropdownMenu>
            )}
            {suggestions.length > 0 && (
              <ul id={listId} role="listbox" aria-label="Suggestions" className="lk-share__sugg lk-glass">
                {suggestions.map((s, i) => (
                  <li
                    key={s.id}
                    id={`${listId}-${i}`}
                    role="option"
                    aria-selected={i === sugg}
                    className="lk-share__srow"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      addChips(s.email);
                      setText("");
                      inputRef.current?.focus();
                    }}
                    onMouseEnter={() => setSugg(i)}
                  >
                    <Avatar person={s} size={26} />
                    <span className="lk-presence__who">
                      <span className="lk-presence__name">{s.name}</span>
                      <span className="lk-presence__meta">{s.email}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        {bad.length > 0 && (
          <p id={errId} className="lk-share__err" role="alert">
            {bad.length === 1 ? `${bad[0]}: ${issue(bad[0]!)}` : `${bad.length} addresses can’t be invited. Hover a red one to see why.`}
          </p>
        )}

        {inviting ? (
          <div className="lk-share__compose">
            <Checkbox checked={notify} onCheckedChange={setNotify}>Notify people</Checkbox>
            {notify && (
              <textarea
                className="lk-composer__input lk-focusable"
                rows={3}
                value={message}
                maxLength={1000}
                placeholder="Message (optional)"
                aria-label="Message"
                onChange={(e) => setMessage(e.target.value)}
              />
            )}
          </div>
        ) : (
          <>
            <h3 className="lk-share__h">People with access</h3>
            <ul className="lk-share__people">
              {p.members.map((m) => {
                const self = m.person.id === p.currentUserId;
                const editable = canManage && m.role !== "owner" && !self;
                return (
                  <li key={m.person.id} className="lk-share__member">
                    <Avatar person={m.person} size={32} />
                    <span className="lk-presence__who">
                      <span className="lk-presence__name">
                        {m.person.name}
                        {self && " (you)"}
                        {m.pending && <span className="lk-share__pending">Invited</span>}
                      </span>
                      <span className="lk-presence__meta">{m.person.email}</span>
                    </span>
                    {editable ? (
                      <DropdownMenu
                        align="end"
                        items={roleMenu(m.role as ShareRole, (r) => p.onRoleChange(m.person.id, r), [
                          ...(iOwn && p.onTransferOwnership && !m.pending ? [{ label: "Make Owner…", onSelect: () => p.onTransferOwnership!(m.person.id) }] : []),
                          { label: m.pending ? "Cancel Invitation" : "Remove Access", destructive: true, onSelect: () => p.onRemove(m.person.id) },
                        ])}
                      >
                        <button type="button" className="lk-share__role lk-focusable" aria-label={`${m.person.name}: ${ROLE_LABEL[m.role]}. Change`}>
                          {ROLE_LABEL[m.role]}
                          <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2.5 4 5 6.5 7.5 4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
                        </button>
                      </DropdownMenu>
                    ) : (
                      <span className="lk-share__rolestatic">{ROLE_LABEL[m.role]}</span>
                    )}
                  </li>
                );
              })}
            </ul>

            <h3 className="lk-share__h">General access</h3>
            <div className="lk-share__general">
              <span className="lk-share__gicon" data-anyone={p.linkAccess === "anyone" || undefined} aria-hidden="true">
                {p.linkAccess === "anyone" ? (
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="10" cy="10" r="7" /><path d="M3 10h14M10 3c2 2.2 2.8 4.6 2.8 7s-.8 4.8-2.8 7c-2-2.2-2.8-4.6-2.8-7S8 5.2 10 3z" /></svg>
                ) : (
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><rect x="4.5" y="9" width="11" height="8" rx="2" /><path d="M7 9V6.5a3 3 0 0 1 6 0V9" /></svg>
                )}
              </span>
              <span className="lk-presence__who">
                <DropdownMenu
                  items={[{ type: "radio", value: p.linkAccess, onValueChange: (v) => p.onLinkAccessChange(v as "restricted" | "anyone"), options: [{ value: "restricted", label: "Restricted", disabled: !canManage }, { value: "anyone", label: "Anyone with the link", disabled: !canManage }] }]}
                >
                  <button type="button" className="lk-share__gbtn lk-focusable" disabled={!canManage} aria-label={`General access: ${p.linkAccess === "anyone" ? "Anyone with the link" : "Restricted"}`}>
                    {p.linkAccess === "anyone" ? "Anyone with the link" : "Restricted"}
                    <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2.5 4 5 6.5 7.5 4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
                  </button>
                </DropdownMenu>
                <span className="lk-presence__meta">
                  {p.linkAccess === "anyone" ? `Anyone on the internet with the link ${ROLE_LABEL[p.linkRole].toLowerCase().replace("can ", "can ")}` : "Only people with access can open the link"}
                  {p.linkAccess === "anyone" && p.linkExpires && ` · expires ${p.linkExpires.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`}
                </span>
              </span>
              {p.linkAccess === "anyone" && canManage && (
                <DropdownMenu
                  align="end"
                  items={roleMenu(
                    p.linkRole,
                    p.onLinkRoleChange,
                    p.onLinkExpiresChange
                      ? [
                          {
                            type: "submenu",
                            label: "Link Expires",
                            items: [
                              { type: "radio", value: p.linkExpires ? String(Math.round((p.linkExpires.getTime() - Date.now()) / 86400000)) : "never", onValueChange: (v) => p.onLinkExpiresChange!(v === "never" ? null : new Date(Date.now() + Number(v) * 86400000)), options: [{ value: "never", label: "Never" }, { value: "1", label: "In 1 day" }, { value: "7", label: "In 7 days" }, { value: "30", label: "In 30 days" }] },
                            ],
                          },
                        ]
                      : [],
                  )}
                >
                  <button type="button" className="lk-share__role lk-focusable" aria-label={`Link role: ${ROLE_LABEL[p.linkRole]}`}>
                    {ROLE_LABEL[p.linkRole]}
                    <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2.5 4 5 6.5 7.5 4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
                  </button>
                </DropdownMenu>
              )}
            </div>
            <div className="lk-share__linkrow">
              {copied === "failed" ? (
                <input ref={linkRef} className="lk-find__input lk-linkpop__input lk-share__linkfield" readOnly value={p.link} aria-label="Link — copy it with Command or Ctrl + C" onFocus={(e) => e.currentTarget.select()} />
              ) : (
                <span className="lk-share__linktext" title={p.link}>{p.link.replace(/^https?:\/\//, "")}</span>
              )}
              <Button
                size="sm"
                variant="tinted"
                magnetic={false}
                leadingIcon={
                  copied === "copied" ? (
                    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m5 10.5 3.2 3.2L15 7" /></svg>
                  ) : (
                    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M8.5 11.5a3 3 0 0 0 4.2 0l2.6-2.6a3 3 0 0 0-4.2-4.2l-.8.8M11.5 8.5a3 3 0 0 0-4.2 0l-2.6 2.6a3 3 0 0 0 4.2 4.2l.8-.8" /></svg>
                  )
                }
                onClick={copy}
              >
                <span aria-live="polite">{copied === "copied" ? "Copied" : copied === "failed" ? "Copy manually" : "Copy Link"}</span>
              </Button>
            </div>
          </>
        )}
      </div>
    </Dialog>
  );
}

/* ---------------- permission banner & access requests ---------------- */

export interface PermissionBannerProps {
  /** Your role: "viewer" or "commenter". */
  role: "viewer" | "commenter";
  /** Shows Request edit access and is called by it. */
  onRequestEdit?: () => void;
  /** Request already sent. */
  requested?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/** Strip shown when you can't edit: explains why and offers to ask for access. */
export function PermissionBanner({ role, onRequestEdit, requested, className }: PermissionBannerProps) {
  return (
    <div className={cx("lk-permbanner", className)} role="status">
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
        {role === "viewer" ? <path d="M2.5 10S5.5 4.5 10 4.5 17.5 10 17.5 10 14.5 15.5 10 15.5 2.5 10 2.5 10zM10 12.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4z" /> : <path d="M4 5.5h12v8H9l-3.5 3v-3H4z" />}
      </svg>
      <span className="lk-permbanner__text">
        {role === "viewer" ? "You can view this document." : "You can comment on this document, but not edit it."}
      </span>
      {onRequestEdit && (
        <Button size="sm" variant={requested ? "plain" : "tinted"} magnetic={false} disabled={requested} onClick={onRequestEdit}>
          {requested ? "Request Sent" : "Request Edit Access"}
        </Button>
      )}
    </div>
  );
}

export interface AccessRequestCardProps {
  /** Who is asking. */
  person: SharePerson;
  /** Role they asked for (can be changed before approving). */
  role: ShareRole;
  /** Their note. */
  message?: string;
  /** Called with the role granted. */
  onApprove: (role: ShareRole) => void;
  /** Called by Decline. */
  onDecline: () => void;
  /** Extra class on the root element. */
  className?: string;
}

/** What the owner sees when someone asks for access. */
export function AccessRequestCard({ person, role, message, onApprove, onDecline, className }: AccessRequestCardProps) {
  const [r, setR] = useState<ShareRole>(role);
  return (
    <div className={cx("lk-accessreq lk-glass", className)} role="group" aria-label={`Access request from ${person.name}`}>
      <div className="lk-comment__head">
        <Avatar person={person} size={30} />
        <span className="lk-presence__who">
          <span className="lk-presence__name">{person.name} wants access</span>
          <span className="lk-presence__meta">{person.email}</span>
        </span>
      </div>
      {message && <p className="lk-accessreq__msg">“{message}”</p>}
      <div className="lk-accessreq__btns">
        <DropdownMenu items={[{ type: "radio", value: r, onValueChange: (v) => setR(v as ShareRole), options: (["viewer", "commenter", "editor"] as ShareRole[]).map((x) => ({ value: x, label: ROLE_LABEL[x] })) }]}>
          <button type="button" className="lk-share__role lk-focusable" aria-label={`Give: ${ROLE_LABEL[r]}`}>
            {ROLE_LABEL[r]}
            <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2.5 4 5 6.5 7.5 4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
          </button>
        </DropdownMenu>
        <span style={{ flex: 1 }} />
        <Button size="sm" variant="plain" magnetic={false} onClick={onDecline}>Decline</Button>
        <Button size="sm" magnetic={false} aria-label={`Share with ${person.name}`} onClick={() => onApprove(r)}>Share</Button>
      </div>
    </div>
  );
}
