/**
 * Demo only: batch 4ab (social: navigation, posts, profiles, stories, video,
 * messaging). People, posts and the network are made up and simulated.
 */
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useToast } from "@aadi-ui/react";
import {
  ActionSheet,
  AttachmentSheet,
  Avatar,
  ChatHeader,
  ChatList,
  CommentsSheet,
  MessageComposer,
  MessageThread,
  SearchField,
  SnapFeed,
  StoryTray,
  StoryViewer,
  VerticalVideo,
  type ChatMessage,
  type ChatSummary,
  type CommentData,
  type LiveComment,
  type RingState,
  FeedTabs,
  FollowButton,
  Icon,
  LargeTitleBar,
  LikeButton,
  MediaGrid,
  NotificationsList,
  PeopleSuggestions,
  PillButton,
  PostCard,
  Pressable,
  ProfileHeader,
  ReactionButton,
  TabBar,
  VoteControl,
  useOptimisticToggle,
  type ActionSheetAction,
  type FollowState,
  type PostData,
  type Vote,
} from "@aadi-ui/social";
import { NOW, Scene, ScenePhoto, chats as initialChats, comments as initialComments, gridItems, initialPosts, liveLines, liveSeed, me, notifGroups, people, reelItems, reels, storyUsers, suggestions as initialSuggestions, thread as initialThread } from "./social-model";
import { Section, Checks } from "./pv-ui";
import "./social-demo.css";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/* ---------------------------------------------------------------- phone frame */
export function Phone({ children, label, dark }: { children: ReactNode; label: string; dark?: boolean }) {
  return (
    <figure className="sd-phone" data-dark={dark || undefined}>
      <div className="sd-phone__screen" data-lks-bounds="" data-lk-theme={dark ? "dark" : undefined}>
        <div className="sd-status" aria-hidden="true">
          <span>9:41</span>
          <span className="sd-island" />
          <span className="sd-status__r">
            <svg width="17" height="11" viewBox="0 0 17 11"><path d="M1 8h2v3H1zM5 6h2v5H5zM9 3.5h2V11H9zM13 1h2v10h-2z" fill="currentColor" /></svg>
            <svg width="15" height="11" viewBox="0 0 15 11"><path d="M7.5 2.2c2 0 3.9.8 5.3 2.1l1-1A8.9 8.9 0 0 0 7.5.8 8.9 8.9 0 0 0 1.2 3.3l1 1a7.5 7.5 0 0 1 5.3-2.1zm0 3a4.6 4.6 0 0 1 3.2 1.3l1-1a6 6 0 0 0-8.4 0l1 1a4.6 4.6 0 0 1 3.2-1.3zm0 3 1.6 1.6-1.6 1.6-1.6-1.6z" fill="currentColor" /></svg>
            <svg width="25" height="12" viewBox="0 0 25 12"><rect x=".5" y=".5" width="21" height="11" rx="3.5" fill="none" stroke="currentColor" opacity=".4" /><rect x="2" y="2" width="16" height="8" rx="2" fill="currentColor" /><path d="M23 4v4c.8-.3 1.3-1.1 1.3-2S23.8 4.3 23 4z" fill="currentColor" opacity=".5" /></svg>
          </span>
        </div>
        {children}
        <span className="sd-homebar" aria-hidden="true" />
      </div>
      <figcaption className="lk-sr-only">{label}</figcaption>
    </figure>
  );
}

/* ---------------------------------------------------------------- the app */
type Tab = "home" | "search" | "reels" | "activity" | "profile";

