/**
 * Demo only: batch 3c (collaboration, files, mobile, extras). Collaborators,
 * the network and file imports are simulated in the browser.
 */
import { face } from "@photos";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Button, Dialog, SegmentedControl, TooltipProvider, useToast } from "@aadi-ui/react";
import {
  AccessRequestCard,
  ActivityPanel,
  AutocorrectSettings,
  AutocorrectUndo,
  BookmarksDialog,
  CodeBlock,
  CollabCursors,
  CursorEdgeMarkers,
  CommentsSidebar,
  ConnectionBanner,
  CrossReferenceDialog,
  DocumentBrowser,
  DocumentInfo,
  ExportDialog,
  Icons,
  ImportDropzone,
  ImportProgress,
  ModeSwitcher,
  PermissionBanner,
  PresencePopover,
  RecoveryBanner,
  SaveStatus,
  ShareDialog,
  TemplateGallery,
  TitleBar,
  UnsavedChangesDialog,
  VersionCompare,
  WordCountDialog,
  validateFiles,
  type ActivityItem,
  type AutocorrectSettingsValue,
  type Bookmark,
  type BrowserView,
  type Collaborator,
  type CommentThread,
  type ConnectionState,
  type DocItem,
  type EditMode,
  type ImportJob,
  type Rect,
  type RemoteCursor,
  type ShareMember,
  type SharePerson,
  type Template,
} from "@aadi-ui/editor";
import { Section, Checks } from "./pv-ui";
import { MobileDemo, ResponsiveDemo } from "./MobileDemo";
import "./collab-demo.css";

const MIN = 60000;
const HOUR = 3600000;
const DAY = 86400000;

const P: Record<string, SharePerson> = {
  me: { id: "me", name: "Aaditya B.", email: "aaditya@northwind.com", color: "#0a84ff" },
  priya: { id: "priya", name: "Priya Sharma", email: "priya@northwind.com", color: "#ff375f", image: face("priya") },
  marcus: { id: "marcus", name: "Marcus Chen", email: "marcus@northwind.com", color: "#30d158", image: face("marcus") },
  elena: { id: "elena", name: "Elena Ruiz", email: "elena@northwind.com", color: "#ff9f0a", image: face("elena") },
  sam: { id: "sam", name: "Sam Okafor", email: "sam@northwind.com", color: "#bf5af2", image: face("sam-okafor") },
  jo: { id: "jo", name: "Jo Tanaka", email: "jo.tanaka@gmail.com", color: "#64d2ff", image: face("jo") },
};

const PARAS: string[] = [
  "Northwind’s field study ran for eight weeks across three regions. Our goal was simple: watch people set up their devices without help, and write down everything that slowed them down.",
  "Setup took an average of forty-seven minutes. The longest took over three hours, almost all of it spent waiting for updates to download on a slow connection.",
  "People who had the one-page checklist finished in half the time. Many of them kept it pinned next to their desk for weeks afterwards.",
  "The second most common problem was signing in. Twelve people tried their old password first, and four were locked out before they reached support.",
  "We recommend three changes: ship the checklist in every box, pre-load updates at the warehouse, and let people sign in with a code sent to their phone.",
  "We’ll measure setup again in the spring, at the same sites where possible, and compare the results with this study.",
  "Thanks to everyone who let us into their workplace, and to the support team who answered our questions at odd hours.",
];

const WORDS = PARAS.flatMap((p) => p.split(" "));
const Q0 = WORDS.indexOf("forty-seven");
const Q1 = Q0 + 1;

