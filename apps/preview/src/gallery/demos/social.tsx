/** Gallery demos: @aadi-ui/social (batch 4ab). People and posts are made up. */
import { useEffect, useRef, useState } from "react";
import { useToast } from "@aadi-ui/react";
import {
  ActionSheet,
  AttachmentSheet,
  Avatar,
  ChatHeader,
  ChatList,
  CommentsSheet,
  CountBadge,
  DeliveryTicks,
  ExpandableText,
  FeedTabs,
  FollowButton,
  Icon,
  LargeTitleBar,
  LikeButton,
  LiveBadge,
  MediaCarousel,
  MediaGrid,
  MessageComposer,
  MessageThread,
  NotificationsList,
  PageDots,
  PeopleSuggestions,
  PillButton,
  PostCard,
  Pressable,
  ProfileHeader,
  ReactionButton,
  RollingCount,
  SearchField,
  SnapFeed,
  StoryTray,
  StoryViewer,
  TabBar,
  TypingIndicator,
  VerifiedBadge,
  VerticalVideo,
  VoiceBubble,
  VoteControl,
  useOptimisticToggle,
  type ChatMessage,
  type CommentData,
  type FollowState,
  type RingState,
  type Vote,
} from "@aadi-ui/social";
import { NOW, Scene, ScenePhoto, chats as initialChats, comments as initialComments, gridItems, initialPosts, me, notifGroups, people, reels, storyUsers, suggestions as initialSuggestions, thread as initialThread } from "../../social-model";
import type { DemoProps } from "../types";


const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 } as const;
const col = { display: "grid", gap: 10 } as const;
const muted = { margin: 0, color: "var(--lk-text-secondary)", fontSize: 14 } as const;
/** Fills a phone-sized frame and scrolls. */
const screen = { position: "absolute", inset: 0, overflowY: "auto", overscrollBehavior: "contain", background: "var(--lk-bg)" } as const;

/* ================================================================ navigation */
export function TabBarDemo() {
  const [tab, setTab] = useState("home");
  const { toast } = useToast();
  return (
    <div style={screen}>
      <div style={{ display: "grid", placeItems: "center", height: "calc(100% - 84px)", color: "var(--lk-text-secondary)", fontSize: 15 }}>
        {tab[0]!.toUpperCase() + tab.slice(1)} · tap the same tab again to scroll to top
      </div>
      <TabBar
        contained
        label="Moments"
        value={tab}
        onValueChange={setTab}
        onReselect={() => toast({ title: "Scrolled to top" })}
        create={{ label: "New post", onPress: () => toast({ title: "Create" }) }}
        items={[
          { id: "home", label: "Home", icon: "home" },
          { id: "search", label: "Search", icon: "search" },
          { id: "reels", label: "Reels", icon: "film" },
          { id: "activity", label: "Activity", icon: "heart", badge: 3 },
          { id: "profile", label: "Profile", icon: "user" },
        ]}
      />
    </div>
  );
}

export function LargeTitleBarDemo() {
  const scroller = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState("");
  return (
    <div ref={scroller} style={screen}>
      <LargeTitleBar
        title="Messages"
        scrollRef={scroller}
        trailing={<Pressable aria-label="New message"><Icon name="edit" size={22} /></Pressable>}
        accessory={<SearchField value={q} onValueChange={setQ} label="Search conversations" />}
      />
      <div style={{ padding: "8px 16px 40px", display: "grid", gap: 10 }}>
        {Array.from({ length: 14 }, (_, i) => (
          <div key={i} style={{ height: 56, borderRadius: 14, background: "var(--lk-fill)" }} />
        ))}
      </div>
    </div>
  );
}

export function FeedTabsDemo() {
  const [feed, setFeed] = useState("foryou");
  const [profile, setProfile] = useState("posts");
  return (
    <div style={{ ...col, width: 360 }}>
      <FeedTabs aria-label="Feed" tabs={[{ id: "foryou", label: "For you" }, { id: "following", label: "Following", badge: true }]} value={feed} onValueChange={setFeed} />
      <FeedTabs aria-label="Profile content" variant="underline" tabs={[{ id: "posts", label: "Posts" }, { id: "reels", label: "Reels" }, { id: "tagged", label: "Tagged" }]} icons={{ posts: "grid", reels: "film", tagged: "user" }} value={profile} onValueChange={setProfile} />
    </div>
  );
}