function MomentsApp({ failNext, setFailNext, initialTab = "home", name = "Moments" }: { failNext: boolean; setFailNext: (v: boolean) => void; initialTab?: Tab; name?: string }) {
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>(initialTab);
  const [storyOpen, setStoryOpen] = useState<number | null>(null);
  const [seen, setSeen] = useState<Record<string, boolean>>({});
  const [uploading, setUploading] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [cmts, setCmts] = useState<CommentData[]>(initialComments);
  const [muted, setMuted] = useState(true);
  const [following, setFollowing] = useState<Record<string, boolean>>({});
  const [posts, setPosts] = useState(initialPosts);
  const [feed, setFeed] = useState("foryou");
  const [sugg, setSugg] = useState(initialSuggestions);
  const [sheet, setSheet] = useState<{ title?: string; message?: string; actions: ActionSheetAction[] } | null>(null);
  const [profileTab, setProfileTab] = useState("posts");
  const [follow, setFollow] = useState<FollowState>("following");
  const [notifs, setNotifs] = useState(notifGroups);
  const scroller = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const failRef = useRef(failNext);
  failRef.current = failNext;

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [tab]);

  const commit = useCallback(
    (id: string, field: "liked" | "saved") => async (v: boolean) => {
      await wait(500);
      if (failRef.current) {
        setFailNext(false);
        toast({ title: "Couldn't update. Check your connection.", kind: "error" });
        throw new Error("offline");
      }
      setPosts((ps) => ps.map((p) => (p.id === id ? { ...p, [field]: v, likes: field === "liked" ? p.likes + (v ? 1 : -1) : p.likes } : p)));
    },
    [toast],
  );

  const more = (p: PostData) =>
    setSheet({
      actions: [
        { label: p.saved ? "Remove from saved" : "Save", icon: "bookmark", onSelect: () => toast({ title: "Saved" }) },
        { label: "Copy link", icon: "link", onSelect: () => toast({ title: "Link copied" }) },
        { label: "Not interested", icon: "eyeOff", onSelect: () => setPosts((ps) => ps.filter((x) => x.id !== p.id)) },
        {
          label: `Unfollow ${p.author.handle}`,
          destructive: true,
          onSelect: () => toast({ title: `Unfollowed ${p.author.handle}` }),
        },
        { label: "Report", destructive: true, icon: "flag", onSelect: () => toast({ title: "Thanks for letting us know" }) },
      ],
    });

  const saveTarget = () => screen.current?.querySelector('.lks-tabbar [aria-label^="Profile"]') ?? null;

  const header = (title: string, extra?: ReactNode, trailing?: ReactNode) => (
    <LargeTitleBar key={tab} title={title} scrollRef={scroller} hideOnScroll={tab === "home"} trailing={trailing} accessory={extra} />
  );

  let body: ReactNode = null;
  if (tab === "home")
    body = (
      <>
        {header(
          "Moments",
          <FeedTabs aria-label="Feed" tabs={[{ id: "foryou", label: "For you" }, { id: "following", label: "Following", badge: true }]} value={feed} onValueChange={setFeed} />,
          <>
            <Pressable aria-label="Activity, 2 new" onClick={() => setTab("activity")}>
              <Icon name="heart" size={24} />
              <span className="sd-dot" aria-hidden="true" />
            </Pressable>
            <Pressable aria-label="Messages" onClick={() => toast({ title: "Messages are in the next section" })}>
              <Icon name="send" size={23} />
            </Pressable>
          </>,
        )}
        <StoryTray
          self={{ person: me, uploading, onAdd: () => { setUploading(true); window.setTimeout(() => setUploading(false), 3000); } }}
          items={storyUsers.map((u) => ({ person: u.person, ring: (seen[u.person.id] ? "seen" : u.closeFriends ? "closeFriends" : "new") as RingState }))}
          onOpen={setStoryOpen}
        />
        <div role="feed" aria-label="Posts" aria-busy="false">
          {posts.map((p, i) => (
            <Fragment key={p.id}>
              <PostCard
                post={p}
                now={NOW}
                position={{ index: i, total: posts.length }}
                onLikeChange={commit(p.id, "liked")}
                onSaveChange={commit(p.id, "saved")}
                saveTarget={saveTarget}
                onComment={() => setCommentsOpen(true)}
                onShare={() => toast({ title: "Share sheet" })}
                onMore={() => more(p)}
                onAuthor={() => setTab("profile")}
                onTag={(t) => toast({ title: `#${t}` })}
                onMention={(h) => toast({ title: `@${h}` })}
              />
              {i === 1 && (
                <article aria-label="Suggested for you">
                <PeopleSuggestions
                  people={sugg}
                  onDismiss={(id) => setSugg((s) => s.filter((x) => x.person.id !== id))}
                  onFollowChange={(id, n) => setSugg((s) => s.map((x) => (x.person.id === id ? { ...x, state: n } : x)))}
                  onSeeAll={() => toast({ title: "See all" })}
                />
                </article>
              )}
            </Fragment>
          ))}
          <p className="sd-end">You're all caught up</p>
        </div>
      </>
    );
  else if (tab === "activity")
    body = (
      <>
        {header("Activity")}
        <NotificationsList
          groups={notifs}
          now={NOW}
          onFollowChange={(n, s) => setNotifs((g) => g.map((gr) => ({ ...gr, items: gr.items.map((x) => (x.id === n.id ? { ...x, followState: s } : x)) })))}
          onRequest={(n, ok) => {
            setNotifs((g) => g.map((gr) => ({ ...gr, items: gr.items.filter((x) => x.id !== n.id) })));
            toast({ title: ok ? `${n.actors[0]!.name} can now see your posts` : "Request removed" });
          }}
        />
      </>
    );
  else if (tab === "profile")
    body = (
      <>
        {header(people.mira!.handle!, undefined, (
          <Pressable aria-label="Menu">
            <Icon name="moreCircle" size={24} />
          </Pressable>
        ))}
        <ProfileHeader
          person={people.mira!}
          ring="new"
          category="Photographer"
          bio={"Chasing early light & quiet places.\nPrints open twice a year — next drop in March.\nBased in the hills, usually outside."}
          link={{ label: "mira-holt.example", href: "https://example.com" }}
          stats={[
            { label: "Posts", one: "post", value: 482 },
            { label: "Followers", one: "follower", value: 128_400, onPress: () => toast({ title: "Followers" }) },
            { label: "Following", one: "following", value: 311, onPress: () => toast({ title: "Following" }) },
          ]}
          mutuals={{ people: [people.theo!, people.ava!, people.kenji!], total: 14 }}
          onAvatar={() => setStoryOpen(0)}
          actions={
            <>
              <FollowButton
                block
                name="Mira Holt"
                state={follow}
                onStateChange={setFollow}
                onUnfollowRequest={() =>
                  setSheet({
                    title: "Unfollow mira.holt?",
                    message: "Their posts will no longer show up in your feed. You can still see their profile.",
                    actions: [{ label: "Unfollow", destructive: true, onSelect: () => setFollow("none") }],
                  })
                }
              />
              <PillButton block>Message</PillButton>
              <PillButton icon="userPlus" label="Suggested accounts" />
            </>
          }
        />
        <div className="sd-sticky">
          <FeedTabs
            aria-label="Profile content"
            variant="underline"
            tabs={[{ id: "posts", label: "Posts" }, { id: "reels", label: "Reels" }, { id: "tagged", label: "Tagged" }]}
            icons={{ posts: "grid", reels: "film", tagged: "user" }}
            value={profileTab}
            onValueChange={setProfileTab}
          />
        </div>
        {profileTab === "tagged" ? (
          <p className="sd-empty">
            <Icon name="user" size={40} strokeWidth={1.4} />
            <strong>Photos of Mira</strong>
            <span>When people tag Mira in photos, they'll appear here.</span>
          </p>
        ) : (
          <MediaGrid items={profileTab === "posts" ? gridItems : reelItems} tall={profileTab === "reels"} label={profileTab === "posts" ? "Posts" : "Reels"} onOpen={(it) => toast({ title: it.alt })} />
        )}
      </>
    );
  else if (tab === "search")
    body = (
      <>
        {header("Search", <SearchBox label={`Search ${name}`} />)}
        <MediaGrid items={[...gridItems].reverse()} label="Explore" />
      </>
    );

  return (
    <div ref={screen} className="sd-app" data-reels={tab === "reels" || undefined}>
      <span className="sd-statusbg" aria-hidden="true" />
      {tab === "reels" ? (
        <div className="sd-reels">
          <SnapFeed
            items={reels}
            getKey={(r) => r.id}
            label="Reels"
            render={(r, active) => (
              <ReelPage r={r} active={active} muted={muted} setMuted={setMuted} following={!!following[r.author.id]} onFollow={() => setFollowing((f) => ({ ...f, [r.author.id]: true }))} onComments={() => setCommentsOpen(true)} />
            )}
          />
        </div>
      ) : (
        <div ref={scroller} className="sd-scroll" tabIndex={-1}>
          {body}
        </div>
      )}
      <TabBar
        contained
        label={name}
        value={tab}
        onValueChange={(v) => setTab(v as Tab)}
        onReselect={() => scroller.current?.scrollTo({ top: 0, behavior: "smooth" })}
        create={{ label: "New post", onPress: () => toast({ title: "Create" }) }}
        items={[
          { id: "home", label: "Home", icon: "home" },
          { id: "search", label: "Search", icon: "search" },
          { id: "reels", label: "Reels", icon: "film" },
          { id: "activity", label: "Activity", icon: "heart", badge: 3 },
          {
            id: "profile",
            label: "Profile",
            icon: "user",
            render: (on) => (
              <span className="sd-tabav" data-on={on || undefined}>
                <Avatar person={me} size={26} />
              </span>
            ),
          },
        ]}
      />
      <StoryViewer
        contained
        open={storyOpen !== null}
        users={storyUsers}
        startUser={storyOpen ?? 0}
        now={NOW}
        onOpenChange={() => setStoryOpen(null)}
        onSegmentView={(u) => setSeen((s) => (s[storyUsers[u]!.person.id] ? s : { ...s, [storyUsers[u]!.person.id]: true }))}
        onReply={(u) => toast({ title: `Reply sent to ${u.person.handle}` })}
      />
      <CommentsSheet
        contained
        open={commentsOpen}
        onOpenChange={setCommentsOpen}
        comments={cmts}
        me={me}
        creator={people.mira}
        total={214}
        now={NOW}
        onPost={(text, to) => {
          const c: CommentData = { id: `c${Date.now()}`, author: me, text, time: NOW, likes: 0, liked: false, pending: true };
          setCmts((cs) => (to ? cs.map((x) => (x.id === to.id ? { ...x, replies: [...(x.replies ?? []), c] } : x)) : [...cs, c]));
          window.setTimeout(() => setCmts((cs) => cs.map((x) => (x.id === c.id ? { ...x, pending: false } : { ...x, replies: x.replies?.map((r) => (r.id === c.id ? { ...r, pending: false } : r)) }))), 900);
        }}
      />
      <ActionSheet contained open={!!sheet} onOpenChange={(o) => !o && setSheet(null)} title={sheet?.title} message={sheet?.message} actions={sheet?.actions ?? []} />
    </div>
  );
}