// ===================================================================== collaboration
function CollabSection() {
  const { toast } = useToast();
  const [role, setRole] = useState<"owner" | "commenter" | "viewer">("owner");
  const [net, setNet] = useState<ConnectionState>({ status: "online" });
  const [mode, setMode] = useState<EditMode>("editing");
  const [shareOpen, setShareOpen] = useState(false);
  const [panel, setPanel] = useState<"comments" | "activity">("comments");
  const [following, setFollowing] = useState<string | null>(null);
  const [requested, setRequested] = useState(false);
  const [request, setRequest] = useState<null | { person: SharePerson; message: string }>({ person: P.sam!, message: "I’d like to fix the numbers in the second paragraph." });
  const [members, setMembers] = useState<ShareMember[]>([
    { person: P.me!, role: "owner" },
    { person: P.priya!, role: "editor" },
    { person: P.marcus!, role: "commenter" },
    { person: P.elena!, role: "editor" },
    { person: P.jo!, role: "viewer", pending: true },
  ]);
  const [linkAccess, setLinkAccess] = useState<"restricted" | "anyone">("restricted");
  const [linkRole, setLinkRole] = useState<"viewer" | "commenter" | "editor">("viewer");
  const [linkExpires, setLinkExpires] = useState<Date | null>(null);
  const [threads, setThreads] = useState<CommentThread[]>(() => [
    {
      id: "c1",
      anchor: 0,
      quote: "forty-seven minutes",
      comments: [
        { id: "a", author: P.priya!, body: "@Aaditya B. can we add the median too? The average is skewed by the three-hour setup.", createdAt: Date.now() - 2 * HOUR },
        { id: "b", author: P.elena!, body: "Median was 38 minutes. @Priya Sharma I’ll add it.", createdAt: Date.now() - HOUR },
      ],
    },
  ]);
  const [active, setActive] = useState<string | null>("c1");
  const [activity, setActivity] = useState<ActivityItem[]>(() => [
    { id: "a1", kind: "mention", actor: P.priya!, summary: "mentioned you in a comment", excerpt: "can we add the median too?", createdAt: Date.now() - 2 * HOUR, unread: true },
    { id: "a2", kind: "reply", actor: P.elena!, summary: "replied to a comment", excerpt: "Median was 38 minutes.", createdAt: Date.now() - HOUR, unread: true },
    { id: "a3", kind: "share", actor: P.marcus!, summary: "shared “Field Study” with Jo Tanaka", createdAt: Date.now() - DAY - 2 * HOUR },
    { id: "a4", kind: "resolve", actor: P.priya!, summary: "resolved a comment on “Method”", createdAt: Date.now() - DAY - 5 * HOUR },
    { id: "a5", kind: "edit", actor: P.marcus!, summary: "edited the summary", excerpt: "Setup took an average of…", createdAt: Date.now() - 3 * DAY },
  ]);

  // ---- network simulation
  useEffect(() => {
    if (net.status !== "reconnecting") return;
    const t = window.setTimeout(() => setNet({ status: "synced" }), Math.max(0, net.retryAt - Date.now()) + 600);
    return () => window.clearTimeout(t);
  }, [net]);

  // ---- simulated collaborators moving through the text
  const scrollRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const [cursors, setCursors] = useState<RemoteCursor[]>([]);
  const [viewport, setViewport] = useState({ top: 0, height: 400 });
  const plan = useRef<Record<string, number>>({ priya: 14, marcus: 40, elena: 150 });

  const wordRect = useCallback((i: number): Rect | null => {
    const page = pageRef.current;
    const el = page?.querySelector<HTMLElement>(`[data-w="${i}"]`);
    if (!page || !el) return null;
    const pr = page.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    return { x: r.left - pr.left, y: r.top - pr.top, width: r.width, height: r.height };
  }, []);
  const totalWords = useMemo(() => PARAS.reduce((n, p) => n + p.split(" ").length, 0), []);

  const place = useCallback(() => {
    const now = Date.now();
    const next: RemoteCursor[] = [];
    for (const id of ["priya", "marcus", "elena"]) {
      const w = plan.current[id]!;
      const r = wordRect(w);
      if (!r) continue;
      const caret = { x: r.x + r.width, y: r.y, width: 2, height: r.height };
      const selection =
        id === "elena"
          ? [0, 1, 2].map((k) => wordRect(w - k)).filter((x): x is Rect => !!x)
          : undefined;
      next.push({ person: P[id]!, caret, selection, lastActive: id === "marcus" ? now - 10000 : now });
    }
    setCursors(next);
  }, [wordRect]);

  useLayoutEffect(() => {
    const sc = scrollRef.current;
    if (sc) setViewport({ top: sc.scrollTop - (pageRef.current?.offsetTop ?? 0), height: sc.clientHeight });
    place();
    const ro = new ResizeObserver(place);
    if (pageRef.current) ro.observe(pageRef.current);
    return () => ro.disconnect();
  }, [place]);

  useEffect(() => {
    if (net.status === "offline") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = window.setInterval(() => {
      plan.current.priya = 14 + ((plan.current.priya! - 14 + 1) % 30);
      if (!reduced) plan.current.elena = Math.min(totalWords - 1, Math.max(3, plan.current.elena! + (Math.random() < 0.5 ? 1 : 2)));
      if (plan.current.elena! >= totalWords - 2) plan.current.elena = 150;
      place();
    }, 1400);
    return () => window.clearInterval(id);
  }, [place, net.status, totalWords]);

  // Follow mode keeps the followed person's caret in view.
  useEffect(() => {
    if (!following) return;
    const c = cursors.find((x) => x.person.id === following)?.caret;
    const sc = scrollRef.current;
    if (!c || !sc) return;
    const y = (pageRef.current?.offsetTop ?? 0) + c.y;
    if (y < sc.scrollTop + 40 || y > sc.scrollTop + sc.clientHeight - 60) sc.scrollTo({ top: y - sc.clientHeight / 3, behavior: "smooth" });
  }, [cursors, following]);

  // Comment anchor: the quoted words.
  const [anchor, setAnchor] = useState(0);
  useLayoutEffect(() => {
    const r = wordRect(Q0);
    if (r) setAnchor(r.y + (pageRef.current?.offsetTop ?? 0) - 8);
  }, [wordRect, cursors.length]);

  const people: Collaborator[] = [
    { ...P.me!, status: "editing", isYou: true, location: "Page 1" },
    { ...P.priya!, status: "editing", location: "Paragraph 2" },
    { ...P.marcus!, status: "idle", location: "Paragraph 3" },
    { ...P.elena!, status: "viewing", location: "Near the end" },
  ];

  const goTo = (id: string) => {
    const c = cursors.find((x) => x.person.id === id)?.caret;
    if (c) scrollRef.current?.scrollTo({ top: (pageRef.current?.offsetTop ?? 0) + c.y - 80, behavior: "smooth" });
  };

  const allowed: EditMode[] = role === "owner" ? ["editing", "suggesting", "viewing"] : role === "commenter" ? ["suggesting", "viewing"] : ["viewing"];
  useEffect(() => {
    if (!allowed.includes(mode)) setMode(allowed[0]!);
  }, [role]); // eslint-disable-line react-hooks/exhaustive-deps

  let w = 0;
  const unread = activity.filter((a) => a.unread).length;

  return (
    <Section id="s-collab" title="Collaboration" badge="New" note="Live cursors, presence, share, permissions, mentions, connection state and activity. Two collaborators move through the text; use the controls to switch your role or the network.">
      <div className="cd-controls" role="group" aria-label="Demo controls">
        <span className="cd-ctl">View as <SegmentedControl size="sm" aria-label="View as" value={role} onValueChange={setRole} options={[{ value: "owner", label: "Owner" }, { value: "commenter", label: "Commenter" }, { value: "viewer", label: "Viewer" }]} /></span>
        <span className="cd-ctl">
          Network
          <SegmentedControl
            size="sm"
            aria-label="Network"
            value={net.status === "synced" ? "online" : net.status}
            onValueChange={(v) =>
              setNet(v === "offline" ? { status: "offline", pendingChanges: 3 } : v === "reconnecting" ? { status: "reconnecting", retryAt: Date.now() + 5000, attempt: 2 } : v === "conflict" ? { status: "conflict", who: "Priya" } : { status: "synced" })
            }
            options={[{ value: "online", label: "Online" }, { value: "offline", label: "Offline" }, { value: "reconnecting", label: "Flaky" }, { value: "conflict", label: "Conflict" }]}
          />
        </span>
      </div>
      <TooltipProvider>
        <div className="ed-window cd-window">
          <TitleBar
            leading={<span className="rv-traffic" aria-hidden="true"><i /><i /><i /></span>}
            title={<span className="rv-doctitle">Field Study — Summary</span>}
            status={<SaveStatus state={net.status === "offline" ? "offline" : "saved"} />}
            trailing={
              <span className="cd-titleright">
                <PresencePopover people={people} onGoTo={goTo} following={following} onFollowChange={setFollowing} />
                <ModeSwitcher value={mode} onValueChange={setMode} allowed={allowed} />
                <Button
                  size="sm"
                  variant={panel === "activity" ? "tinted" : "plain"}
                  tone="gray"
                  iconOnly
                  magnetic={false}
                  aria-label={`Activity${unread ? `, ${unread} unread` : ""}`}
                  aria-pressed={panel === "activity"}
                  onClick={() => setPanel(panel === "activity" ? "comments" : "activity")}
                  className="cd-bell"
                >
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M5.5 13.5V9a4.5 4.5 0 0 1 9 0v4.5l1.3 1.7H4.2zM8.3 17.2a1.8 1.8 0 0 0 3.4 0" /></svg>
                  {unread > 0 && <span className="cd-bell__dot" aria-hidden="true" />}
                </Button>
                <Button size="sm" leadingIcon={<Icons.share />} onClick={() => setShareOpen(true)}>Share</Button>
              </span>
            }
          />
          <ConnectionBanner
            state={net}
            onRetry={() => setNet({ status: "synced" })}
            onKeepMine={() => { setNet({ status: "synced" }); toast({ title: "Kept both versions", description: "Your offline edits were saved as “Field Study (your copy)”." }); }}
            onUseTheirs={() => { setNet({ status: "synced" }); toast({ title: "Using Priya’s version" }); }}
            onReview={() => toast({ title: "Opens a side-by-side review", description: "See the Editor extras section below for the compare view." })}
          />
          {role !== "owner" && (
            <PermissionBanner className="cd-perm" role={role} requested={requested} onRequestEdit={() => { setRequested(true); toast({ title: "Request sent", description: "The owner will get an email." }); }} />
          )}
          <div className="ed-body">
            <div ref={scrollRef} className="cd-canvas" onScroll={(e) => setViewport({ top: e.currentTarget.scrollTop - (pageRef.current?.offsetTop ?? 0), height: e.currentTarget.clientHeight })}>
              <CursorEdgeMarkers side="top" cursors={cursors} viewport={viewport} onJump={goTo} />
              <div ref={pageRef} className="cd-page" data-mode={mode}>
                <h1 className="cd-h1">Field Study — Summary</h1>
                {PARAS.map((p, pi) => (
                  <p key={pi}>
                    {p.split(" ").map((word, k) => {
                      const i = w++;
                      return (
                        <span key={k}>
                          <span data-w={i} className={i >= Q0 && i <= Q1 ? "cd-commented" : undefined} onClick={() => i >= Q0 && i <= Q1 && setActive("c1")}>
                            {word}
                          </span>{" "}
                        </span>
                      );
                    })}
                  </p>
                ))}
                <CollabCursors cursors={cursors} />
              </div>
              <CursorEdgeMarkers side="bottom" cursors={cursors} viewport={viewport} onJump={goTo} />

            </div>
            <div className="cd-side">
              {role === "owner" && request && panel === "comments" && (
                <AccessRequestCard
                  className="cd-req"
                  person={request.person}
                  role="editor"
                  message={request.message}
                  onApprove={(r) => {
                    setMembers((m) => [...m, { person: request.person, role: r }]);
                    setActivity((a) => [{ id: `a${Date.now()}`, kind: "share", actor: P.me!, summary: `shared “Field Study” with ${request.person.name}`, createdAt: Date.now() }, ...a]);
                    toast({ title: `${request.person.name} can now ${r === "editor" ? "edit" : r === "commenter" ? "comment" : "view"}`, kind: "success" });
                    setRequest(null);
                  }}
                  onDecline={() => { setRequest(null); toast({ title: "Request declined" }); }}
                />
              )}
              {panel === "comments" ? (
                <div className="cd-comments">
                  <CommentsSidebar
                    threads={threads.map((t) => ({ ...t, anchor: Math.max(0, anchor - 40) }))}
                    currentUser={P.me!}
                    activeId={active}
                    onActiveChange={setActive}
                    mentionables={Object.values(P)}
                    onSubmit={(id, body) => {
                      setThreads((ts) => ts.map((t) => (t.id === id ? { ...t, comments: [...t.comments, { id: `m${Date.now()}`, author: P.me!, body, createdAt: Date.now() }] } : t)));
                      const mentioned = Object.values(P).filter((p) => p.id !== "me" && body.includes(`@${p.name}`));
                      if (mentioned.length) toast({ title: `Notified ${mentioned.map((m) => m.name.split(" ")[0]).join(", ")}` });
                    }}
                    onEdit={(id, cid, body) => setThreads((ts) => ts.map((t) => (t.id === id ? { ...t, comments: t.comments.map((c) => (c.id === cid ? { ...c, body, edited: true } : c)) } : t)))}
                    onDelete={(id, cid) => setThreads((ts) => ts.map((t) => (t.id === id ? { ...t, comments: t.comments.filter((c) => c.id !== cid) } : t)).filter((t) => t.comments.length))}
                    onResolve={(id, resolved) => setThreads((ts) => ts.map((t) => (t.id === id ? { ...t, resolved } : t)))}
                    showResolved
                  />
                </div>
              ) : (
                <ActivityPanel
                  className="cd-activity"
                  items={activity}
                  onOpen={(id) => toast({ title: "Opens the comment or change", description: activity.find((a) => a.id === id)?.summary })}
                  onMarkAllRead={() => setActivity((a) => a.map((x) => ({ ...x, unread: false })))}
                  onMarkRead={(id, read) => setActivity((a) => a.map((x) => (x.id === id ? { ...x, unread: !read } : x)))}
                />
              )}
            </div>
          </div>
        </div>
        <ShareDialog
          open={shareOpen}
          onOpenChange={setShareOpen}
          documentName="Field Study — Summary"
          members={members}
          currentUserId={role === "owner" ? "me" : "marcus"}
          directory={Object.values(P)}
          allowedDomains={[]}
          onInvite={({ emails, role: r, notify }) => {
            setMembers((m) => [...m, ...emails.map((e) => ({ person: Object.values(P).find((p) => p.email === e) ?? { id: e, name: e.split("@")[0]!, email: e }, role: r, pending: true }))]);
            toast({ title: `Shared with ${emails.length} ${emails.length === 1 ? "person" : "people"}`, description: notify ? "They’ll get an email." : "No email was sent.", kind: "success" });
          }}
          onRoleChange={(id, r) => setMembers((m) => m.map((x) => (x.person.id === id ? { ...x, role: r } : x)))}
          onRemove={(id) => setMembers((m) => m.filter((x) => x.person.id !== id))}
          onTransferOwnership={(id) => { setMembers((m) => m.map((x) => (x.person.id === id ? { ...x, role: "owner" } : x.role === "owner" ? { ...x, role: "editor" } : x))); toast({ title: "Ownership transferred" }); }}
          linkAccess={linkAccess}
          onLinkAccessChange={setLinkAccess}
          linkRole={linkRole}
          onLinkRoleChange={setLinkRole}
          link="https://docs.northwind.com/d/8f2KqZ-field-study"
          linkExpires={linkExpires}
          onLinkExpiresChange={setLinkExpires}
        />
      </TooltipProvider>
      <Checks
        items={[
          "Cursors: name labels fade when someone is idle; labels flip below the caret at the top of the page; long names truncate; carets glide (no motion when reduced)",
          "Off-screen collaborators get edge markers you can click; Follow keeps their caret in view",
          "Share: paste a list (“Name <a@b.com>, c@d.com; …”), Enter/Tab/comma make chips, Backspace removes the last; invalid, duplicate and outside-domain addresses are explained per chip",
          "Share: only owners can transfer ownership; editors can manage people; viewers see roles read-only; Copy Link falls back to a selectable field when the clipboard is blocked",
          "Modes offered depend on your role (commenters can suggest, viewers only view)",
          "Mentions: “@” opens a people picker (arrows, Enter/Tab, Esc); names with spaces work; email addresses aren’t mistaken for mentions",
          "Connection: offline counts pending changes; reconnecting counts down and offers Retry Now; ‘synced’ shows briefly then hides; conflicts are announced assertively",
          "Activity: grouped by day, unread dots, Unread/Mentions filters, Mark All Read",
        ]}
      />
    </Section>
  );
}