/* ================================================================ buttons */
export function LikeButtonDemo() {
  const like = useOptimisticToggle(false, 99, () => new Promise((r) => setTimeout(r, 300)));
  return (
    <div style={row}>
      <LikeButton liked={like.on} onClick={() => like.toggle()} failed={like.failed} size={36} />
      <strong style={{ fontSize: 20, fontVariantNumeric: "tabular-nums" }}>
        <RollingCount value={like.count} label="likes" />
      </strong>
    </div>
  );
}

export function ReactionButtonDemo() {
  const [reaction, setReaction] = useState<string | null>(null);
  return (
    <div style={{ ...col, width: 320 }}>
      <div style={row}>
        <Avatar person={people.lucas!} size={36} />
        <span><strong>Lucas Ferreira</strong> moved the team lunch to Friday.</span>
      </div>
      <div style={row}>
        <ReactionButton value={reaction} onValueChange={setReaction} idleIcon="smile" />
        <span style={muted}>{reaction ? "You reacted" : "Tap, or press and slide"}</span>
      </div>
    </div>
  );
}

export function VoteControlDemo() {
  const [vote, setVote] = useState<Vote>(null);
  const [vote2, setVote2] = useState<Vote>("up");
  return (
    <div style={{ ...row, gap: 30 }}>
      <VoteControl score={4210 + (vote === "up" ? 1 : vote === "down" ? -1 : 0)} vote={vote} onVote={setVote} />
      <VoteControl orientation="vertical" score={98 + (vote2 === "up" ? 1 : vote2 === "down" ? -1 : 0)} vote={vote2} onVote={setVote2} />
    </div>
  );
}

export function FollowButtonDemo() {
  const [states, setStates] = useState<FollowState[]>(["none", "followsYou", "following", "requested"]);
  const who = [people.noor!, people.lucas!, people.theo!, people.lena!];
  return (
    <div style={{ ...col, width: 340 }}>
      {states.map((s, i) => (
        <div key={i} style={row}>
          <Avatar person={who[i]!} size={36} />
          <span style={{ flex: 1 }}>{who[i]!.name}</span>
          <FollowButton size="sm" name={who[i]!.name} state={s} privateAccount={i === 3} onStateChange={(n) => setStates((a) => a.map((x, j) => (j === i ? n : x)))} />
        </div>
      ))}
      <div style={row}>
        <PillButton>Message</PillButton>
        <PillButton icon="userPlus" label="Suggested accounts" />
      </div>
    </div>
  );
}

/* ================================================================ identity */
export function AvatarBadgesDemo() {
  const rings: RingState[] = ["new", "closeFriends", "seen"];
  return (
    <div style={col}>
      <div style={row}>
        {rings.map((r, i) => <Avatar key={r} person={[people.mira!, people.ananya!, people.theo!][i]!} size={56} ring={r} />)}
        <Avatar person={people.kenji!} size={56} online />
        <Avatar person={me} size={56} uploading />
      </div>
      <div style={row}>
        <span style={row}>Mira Holt <VerifiedBadge /></span>
        <LiveBadge viewers={1834} />
        <span style={{ position: "relative", display: "inline-flex" }}>
          <Icon name="heart" size={26} />
          <span style={{ position: "absolute", top: -6, insetInlineEnd: -10 }}><CountBadge count={128} max={99} label="new notifications" /></span>
        </span>
      </div>
    </div>
  );
}

/* ================================================================ cards */
export function PostCardDemo() {
  const { toast } = useToast();
  const [posts, setPosts] = useState(initialPosts.slice(0, 2));
  return (
    <div style={screen}>
      <div role="feed" aria-label="Posts">
        {posts.map((p, i) => (
          <PostCard
            key={p.id}
            post={p}
            now={NOW}
            position={{ index: i, total: posts.length }}
            onLikeChange={(v) => setPosts((ps) => ps.map((x) => (x.id === p.id ? { ...x, liked: v, likes: x.likes + (v ? 1 : -1) } : x)))}
            onSaveChange={(v) => setPosts((ps) => ps.map((x) => (x.id === p.id ? { ...x, saved: v } : x)))}
            onComment={() => toast({ title: "Comments" })}
            onShare={() => toast({ title: "Share sheet" })}
            onMore={() => toast({ title: "More" })}
            onTag={(t) => toast({ title: `#${t}` })}
            onMention={(h) => toast({ title: `@${h}` })}
          />
        ))}
      </div>
    </div>
  );
}