function SearchBox({ label }: { label: string }) {
  const [q, setQ] = useState("");
  return <SearchField value={q} onValueChange={setQ} placeholder="Search" label={label} />;
}

/** One reel page; live ones get a simulated comment stream while on screen. */
function ReelPage({ r, active, muted, setMuted, following, onFollow, onComments }: { r: (typeof reels)[number]; active: boolean; muted: boolean; setMuted: (m: boolean) => void; following: boolean; onFollow: () => void; onComments: () => void }) {
  const { toast } = useToast();
  const [list, setList] = useState<LiveComment[]>(liveSeed);
  useEffect(() => {
    if (!active || !r.live) return;
    let i = 0;
    const t = window.setInterval(() => {
      const [who, text] = liveLines[i++ % liveLines.length]!;
      setList((l) => [...l.slice(-8), { id: `${Date.now()}`, person: people[who]!, text }]);
    }, 1800);
    return () => window.clearInterval(t);
  }, [active, r.live]);
  return (
    <VerticalVideo
      author={r.author}
      caption={r.caption}
      sound={r.sound}
      background={r.background}
      active={active}
      muted={muted}
      onMutedChange={setMuted}
      likes={r.likes}
      liked={r.liked}
      comments={r.comments}
      shares={r.shares}
      onComment={onComments}
      onShare={() => toast({ title: "Share sheet" })}
      onMore={() => toast({ title: "More" })}
      following={following}
      onFollow={onFollow}
      live={r.live ? { viewers: 1834, comments: list, onSend: (t) => setList((l) => [...l.slice(-8), { id: `${Date.now()}`, person: me, text: t }]) } : undefined}
    >
      <ScenePhoto name={r.photo} seed={r.seed} />
    </VerticalVideo>
  );
}