// ===================================================================== files
const tplThumb = (accent: string, kind: "report" | "letter" | "resume" | "essay" | "newsletter" | "notes") => (
  <div className="cd-tpl" data-kind={kind} style={{ ["--a" as string]: accent }}>
    {kind === "newsletter" || kind === "report" ? <div className="cd-tpl__hero" /> : null}
    <div className="cd-tpl__title" />
    {kind === "resume" && <div className="cd-tpl__side" />}
    {Array.from({ length: kind === "letter" ? 9 : 7 }, (_, i) => <div key={i} className="cd-tpl__line" style={{ width: `${70 + ((i * 37) % 30)}%` }} />)}
  </div>
);
const TEMPLATES: Template[] = [
  { id: "report", name: "Field Report", category: "Reports", thumbnail: tplThumb("#0a84ff", "report"), description: "Cover, summary, findings and appendix.", pages: [tplThumb("#0a84ff", "report"), tplThumb("#0a84ff", "essay")] },
  { id: "proposal", name: "Proposal", category: "Reports", thumbnail: tplThumb("#30d158", "report") },
  { id: "letter", name: "Formal Letter", category: "Letters", thumbnail: tplThumb("#8e8e93", "letter") },
  { id: "cover", name: "Cover Letter", category: "Letters", thumbnail: tplThumb("#ff9f0a", "letter") },
  { id: "resume", name: "Modern Résumé", category: "Résumés", thumbnail: tplThumb("#bf5af2", "resume") },
  { id: "resume2", name: "Classic Résumé", category: "Résumés", thumbnail: tplThumb("#3a3a3c", "resume") },
  { id: "essay", name: "Essay", category: "Education", thumbnail: tplThumb("#ff375f", "essay") },
  { id: "notes", name: "Lecture Notes", category: "Education", thumbnail: tplThumb("#64d2ff", "notes") },
  { id: "news", name: "Newsletter", category: "Newsletters", thumbnail: tplThumb("#ff9f0a", "newsletter") },
];