export function MediaCarouselDemo() {
  const items = initialPosts[0]!.media!;
  const [i] = useState(0);
  return (
    <div style={{ ...col, width: 360 }}>
      <div style={{ borderRadius: 18, overflow: "hidden" }}>
        <MediaCarousel items={items} label="Sunrise photos" />
      </div>
      <div style={{ display: "flex", justifyContent: "center" }}>
        <PageDots count={9} index={i} max={5} />
      </div>
      <p style={muted}>Swipe, use the arrows, or ← →. Dots shrink past five, like iOS.</p>
    </div>
  );
}

export function ProfileHeaderDemo() {
  const [follow, setFollow] = useState<FollowState>("following");
  const [tab, setTab] = useState("posts");
  return (
    <div style={screen}>
      <ProfileHeader
        person={people.mira!}
        ring="new"
        category="Photographer"
        bio={"Chasing early light & quiet places.\nPrints open twice a year — next drop in March."}
        link={{ label: "mira-holt.example", href: "https://example.com" }}
        stats={[
          { label: "Posts", one: "post", value: 482 },
          { label: "Followers", one: "follower", value: 128_400 },
          { label: "Following", one: "following", value: 311 },
        ]}
        mutuals={{ people: [people.theo!, people.ava!, people.kenji!], total: 14 }}
        actions={
          <>
            <FollowButton block name="Mira Holt" state={follow} onStateChange={setFollow} />
            <PillButton block>Message</PillButton>
          </>
        }
      />
      <FeedTabs aria-label="Profile content" variant="underline" tabs={[{ id: "posts", label: "Posts" }, { id: "reels", label: "Reels" }]} icons={{ posts: "grid", reels: "film" }} value={tab} onValueChange={setTab} />
      <MediaGrid items={gridItems} label="Posts" tall={tab === "reels"} />
    </div>
  );
}

export function PeopleSuggestionsDemo() {
  const [list, setList] = useState(initialSuggestions);
  return (
    <div style={{ width: 390, maxWidth: "100%" }}>
      <PeopleSuggestions
        people={list}
        onDismiss={(id) => setList((s) => s.filter((x) => x.person.id !== id))}
        onFollowChange={(id, n) => setList((s) => s.map((x) => (x.person.id === id ? { ...x, state: n } : x)))}
        onSeeAll={() => undefined}
      />
    </div>
  );
}

export function NotificationsDemo() {
  const [groups, setGroups] = useState(notifGroups);
  return (
    <div style={screen}>
      <NotificationsList
        groups={groups}
        now={NOW}
        onFollowChange={(n, s) => setGroups((g) => g.map((gr) => ({ ...gr, items: gr.items.map((x) => (x.id === n.id ? { ...x, followState: s } : x)) })))}
        onRequest={(n) => setGroups((g) => g.map((gr) => ({ ...gr, items: gr.items.filter((x) => x.id !== n.id) })))}
      />
    </div>
  );
}

export function ExpandableTextDemo() {
  return (
    <div style={{ ...col, width: 360, fontSize: 15 }}>
      <ExpandableText
        lead={<strong>mira.holt </strong>}
        text={"First light over the water this morning. Five a.m. alarms are worth it about once a year and this was the day. #sunrise #slowmornings\nShot on a borrowed camera — thank you @theopark 🙏 It took three tries to get the reflection right, and my coffee went cold twice."}
        lines={2}
      />
      <p style={muted}>Hashtags and mentions become links; “more” expands in place.</p>
    </div>
  );
}

/* ================================================================ media */
export function StoryTrayDemo() {
  const [seen, setSeen] = useState<Record<string, boolean>>({});
  const [uploading, setUploading] = useState(false);
  return (
    <div style={{ width: 390, maxWidth: "100%" }}>
      <StoryTray
        self={{ person: me, uploading, onAdd: () => { setUploading(true); setTimeout(() => setUploading(false), 3000); } }}
        items={storyUsers.map((u) => ({ person: u.person, ring: (seen[u.person.id] ? "seen" : u.closeFriends ? "closeFriends" : "new") as RingState }))}
        onOpen={(i) => setSeen((s) => ({ ...s, [storyUsers[i]!.person.id]: true }))}
      />
    </div>
  );
}