/* ---------------------------------------------------------------- messages app */
function MessagesApp({ startChat }: { startChat?: string }) {
  const { toast } = useToast();
  const [chatList, setChatList] = useState<ChatSummary[]>(initialChats);
  const [open, setOpen] = useState<string | null>(startChat ?? null);
  const [msgs, setMsgs] = useState<ChatMessage[]>(initialThread);
  const [draft, setDraft] = useState("");
  const [reply, setReply] = useState<ChatMessage | null>(null);
  const [editing, setEditing] = useState<ChatMessage | null>(null);
  const [typing, setTyping] = useState(false);
  const [attach, setAttach] = useState(false);
  const [q, setQ] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const meId = "me";
  const ppl = { ...people, me };

  useEffect(() => {
    const el = scroller.current;
    if (el && open) el.scrollTop = el.scrollHeight;
  }, [msgs.length, open, typing]);

  const add = (m: Omit<ChatMessage, "id" | "from" | "time" | "status">) => {
    const id = `m${Date.now()}`;
    setMsgs((ms) => [...ms, { ...m, id, from: meId, time: NOW + ms.length * 1000, status: "sending", replyTo: reply?.id }]);
    setReply(null);
    window.setTimeout(() => setMsgs((ms) => ms.map((x) => (x.id === id ? { ...x, status: "delivered" } : x))), 700);
    window.setTimeout(() => setMsgs((ms) => ms.map((x) => (x.id === id ? { ...x, status: "read" } : x))), 1800);
    window.setTimeout(() => setTyping(true), 2000);
    window.setTimeout(() => {
      setTyping(false);
      setMsgs((ms) => [...ms, { id: `r${Date.now()}`, from: "theo", time: NOW + ms.length * 1000, text: ["👍", "Perfect", "Ha, love it", "On my way"][ms.length % 4] }]);
    }, 4200);
  };

  const chat = chatList.find((c) => c.id === open);
  if (open && chat)
    return (
      <div className="sd-app sd-msgs">
        <span className="sd-statusbg" aria-hidden="true" />
        <div className="sd-chatcol">
          <div className="sd-chathead">
            <ChatHeader person={chat.person} online={chat.online} subtitle={typing ? "typing…" : chat.online ? "Active now" : "Active 2h ago"} onBack={() => setOpen(null)} unread={chatList.reduce((n, c) => n + (c.unread ?? 0), 0)} onCall={() => toast({ title: "Calls are in batch 4c" })} onVideo={() => toast({ title: "Calls are in batch 4c" })} />
          </div>
          <div ref={scroller} className="sd-chatscroll">
            <MessageThread
              messages={msgs}
              meId={meId}
              people={ppl}
              now={NOW}
              typing={typing ? [people.theo!] : []}
              onReply={(m) => setReply(m)}
              onReact={(m, g) =>
                setMsgs((ms) =>
                  ms.map((x) => {
                    if (x.id !== m.id) return x;
                    const others = (x.reactions ?? []).map((r) => ({ ...r, by: r.by.filter((b) => b !== meId) })).filter((r) => r.by.length);
                    if (!g) return { ...x, reactions: others };
                    const hit = others.find((r) => r.glyph === g);
                    return { ...x, reactions: hit ? others.map((r) => (r === hit ? { ...r, by: [...r.by, meId] } : r)) : [...others, { glyph: g, by: [meId] }] };
                  }),
                )
              }
              onRetry={(m) => {
                setMsgs((ms) => ms.map((x) => (x.id === m.id ? { ...x, status: "sending" } : x)));
                window.setTimeout(() => setMsgs((ms) => ms.map((x) => (x.id === m.id ? { ...x, status: "delivered" } : x))), 900);
              }}
              onDelete={(m) => setMsgs((ms) => ms.map((x) => (x.id === m.id ? { ...x, deleted: true, reactions: [] } : x)))}
              onCopy={(m) => {
                navigator.clipboard?.writeText(m.text ?? "").catch(() => {});
                toast({ title: "Copied" });
              }}
              onEdit={(m) => {
                setEditing(m);
                setDraft(m.text ?? "");
              }}
            />
          </div>
          <MessageComposer
            value={draft}
            onValueChange={setDraft}
            replyTo={reply ? { name: reply.from === meId ? "yourself" : ppl[reply.from as keyof typeof ppl]?.name ?? "", text: reply.text ?? (reply.voice ? "Voice message" : "Photo") } : null}
            onCancelReply={() => setReply(null)}
            editing={!!editing}
            onCancelEdit={() => {
              setEditing(null);
              setDraft("");
            }}
            onSend={(text) => {
              if (editing) {
                setMsgs((ms) => ms.map((x) => (x.id === editing.id ? { ...x, text, edited: true } : x)));
                setEditing(null);
              } else add({ text });
              setDraft("");
            }}
            onSendVoice={(duration, waveform) => add({ voice: { duration, waveform } })}
            onAttach={() => setAttach(true)}
            onCamera={() => toast({ title: "Camera" })}
          />
        </div>
        <AttachmentSheet contained open={attach} onOpenChange={setAttach} onPick={(id) => (id === "photos" ? add({ image: { background: "linear-gradient(160deg,#a1c4fd,#c2e9fb)", alt: "Photo", children: <Scene seed={21} /> } }) : toast({ title: id }))} />
      </div>
    );

  const shown = chatList.filter((c) => !q || c.person.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="sd-app sd-msgs">
      <span className="sd-statusbg" aria-hidden="true" />
      <div ref={scroller} className="sd-scroll" tabIndex={-1}>
        <LargeTitleBar title="Messages" scrollRef={scroller} trailing={<Pressable aria-label="New message"><Icon name="edit" size={22} /></Pressable>} accessory={<SearchField value={q} onValueChange={setQ} label={startChat ? "Search conversations (second phone)" : "Search conversations"} />} />
        <ChatList
          chats={shown}
          now={NOW}
          onOpen={(c) => {
            setChatList((l) => l.map((x) => (x.id === c.id ? { ...x, unread: 0 } : x)));
            if (c.id === "ch1") setOpen(c.id);
            else toast({ title: `Open ${c.person.name} (only Theo's chat is wired up in the demo)` });
          }}
          onAction={(c, a) => {
            if (a === "delete" || a === "archive") {
              setChatList((l) => l.filter((x) => x.id !== c.id));
              toast({ title: a === "delete" ? "Conversation deleted" : "Archived", action: { label: "Undo", onClick: () => setChatList((l) => [...l, c]) } });
            } else if (a === "pin") setChatList((l) => l.map((x) => (x.id === c.id ? { ...x, pinned: !x.pinned } : x)));
            else if (a === "mute") setChatList((l) => l.map((x) => (x.id === c.id ? { ...x, muted: !x.muted } : x)));
            else if (a === "read") setChatList((l) => l.map((x) => (x.id === c.id ? { ...x, unread: x.unread ? 0 : 1 } : x)));
          }}
        />
        {shown.length === 0 && <p className="sd-empty"><strong>No results</strong><span>No conversations match “{q}”.</span></p>}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- loose components */
function Gallery() {
  const [reaction, setReaction] = useState<string | null>(null);
  const [vote, setVote] = useState<Vote>(null);
  const [vote2, setVote2] = useState<Vote>("up");
  const [f, setF] = useState<FollowState[]>(["none", "followsYou", "following", "requested"]);
  const like = useOptimisticToggle(false, 99, () => wait(300));
  return (
    <div className="sd-gallery">
      <div className="sd-card">
        <h3>Reactions</h3>
        <p>Tap for 👍. Press and hold, then slide across and lift. Keyboard: ↑ opens, ← → choose, Enter.</p>
        <div className="sd-forum">
          <Avatar person={people.lucas!} size={36} />
          <div>
            <strong>Lucas Ferreira</strong>
            <span> moved the team lunch to Friday.</span>
          </div>
        </div>
        <div className="sd-row">
          <ReactionButton value={reaction} onValueChange={setReaction} idleIcon="smile" />
          <span className="sd-muted">{reaction ? "You reacted" : "No reaction"}</span>
        </div>
      </div>
      <div className="sd-card">
        <h3>Votes</h3>
        <p>Tap the same arrow again to clear it. The score rolls.</p>
        <div className="sd-row">
          <VoteControl score={4210 + (vote === "up" ? 1 : vote === "down" ? -1 : 0)} vote={vote} onVote={setVote} />
          <VoteControl orientation="vertical" score={98 + (vote2 === "up" ? 1 : vote2 === "down" ? -1 : 0)} vote={vote2} onVote={setVote2} />
        </div>
      </div>
      <div className="sd-card">
        <h3>Follow states</h3>
        <p>Follow → Following, private → Requested, Follow back.</p>
        <div className="sd-col">
          {f.map((s, i) => (
            <div className="sd-row sd-person" key={i}>
              <Avatar person={[people.noor!, people.lucas!, people.theo!, people.lena!][i]!} size={36} />
              <span className="sd-grow">{[people.noor!, people.lucas!, people.theo!, people.lena!][i]!.name}</span>
              <FollowButton size="sm" name="them" state={s} privateAccount={i === 3} onStateChange={(n) => setF((a) => a.map((x, j) => (j === i ? n : x)))} />
            </div>
          ))}
        </div>
      </div>
      <div className="sd-card">
        <h3>Like</h3>
        <p>Pops, throws a trail, count rolls.</p>
        <div className="sd-row">
          <LikeButton liked={like.on} onClick={() => like.toggle()} failed={like.failed} size={32} />
          <strong>{like.count}</strong>
        </div>
      </div>
    </div>
  );
}

export function SocialDemo() {
  const [fail, setFail] = useState(false);
  return (
    <>
      <Section id="sd-app" title="Feed, stories, reels & profile" badge="4ab" note="A working mini app. Tap a story ring, double-tap a photo, swipe the carousel, save a post (it flies to your profile tab), open ··· for the action sheet, scroll to collapse the title. The second phone starts on Reels.">
        <label className="sd-fail">
          <input type="checkbox" checked={fail} onChange={(e) => setFail(e.target.checked)} />
          Fail the next like or save (simulate offline)
        </label>
        <div className="sd-stage">
          <Phone label="Moments app, home feed">
            <MomentsApp failNext={fail} setFailNext={setFail} />
          </Phone>
          <Phone label="Moments app, reels" dark>
            <MomentsApp failNext={fail} setFailNext={setFail} initialTab="reels" name="Moments (second phone)" />
          </Phone>
        </div>
        <Checks
          items={[
            "Likes and saves are optimistic; a failed request rolls back, shakes the button and shows a toast",
            "Double-tap only counts two taps close together in time and place; it never un-likes",
            "Carousel uses native scroll-snap (momentum on iOS), arrows for mouse users, ← → keys, “2/4” counter and page dots",
            "Images lazy-load and keep their aspect ratio so the feed doesn't jump; off-screen posts skip rendering",
            "Counts are compact (12.8K) on screen but read in full (12,844 likes) by screen readers",
            "Stories: tap sides, hold to pause (chrome fades), swipe sideways for the next person (cube turn), swipe down to close; ← → Space Esc; pauses while you type a reply or the tab is hidden",
            "Seen story rings turn grey; uploading shows a spinning ring",
            "Reels: one video plays at a time (the one on screen); tap pauses after the double-tap window so a double-tap never pauses",
            "Scrubber grows while dragging and shows the time; keyboard: Space, M, and the range input",
            "Live: viewers, comment stream (announced politely), floating hearts with a wobbling trail",
            "Re-tapping the current tab scrolls to top; tab bar and bars turn solid with Reduce Transparency",
            "Unfollow asks first; Requested can be cancelled; dismissed suggestions collapse and the rest slide over",
            "RTL: carousel, arrows, story taps, swipe directions and the reaction trail flip",
          ]}
        />
      </Section>
      <Section id="sd-msg" title="Messages" badge="4ab" note="Swipe a conversation left or right (touch) or right-click it. In Theo's chat: long-press or right-click a bubble, swipe a bubble right to reply, hold the mic to record (slide left to cancel, up to lock), tap the red ! to retry.">
        <div className="sd-stage">
          <Phone label="Messages, conversation list">
            <MessagesApp />
          </Phone>
          <Phone label="Messages, chat with Theo" dark>
            <MessagesApp startChat="ch1" />
          </Phone>
        </div>
        <Checks
          items={[
            "Bubbles group by sender within 3 minutes; tails only on the last of a group; day and time separators",
            "Delivery shown once, under your latest message (Sending → Delivered → Read)",
            "Failed messages: red ! button with an accessible “Retry” label",
            "Reply quotes jump to (and flash) the original; deleted originals say so",
            "Swipe to reply has a rubber band past the threshold and one haptic tick when armed",
            "Long-press menu: reactions + Reply/Copy/Edit/Unsend, blurred backdrop, arrow keys, Esc, focus returns",
            "Composer grows to five lines; Enter sends with a keyboard, inserts a new line on touch screens; IME composition is respected",
            "Recording: too-short notes aren't sent (a hint explains); tap the mic for hands-free; the lock and trash work without dragging",
            "Voice bubbles: seekable waveform (also with ← →), 1× / 1.5× / 2×",
            "Chat list: long swipe archives, only one row open at a time, swipe actions are hidden from tab order until revealed",
            "Unread counts, muted (grey badge), pinned, drafts in red, live typing dots",
          ]}
        />
      </Section>
      <Section id="sd-bits" title="Reactions, votes, follow, like" note="The pieces on their own. Magnetic hover with a mouse; iOS press-and-dim on touch.">
        <Gallery />
      </Section>
    </>
  );
}