function FilesSection() {
  const { toast } = useToast();
  const now = Date.now();
  const [view, setView] = useState<BrowserView>("recents");
  const [docs, setDocs] = useState<DocItem[]>(() => [
    { id: "d1", name: "Field Study", modified: now - 20 * MIN, owner: "You", starred: true, badge: "Shared", thumbnail: tplThumb("#0a84ff", "report") },
    { id: "d2", name: "Q3 Proposal", modified: now - 3 * HOUR, owner: "Priya Sharma", thumbnail: tplThumb("#30d158", "report") },
    { id: "d3", name: "Cover letter — Apple", modified: now - DAY - HOUR, owner: "You", thumbnail: tplThumb("#ff9f0a", "letter") },
    { id: "d4", name: "Résumé 2026", modified: now - 4 * DAY, owner: "You", starred: true, thumbnail: tplThumb("#bf5af2", "resume") },
    { id: "d5", name: "Lecture 7 notes", modified: now - 9 * DAY, owner: "You", badge: "Offline", thumbnail: tplThumb("#64d2ff", "notes") },
    { id: "d6", name: "Old draft", modified: now - 6 * DAY, owner: "You", trashed: true, thumbnail: tplThumb("#8e8e93", "essay") },
  ]);
  const [tplOpen, setTplOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [wcOpen, setWcOpen] = useState(false);
  const [unsavedOpen, setUnsavedOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [recovery, setRecovery] = useState(true);
  const [compareOpen, setCompareOpen] = useState(false);
  const [jobs, setJobs] = useState<ImportJob[]>([]);
  const [tags, setTags] = useState(["research", "2026"]);
  const [wcInBar, setWcInBar] = useState(true);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const ACCEPT = [".docx", ".odt", ".md", ".txt", ".html", ".pdf"];
  const MAX = 25 * 1024 * 1024;

  const startJobs = (files: File[]) => {
    const add: ImportJob[] = files.map((f) => ({ id: `${f.name}-${Math.random()}`, name: f.name, size: f.size, stage: /secret/i.test(f.name) ? "password" : "uploading", progress: 0 }));
    setJobs((j) => [...add, ...j]);
    for (const job of add) {
      if (job.stage === "password") continue;
      run(job);
    }
  };
  const run = (job: ImportJob) => {
    let p = 0;
    const tick = window.setInterval(() => {
      p += 0.12 + Math.random() * 0.1;
      if (p < 1) return setJobs((js) => js.map((j) => (j.id === job.id ? { ...j, stage: "uploading", progress: p } : j)));
      window.clearInterval(tick);
      setJobs((js) => js.map((j) => (j.id === job.id ? { ...j, stage: "converting", progress: undefined } : j)));
      window.setTimeout(() => {
        setJobs((js) =>
          js.map((j) =>
            j.id !== job.id
              ? j
              : /broken|corrupt/i.test(j.name)
                ? { ...j, stage: "error", error: "The file is damaged and couldn’t be read." }
                : { ...j, stage: "done", warnings: /\.docx$/i.test(j.name) ? ["Font “Calibri” was replaced with “Helvetica Neue”", "1 SmartArt diagram was converted to an image", "Page borders aren’t supported and were removed"] : [] },
          ),
        );
        if (!/broken|corrupt/i.test(job.name)) setDocs((d) => [{ id: `imp-${job.id}`, name: job.name.replace(/\.[^.]+$/, ""), modified: Date.now(), owner: "You", thumbnail: tplThumb("#0a84ff", "essay") }, ...d]);
      }, 900);
    }, 220);
  };
  const demoFile = (name: string, size = 180_000) => new File([new Uint8Array(Math.min(size, 1000))], name, { type: "" });
  const tryDemo = (names: string[]) => {
    const fs = names.map((n) => (n.endsWith(".mov") ? Object.defineProperty(demoFile(n), "size", { value: 300 * 1024 * 1024 }) : demoFile(n)));
    const { ok, rejected } = validateFiles(fs, ACCEPT, MAX);
    if (ok.length) startJobs(ok);
    if (rejected.length) toast({ title: `${rejected.length} ${rejected.length === 1 ? "file" : "files"} skipped`, description: rejected.map((r) => `${r.file.name}: ${r.reason}`).join(" · "), kind: "warning" });
  };

  return (
    <Section id="s-files" title="Files" badge="New" note="Templates, the document browser, import with progress and a conversion report, export, document info, word count, crash recovery and the close-without-saving sheet. Drag a file from your desktop onto the browser to import it.">
      <TooltipProvider>
        <RecoveryBanner
          className="cd-recovery"
          savedAt={now - 12 * MIN}
          onRestore={() => { setRecovery(false); toast({ title: "Changes restored", kind: "success" }); }}
          onCompare={() => setCompareOpen(true)}
          onDiscard={() => { setRecovery(false); toast({ title: "Recovered changes discarded" }); }}
          key={String(recovery)}
        />
        {!recovery && <p className="cd-muted">Recovery banner dismissed. <button type="button" className="cd-link" onClick={() => setRecovery(true)}>Show again</button></p>}
        <div className="cd-files">
          <ImportDropzone accept={ACCEPT} maxSize={MAX} onFiles={startJobs} onReject={(r) => toast({ title: `${r.length} ${r.length === 1 ? "file" : "files"} skipped`, description: r.map((x) => `${x.file.name}: ${x.reason}`).join(" · "), kind: "warning" })} className="cd-browserwrap">
            <DocumentBrowser
              docs={docs}
              view={view}
              onViewChange={setView}
              loading={loading}
              onOpen={(id) => toast({ title: `Opening “${docs.find((d) => d.id === id)?.name}”` })}
              onRename={(id, name) => setDocs((d) => d.map((x) => (x.id === id ? { ...x, name, modified: Date.now() } : x)))}
              onStar={(id, starred) => setDocs((d) => d.map((x) => (x.id === id ? { ...x, starred } : x)))}
              onTrash={(id) => {
                setDocs((d) => d.map((x) => (x.id === id ? { ...x, trashed: true, modified: Date.now() } : x)));
                toast({ title: "Moved to Trash", action: { label: "Undo", onClick: () => setDocs((d) => d.map((x) => (x.id === id ? { ...x, trashed: false } : x))) } });
              }}
              onRestore={(id) => setDocs((d) => d.map((x) => (x.id === id ? { ...x, trashed: false } : x)))}
              onDeleteForever={(id) => setDocs((d) => d.filter((x) => x.id !== id))}
              onNew={() => setTplOpen(true)}
            />
          </ImportDropzone>
          <aside className="cd-info">
            <DocumentInfo
              title="Field Study"
              author="Aaditya B."
              created={now - 40 * DAY}
              modified={now - 20 * MIN}
              language="English (India)"
              stats={{ words: 2846, characters: 16511, charactersNoSpaces: 13790, paragraphs: 61, pages: 9 }}
              tags={tags}
              onTagsChange={setTags}
            />
          </aside>
        </div>
        <div className="cd-actions">
          <input ref={fileRef} type="file" hidden multiple accept={ACCEPT.join(",")} onChange={(e) => { const fs = Array.from(e.target.files ?? []); const { ok, rejected } = validateFiles(fs, ACCEPT, MAX); if (ok.length) startJobs(ok); if (rejected.length) toast({ title: "Some files were skipped", description: rejected.map((r) => `${r.file.name}: ${r.reason}`).join(" · "), kind: "warning" }); e.target.value = ""; }} />
          <Button size="sm" variant="tinted" magnetic={false} onClick={() => fileRef.current?.click()}>Import…</Button>
          <Button size="sm" variant="tinted" tone="gray" magnetic={false} onClick={() => tryDemo(["Interview notes.docx", "Summary.md", "Q2 secret.docx", "broken-report.odt", "Holiday.mov"])}>Simulate 5 imports</Button>
          <Button size="sm" variant="tinted" tone="gray" magnetic={false} onClick={() => setExportOpen(true)}>Export…</Button>
          <Button size="sm" variant="tinted" tone="gray" magnetic={false} onClick={() => setWcOpen(true)}>Word Count…</Button>
          <Button size="sm" variant="tinted" tone="gray" magnetic={false} onClick={() => setUnsavedOpen(true)}>Close Document…</Button>
          <Button size="sm" variant="plain" tone="gray" magnetic={false} onClick={() => { setLoading(true); window.setTimeout(() => setLoading(false), 1500); }}>Show Loading State</Button>
        </div>
        {jobs.length > 0 && (
          <ImportProgress
            className="cd-imports"
            jobs={jobs}
            onCancel={(id) => setJobs((j) => j.filter((x) => x.id !== id))}
            onRetry={(id) => { const job = jobs.find((x) => x.id === id); if (job) { const fixed = { ...job, name: job.name.replace(/broken-?/i, ""), stage: "uploading" as const, progress: 0, error: undefined }; setJobs((j) => j.map((x) => (x.id === id ? fixed : x))); run(fixed); } }}
            onOpen={(id) => toast({ title: `Opening “${jobs.find((j) => j.id === id)?.name}”` })}
            onPassword={(id, pw) => { const job = jobs.find((x) => x.id === id); if (!job) return; if (pw !== "1234") { toast({ title: "Wrong password", description: "Hint for the demo: 1234", kind: "error" }); return; } run(job); }}
            onDismiss={(id) => setJobs((j) => j.filter((x) => x.id !== id))}
          />
        )}
        <Dialog open={tplOpen} onOpenChange={setTplOpen} title="Choose a Template" width={860} className="cd-tpldialog">
          <TemplateGallery
            templates={TEMPLATES}
            recent={["report", "letter"]}
            onBlank={() => { setTplOpen(false); toast({ title: "New blank document" }); }}
            onUse={(id) => { setTplOpen(false); setDocs((d) => [{ id: `n${Date.now()}`, name: TEMPLATES.find((t) => t.id === id)!.name, modified: Date.now(), owner: "You", thumbnail: TEMPLATES.find((t) => t.id === id)!.thumbnail }, ...d]); setView("recents"); }}
          />
        </Dialog>
        <ExportDialog open={exportOpen} onOpenChange={setExportOpen} documentName="Field Study: Summary" hasChanges hasComments onExport={(o) => toast({ title: `Exported ${o.fileName}`, description: "(Demo — no file was written.)", kind: "success" })} />
        <WordCountDialog
          open={wcOpen}
          onOpenChange={setWcOpen}
          stats={{ words: 2846, characters: 16511, charactersNoSpaces: 13790, paragraphs: 61, pages: 9, selection: { words: 128, characters: 731, charactersNoSpaces: 604, paragraphs: 2 } }}
          showInStatusBar={wcInBar}
          onShowInStatusBarChange={setWcInBar}
        />
        <UnsavedChangesDialog
          open={unsavedOpen}
          onOpenChange={setUnsavedOpen}
          documentName="Field Study"
          saving={saving}
          onSave={() => { setSaving(true); window.setTimeout(() => { setSaving(false); setUnsavedOpen(false); toast({ title: "Saved and closed", kind: "success" }); }, 900); }}
          onDontSave={() => { setUnsavedOpen(false); toast({ title: "Closed without saving" }); }}
        />
        <Dialog open={compareOpen} onOpenChange={setCompareOpen} title="Recovered vs. Saved" width={760} footer={<Button magnetic={false} onClick={() => setCompareOpen(false)}>Done</Button>}>
          <VersionCompare before={PARAS.slice(0, 4)} after={[PARAS[0]!, PARAS[1]!.replace("forty-seven", "forty-seven (median: thirty-eight)"), PARAS[2]!, "New: four people asked for a printed manual.", PARAS[3]!]} beforeLabel="Last saved" afterLabel="Recovered" />
        </Dialog>
      </TooltipProvider>
      <Checks
        items={[
          "Templates: categories, search, recents, keyboard grid, preview sheet with pages before committing",
          "Browser: grid/list, sort by date or name (natural: “Lecture 7” before “Lecture 10”), Recents/Starred/Trash, right-click and ⋯ menus, Enter renames (Finder-style, extension not selected), invalid or duplicate names explained, ⌘⌫ trashes with Undo, trash shows days left",
          "Empty, loading (skeleton) and error states",
          "Import: overlay only for real file drags and never flickers over children; type, size and empty-file checks with reasons; progress, converting, password, damaged-file retry, conversion report",
          "Export: what each format keeps, per-format options, file-name check (/ \\ : * ? \" < > |, reserved Windows names, leading dot)",
          "Word count splits selection and document; reading time",
          "Recovery: Discard asks first (safe choice focused); Compare opens the diff",
          "Close: Save is the default, Don’t Save on the left, Esc cancels, can’t close mid-save",
        ]}
      />
    </Section>
  );
}

// ===================================================================== extras
const SAMPLE_CODE = `function averageSetup(times: number[]): number {
  if (times.length === 0) return 0;
  const total = times.reduce((a, b) => a + b, 0);
  return total / times.length; // minutes
}

console.log(averageSetup([47, 38, 190, 22]));`;

function ExtrasSection() {
  const { toast } = useToast();
  const [lang, setLang] = useState("typescript");
  const [nums, setNums] = useState(true);
  const [wrap, setWrap] = useState(false);
  const [bmOpen, setBmOpen] = useState(false);
  const [xrefOpen, setXrefOpen] = useState(false);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([
    { id: "b1", name: "Method", page: 1, context: "We visited 42 sites…" },
    { id: "b2", name: "Appendix_A", page: 8, context: "Interview script" },
  ]);
  const [ac, setAc] = useState<AutocorrectSettingsValue>({
    smartQuotes: true, smartDashes: true, capitalizeSentences: true, correctSpelling: true, symbols: true, autoLists: true,
    replacements: [{ from: "teh", to: "the" }, { from: "omw", to: "On my way!" }, { from: "nw", to: "Northwind" }, { from: "(c)", to: "©" }],
  });
  const [text, setText] = useState("");
  const [undo, setUndo] = useState<{ rect: Rect; from: string; to: string; at: number } | null>(null);
  const [stopList, setStopList] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const onType = (v: string) => {
    // Correct the word just finished (on space or punctuation).
    const m = /(\S+)([\s.,!?])$/.exec(v);
    if (m && ac.correctSpelling) {
      const rule = ac.replacements.find((r) => r.from.toLowerCase() === m[1]!.toLowerCase());
      if (rule && !stopList.includes(rule.from)) {
        const at = v.length - m[0].length;
        const next = v.slice(0, at) + rule.to + m[2];
        setText(next);
        const el = inputRef.current!;
        const r = el.getBoundingClientRect();
        setUndo({ rect: { x: r.left + Math.min(r.width - 40, 10 + at * 7.2), y: r.top, width: 40, height: r.height }, from: m[1]!, to: rule.to, at });
        return;
      }
    }
    setText(v);
  };

  return (
    <Section id="s-extras" title="Editor extras" badge="New" note="Code blocks, bookmarks and cross-references, autocorrect, and version compare. Table merge/split now works in the 3b window: select a table, Shift-click a second cell, then Merge.">
      <TooltipProvider>
        <div className="cd-grid2">
          <div className="cd-card">
            <h3 className="cd-h3">Code block</h3>
            <CodeBlock code={SAMPLE_CODE} language={lang} onLanguageChange={setLang} lineNumbers={nums} onLineNumbersChange={setNums} wrap={wrap} onWrapChange={setWrap} highlight={[4]} />
          </div>
          <div className="cd-card">
            <h3 className="cd-h3">Bookmarks & cross-references</h3>
            <p className="cd-muted">Bookmarks follow Word’s naming rules, so documents survive a round-trip to .docx.</p>
            <div className="cd-row">
              <Button size="sm" variant="tinted" magnetic={false} onClick={() => setBmOpen(true)}>Bookmarks…</Button>
              <Button size="sm" variant="tinted" tone="gray" magnetic={false} onClick={() => setXrefOpen(true)}>Cross-Reference…</Button>
            </div>
            <h3 className="cd-h3 cd-h3--gap">Autocorrect</h3>
            <label className="cd-try">
              <span>Try typing “teh ” or “omw ”:</span>
              <input ref={inputRef} className="lk-find__input lk-linkpop__input" value={text} onChange={(e) => onType(e.target.value)} placeholder="Type here…" />
            </label>
            <AutocorrectUndo
              open={!!undo}
              onOpenChange={(o) => !o && setUndo(null)}
              rect={undo?.rect ?? null}
              from={undo?.from ?? ""}
              to={undo?.to ?? ""}
              onUndo={() => { if (!undo) return; setText((t) => t.slice(0, undo.at) + undo.from + t.slice(undo.at + undo.to.length)); inputRef.current?.focus(); }}
              onStop={() => { if (undo) setStopList((s) => [...s, undo.from]); inputRef.current?.focus(); }}
            />
          </div>
        </div>
        <div className="cd-grid2">
          <div className="cd-card">
            <h3 className="cd-h3">Autocorrect settings</h3>
            <AutocorrectSettings value={ac} onValueChange={setAc} />
          </div>
          <div className="cd-card">
            <h3 className="cd-h3">Compare versions</h3>
            <VersionCompare
              before={[PARAS[0]!, PARAS[1]!, PARAS[2]!, PARAS[3]!, PARAS[4]!, PARAS[5]!]}
              after={[PARAS[0]!, PARAS[1]!.replace("forty-seven", "forty-seven").replace("almost all", "nearly all"), "People with the one-page checklist finished in half the time.", PARAS[3]!, PARAS[4]!, PARAS[5]!, "Appendix A has the full interview script."]}
              beforeLabel="Yesterday 9:44 AM"
              afterLabel="Current"
            />
          </div>
        </div>
        <BookmarksDialog
          open={bmOpen}
          onOpenChange={setBmOpen}
          bookmarks={bookmarks}
          suggestedName="Setup times"
          onAdd={(name) => { setBookmarks((b) => [...b, { id: `b${Date.now()}`, name, page: 2, context: "Setup took an average…" }]); toast({ title: `Bookmark “${name}” added`, kind: "success" }); }}
          onGoTo={(id) => toast({ title: `Going to “${bookmarks.find((b) => b.id === id)?.name}”` })}
          onDelete={(id) => setBookmarks((b) => b.filter((x) => x.id !== id))}
        />
        <CrossReferenceDialog
          open={xrefOpen}
          onOpenChange={setXrefOpen}
          targets={[
            { id: "h1", kind: "heading", label: "Method", page: 1 },
            { id: "h2", kind: "heading", label: "Findings", page: 2 },
            { id: "h3", kind: "heading", label: "What we’ll do next", page: 3 },
            ...bookmarks.map((b) => ({ id: b.id, kind: "bookmark" as const, label: b.name, page: b.page })),
            { id: "t1", kind: "table", label: "Setup time by region", number: "Table 1", page: 2 },
            { id: "f1", kind: "figure", label: "Mountains at sunset", number: "Figure 1", page: 2 },
          ]}
          onInsert={({ format }) => toast({ title: "Reference inserted", description: `Format: ${format}` })}
        />
      </TooltipProvider>
      <Checks
        items={[
          "Code: Copy shows Copied, or explains when the clipboard is blocked; line numbers stay put while scrolling sideways; wrap toggle; highlighted lines",
          "Bookmarks: starts with a letter, letters/digits/_ only (any script, including combining marks like Devanagari), ≤ 40 chars, unique (case-insensitive); suggested name cleaned from the selection",
          "Cross-references: pick headings, bookmarks, tables, figures; insert as text, number, page or above/below; options that don’t apply are disabled",
          "Autocorrect: correction popover never takes focus; Undo restores the exact text; Stop Correcting adds an exception; rules can’t contain spaces or duplicate",
          "Compare: word-level diff inside changed paragraphs, whole added/removed paragraphs, unchanged runs collapse, counts of words added/removed; side-by-side stacks on narrow screens",
        ]}
      />
    </Section>
  );
}

// ===================================================================== page
export function CollabDemo() {
  return (
    <>
      <CollabSection />
      <FilesSection />
      <Section id="s-mobile" title="Mobile" badge="New" note="Shown in a phone frame here. Tap “Show keyboard” to see the bar ride on top of it, Aa for the format sheet (drag the grabber), and drag the blue handles to change the selection.">
        <MobileDemo />
        <Checks
          items={[
            "Keyboard bar follows the on-screen keyboard via VisualViewport (ignores small URL-bar changes); buttons don’t steal focus, so the keyboard stays open; scrolls sideways with fade edges; arrow keys move between buttons",
            "Bottom sheet: detents, flick down to close, drag up to expand; Esc, backdrop tap and Close button; focus moves in, is trapped, and returns; works inside any container",
            "Selection handles: 44×44 touch targets, grab offset kept so the handle doesn’t jump, knob grows while dragging",
            "Edit menu: flips below the selection near the top, stays on screen, pages with ‹ › when items don’t fit, never takes focus",
          ]}
        />
      </Section>
      <Section id="s-responsive" title="Responsive toolbar" badge="New" note="Drag the width slider. Items move into More by priority, keeping their order.">
        <ResponsiveDemo />
      </Section>
      <ExtrasSection />
    </>
  );
}