export function StoryViewerDemo({ thumb }: DemoProps) {
  const [open, setOpen] = useState<number | null>(thumb ? 0 : null);
  const { toast } = useToast();
  return (
    <div style={screen}>
      <div style={{ paddingTop: 20 }}>
        <StoryTray items={storyUsers.map((u) => ({ person: u.person, ring: "new" as RingState }))} onOpen={setOpen} />
        <p style={{ ...muted, padding: 16 }}>Tap a ring. In the viewer: tap sides, hold to pause, swipe sideways for the next person, swipe down to close.</p>
      </div>
      <StoryViewer contained open={open !== null} users={storyUsers} startUser={open ?? 0} now={NOW} onOpenChange={() => setOpen(null)} onReply={(u) => toast({ title: `Reply sent to ${u.person.handle}` })} />
    </div>
  );
}

export function VerticalVideoDemo() {
  const [muted_, setMuted] = useState(true);
  const [following, setFollowing] = useState<Record<string, boolean>>({});
  return (
    <div style={{ ...screen, background: "#000" }}>
      <SnapFeed
        items={reels}
        getKey={(r) => r.id}
        label="Reels"
        render={(r, active) => (
          <VerticalVideo
            author={r.author}
            caption={r.caption}
            sound={r.sound}
            background={r.background}
            active={active}
            muted={muted_}
            onMutedChange={setMuted}
            likes={r.likes}
            liked={r.liked}
            comments={r.comments}
            shares={r.shares}
            following={!!following[r.author.id]}
            onFollow={() => setFollowing((f) => ({ ...f, [r.author.id]: true }))}
          >
            <ScenePhoto name={r.photo} seed={r.seed} />
          </VerticalVideo>
        )}
      />
    </div>
  );
}

/* ================================================================ forms */
export function SearchFieldDemo() {
  const [q, setQ] = useState("");
  return (
    <div style={{ ...col, width: 340 }}>
      <SearchField value={q} onValueChange={setQ} placeholder="Search" label="Search people" />
      <p style={muted}>{q ? `Searching for “${q}”` : "Cancel appears while focused, like iOS."}</p>
    </div>
  );
}

/* ================================================================ messaging */
export function ChatListDemo() {
  const [list, setList] = useState(initialChats);
  const { toast } = useToast();
  return (
    <div style={screen}>
      <ChatList
        chats={list}
        now={NOW}
        onOpen={(c) => toast({ title: `Open ${c.person.name}` })}
        onAction={(c, a) => {
          if (a === "delete" || a === "archive") setList((l) => l.filter((x) => x.id !== c.id));
          else if (a === "pin") setList((l) => l.map((x) => (x.id === c.id ? { ...x, pinned: !x.pinned } : x)));
          else if (a === "mute") setList((l) => l.map((x) => (x.id === c.id ? { ...x, muted: !x.muted } : x)));
          else if (a === "read") setList((l) => l.map((x) => (x.id === c.id ? { ...x, unread: x.unread ? 0 : 1 } : x)));
        }}
      />
    </div>
  );
}

export function MessageThreadDemo() {
  const [msgs, setMsgs] = useState<ChatMessage[]>(initialThread);
  const [draft, setDraft] = useState("");
  const [typing, setTyping] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const ppl = { ...people, me };
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs.length, typing]);
  const send = (text: string) => {
    const id = `m${Date.now()}`;
    setMsgs((ms) => [...ms, { id, from: "me", time: NOW + ms.length * 1000, text, status: "sending" }]);
    setDraft("");
    setTimeout(() => setMsgs((ms) => ms.map((x) => (x.id === id ? { ...x, status: "read" } : x))), 900);
    setTimeout(() => setTyping(true), 1200);
    setTimeout(() => {
      setTyping(false);
      setMsgs((ms) => [...ms, { id: `r${Date.now()}`, from: "theo", time: NOW + ms.length * 1000, text: "Perfect 👍" }]);
    }, 3000);
  };
  return (
    <div style={{ ...screen, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <ChatHeader person={people.theo!} online subtitle={typing ? "typing…" : "Active now"} onBack={() => undefined} onCall={() => undefined} onVideo={() => undefined} />
      <div ref={scroller} style={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
        <MessageThread
          messages={msgs}
          meId="me"
          people={ppl}
          now={NOW}
          typing={typing ? [people.theo!] : []}
          onReact={(m, g) => setMsgs((ms) => ms.map((x) => (x.id !== m.id ? x : { ...x, reactions: g ? [{ glyph: g, by: ["me"] }] : [] })))}
          onDelete={(m) => setMsgs((ms) => ms.map((x) => (x.id === m.id ? { ...x, deleted: true } : x)))}
        />
      </div>
      <MessageComposer value={draft} onValueChange={setDraft} onSend={send} onSendVoice={() => undefined} />
    </div>
  );
}

export function MessageBitsDemo() {
  const wave = Array.from({ length: 40 }, (_, i) => 0.2 + Math.abs(Math.sin(i * 0.7) * Math.cos(i * 0.23)) * 0.8);
  return (
    <div style={{ ...col, width: 320 }}>
      <VoiceBubble duration={14} waveform={wave} mine />
      <VoiceBubble duration={63} waveform={wave.slice().reverse()} />
      <div style={row}>
        <TypingIndicator people={[people.ananya!]} />
      </div>
      <div style={{ ...row, ...muted }}>
        <DeliveryTicks status="sending" /> Sending
        <DeliveryTicks status="delivered" /> Delivered
        <DeliveryTicks status="read" /> Read
      </div>
    </div>
  );
}

export function MessageComposerDemo({ thumb }: DemoProps) {
  const [draft, setDraft] = useState("");
  const [attach, setAttach] = useState(!!thumb);
  const [sent, setSent] = useState<string[]>([]);
  return (
    <div style={{ ...screen, display: "flex", flexDirection: "column" }}>
      <div style={{ flex: 1, padding: 16, display: "grid", alignContent: "end", gap: 6 }}>
        {sent.map((t, i) => <p key={i} style={{ margin: 0, justifySelf: "end", padding: "8px 12px", borderRadius: 18, background: "var(--lk-blue-fill, #0a84ff)", color: "#fff" }}>{t}</p>)}
        {!sent.length && <p style={muted}>Type and press Enter, hold the mic to record (slide left to cancel, up to lock), or tap + for attachments.</p>}
      </div>
      <MessageComposer value={draft} onValueChange={setDraft} onSend={(t) => { setSent((s) => [...s, t]); setDraft(""); }} onSendVoice={(d) => setSent((s) => [...s, `🎤 Voice note, ${d}s`])} onAttach={() => setAttach(true)} onCamera={() => undefined} />
      <AttachmentSheet contained open={attach} onOpenChange={setAttach} onPick={(id) => { setAttach(false); setSent((s) => [...s, `📎 ${id}`]); }} />
    </div>
  );
}

export function ActionSheetDemo({ thumb }: DemoProps) {
  const [open, setOpen] = useState(!!thumb);
  const { toast } = useToast();
  return (
    <div style={{ ...screen, display: "grid", placeItems: "center" }}>
      <PillButton onClick={() => setOpen(true)}>Show actions</PillButton>
      <ActionSheet
        contained
        open={open}
        onOpenChange={setOpen}
        title="Unfollow mira.holt?"
        message="Their posts will no longer show up in your feed."
        actions={[
          { label: "Copy link", icon: "link", onSelect: () => toast({ title: "Link copied" }) },
          { label: "Not interested", icon: "eyeOff", onSelect: () => toast({ title: "Hidden" }) },
          { label: "Unfollow", destructive: true, onSelect: () => toast({ title: "Unfollowed" }) },
        ]}
      />
    </div>
  );
}

export function CommentsSheetDemo({ thumb }: DemoProps) {
  const [open, setOpen] = useState(!!thumb);
  const [cmts, setCmts] = useState<CommentData[]>(initialComments);
  return (
    <div style={{ ...screen, display: "grid", placeItems: "center" }}>
      <PillButton icon="comment" onClick={() => setOpen(true)}>214 comments</PillButton>
      <CommentsSheet
        contained
        open={open}
        onOpenChange={setOpen}
        comments={cmts}
        me={me}
        creator={people.mira}
        total={214}
        now={NOW}
        onPost={(text, to) => {
          const c: CommentData = { id: `c${Date.now()}`, author: me, text, time: NOW, likes: 0, liked: false };
          setCmts((cs) => (to ? cs.map((x) => (x.id === to.id ? { ...x, replies: [...(x.replies ?? []), c] } : x)) : [...cs, c]));
        }}
      />
    </div>
  );
}
