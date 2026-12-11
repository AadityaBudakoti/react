// Server-render every component with no DOM available, as Next.js would.
import { createElement as h } from "react";
import { renderToString } from "react-dom/server";
import * as L from "@aadi-ui/react";
import * as E from "@aadi-ui/editor";
import * as T from "@aadi-ui/react-three";
import * as S from "@aadi-ui/social";
import * as C from "@aadi-ui/commerce";
import * as D from "@aadi-ui/dating";

const noop = () => {};
const cases = {
  Button: h(L.Button, null, "Go"),
  ToggleButton: h(L.ToggleButton, { "aria-label": "Like" }, "♥"),
  Tabs: h(L.Tabs, { defaultValue: "a" }, h(L.TabList, { "aria-label": "t" }, h(L.Tab, { value: "a" }, "A")), h(L.TabPanel, { value: "a" }, "x")),
  TiltCard: h(L.TiltCard, null, "card"),
  Switch: h(L.Switch, null, "Wi-Fi"),
  Checkbox: h(L.Checkbox, null, "ok"),
  Slider: h(L.Slider, { "aria-label": "v" }),
  Dialog: h(L.Dialog, { open: false, onOpenChange: noop, title: "t" }),
  Toast: h(L.ToastProvider, null, "app"),
  CommandPalette: h(L.CommandPalette, { items: [], open: false, onOpenChange: noop }),
  StatCard: h(L.StatCard, { label: "x", value: 5, trend: [1, 2, 3] }),
  Sparkline: h(L.Sparkline, { data: [1, null, 3] }),
  BarChart: h(L.BarChart, { title: "t", data: [{ label: "a", value: 1 }] }),
  Menus: h(L.MenuBar, { menus: E.editorMenus(noop) }),
  Dropdown: h(L.DropdownMenu, { items: [{ label: "x" }] }, h("button", null, "m")),
  Toolbar: h(L.TooltipProvider, null, h(E.EditorToolbar, { onCommand: noop })),
  Segmented: h(L.SegmentedControl, { value: "a", onValueChange: noop, options: [{ value: "a", label: "A" }], "aria-label": "s" }),
  NumberField: h(L.NumberField, { value: 12, onValueChange: noop, unit: "pt" }),
  Kbd: h(L.Kbd, { combo: "Mod+B" }),
  TitleBar: h(L.TooltipProvider, null, h(E.TitleBar, { title: h(E.DocumentTitle, { value: "Doc", onRename: noop }), status: h(E.SaveStatus, { state: "saved" }), trailing: h(E.AvatarStack, { people: [{ id: "1", name: "A B" }] }) })),
  Inspector: h(E.Inspector, { tab: "a", onTabChange: noop, tabs: [{ value: "a", label: "A" }] }, h(E.InspectorSection, { title: "S" }, "x")),
  StatusBar: h(E.StatusBar, { stats: { words: 3, characters: 9 }, zoom: 100, onZoomChange: noop }),
  FontPicker: h(E.FontPicker, { value: "Arial", onValueChange: noop }),
  ColorWell: h(E.ColorWell, { label: "c", value: "#ff0000", onValueChange: noop }),
  Paragraph: h(L.TooltipProvider, null, h(E.ParagraphStylePicker, { value: "body", onValueChange: noop })),
  Lists: h(E.ListStylePicker, { value: "bullet", onValueChange: noop }),
  Spacing: h(E.SpacingControl, { value: { line: 1, mode: "lines", before: 0, after: 0 }, onValueChange: noop }),
  TextStyle: h(L.TooltipProvider, null, h(E.TextStyleButtons, { value: { bold: "mixed" }, onToggle: noop })),
  Slash: h(E.SlashMenu, { open: false, rect: null, query: "", items: [], onSelect: noop, onClose: noop }),
  Floating: h(E.FloatingToolbar, { open: false, rect: null }, "x"),
  Shortcuts: h(E.ShortcutSheet, { open: false, onOpenChange: noop, groups: E.defaultShortcutGroups }),
  // ---- batch 3b
  FindReplaceBar: h(L.TooltipProvider, null, h(E.FindReplaceBar, { open: true, onClose: noop, query: "a", onQueryChange: noop, options: {}, onOptionsChange: noop, count: 3, current: 0, onNext: noop, onPrevious: noop, showReplace: true, onShowReplaceChange: noop, onReplacementChange: noop })),
  SpellingPopover: h(E.SpellingPopover, { open: false, onOpenChange: noop, rect: null, word: "teh", suggestions: ["the"], onReplace: noop }),
  Comments: h(E.CommentsSidebar, { threads: [{ id: "t", anchor: 10, quote: "q", comments: [{ id: "c", author: { id: "1", name: "A B" }, body: "hi", createdAt: 0 }] }], currentUser: { id: "1", name: "A B" }, activeId: "t", onActiveChange: noop, onSubmit: noop, now: 100000 }),
  ReviewBar: h(L.TooltipProvider, null, h(E.ReviewBar, { tracking: true, onTrackingChange: noop, count: 2, current: 0, onPrevious: noop, onNext: noop, onAccept: noop, onReject: noop, onAcceptAll: noop, onRejectAll: noop, markup: "all", onMarkupChange: noop })),
  ChangeCard: h(L.TooltipProvider, null, h(E.ChangeCard, { change: { id: "c", kind: "replace", text: "a", oldText: "b", author: { id: "1", name: "A" }, createdAt: 0 }, onAccept: noop, onReject: noop, now: 1000 })),
  VersionHistory: h(E.VersionHistory, { versions: [{ id: "c", current: true, createdAt: 0, authors: [] }, { id: "v", createdAt: 0, name: "N", authors: [{ id: "1", name: "A" }] }], selectedId: "c", onSelect: noop, onRestore: noop, onRename: noop, now: 1000 }),
  A11yChecker: h(E.A11yChecker, { issues: [{ id: "i", severity: "error", title: "x", fixLabel: "Fix" }], onGoTo: noop, onFix: noop }),
  TablePicker: h(E.TableGridPicker, { onPick: noop }),
  TableToolbar: h(L.TooltipProvider, null, h(E.TableToolbar, { onCommand: noop, border: "all", onBorderChange: noop, shading: null, onShadingChange: noop })),
  ColumnResizer: h(E.ColumnResizer, { widths: [100, 100], onChange: noop, height: 40 }),
  ImageFrame: h(E.ImageFrame, { width: 100, height: 50, onResize: noop, selected: true }, h("img", { alt: "" })),
  WrapPicker: h(E.WrapPicker, { value: "inline", onValueChange: noop }),
  AltText: h(E.AltTextDialog, { open: false, onOpenChange: noop, value: "", onSave: noop }),
  Crop: h(E.CropOverlay, { crop: { x: 0, y: 0, width: 1, height: 1 }, onChange: noop, onDone: noop, onCancel: noop, imageWidth: 100, imageHeight: 100 }),
  LinkPopover: h(E.LinkPopover, { open: false, onOpenChange: noop, rect: null, onSave: noop }),
  SymbolPicker: h(E.SymbolPicker, { onPick: noop, recent: ["€"] }),
  Equation: h(L.TooltipProvider, null, h(E.EquationEditor, { value: "x^2", onValueChange: noop, onInsert: noop, onCancel: noop, onDisplayChange: noop })),
  Gallery: h(E.Gallery, { label: "Shapes", groups: E.defaultShapes, onPick: noop }),
  FieldMenu: h(E.InsertFieldMenu, { onInsert: noop, now: new Date(0) }, h("button", null, "f")),
  Toc: h(E.TocBlock, { entries: [{ id: "a", level: 1, text: "A", page: 1 }], onJump: noop, onUpdate: noop, stale: true }),
  Footnote: h(E.FootnoteMarker, { label: "1", text: "note" }),
  Ruler: h(L.TooltipProvider, null, h(E.Ruler, { pageWidth: 794, marginLeft: 72, marginRight: 72, indents: { firstLine: 0, left: 0, right: 0 }, onIndentsChange: noop, tabs: [{ pos: 96, type: "left" }], onTabsChange: noop, unit: "in" })),
  PageSetup: h(E.PageSetupDialog, { open: false, onOpenChange: noop, value: { width: 794, height: 1123, orientation: "portrait", margins: { top: 72, right: 72, bottom: 72, left: 72 } }, onApply: noop, unit: "cm" }),
  Columns: h(E.ColumnsPicker, { value: { count: 2, gap: 20, line: true }, onValueChange: noop, unit: "cm", textWidth: 600 }),
  Break: h(E.BreakMarker, { kind: "sectionNext" }),
  HeaderFooterBar: h(E.HeaderFooterBar, { region: "header", differentFirst: false, onDifferentFirstChange: noop, differentOddEven: false, onDifferentOddEvenChange: noop, onClose: noop }),
  Thumbnails: h(E.PageThumbnails, { count: 40, current: 0, onSelect: noop }),
  Outline: h(E.OutlinePane, { items: [{ id: "a", level: 1, text: "A" }, { id: "b", level: 3, text: "B" }], currentId: "b", onJump: noop }),
  Print: h(E.PrintDialog, { open: false, onOpenChange: noop, pageCount: 3, currentPage: 1, printers: [], onPrint: noop }),
  // ---- batch 3c
  Cursors: h(E.CollabCursors, { cursors: [{ person: { id: "1", name: "A", color: "#ff9f0a" }, caret: { x: 1, y: 2, width: 2, height: 16 }, selection: [{ x: 0, y: 0, width: 5, height: 5 }], lastActive: 0 }], now: 10000 }),
  EdgeMarkers: h(E.CursorEdgeMarkers, { side: "top", cursors: [{ person: { id: "1", name: "A B" }, caret: { x: 0, y: 0, width: 2, height: 10 } }], viewport: { top: 100, height: 100 }, onJump: noop }),
  Presence: h(E.PresencePopover, { people: [{ id: "1", name: "A", status: "editing", isYou: true }, { id: "2", name: "B C", status: "idle" }], onGoTo: noop, following: null, onFollowChange: noop }),
  Mode: h(E.ModeSwitcher, { value: "editing", onValueChange: noop }),
  Share: h(E.ShareDialog, { open: false, onOpenChange: noop, documentName: "D", members: [], currentUserId: "1", onInvite: noop, onRoleChange: noop, onRemove: noop, linkAccess: "restricted", onLinkAccessChange: noop, linkRole: "viewer", onLinkRoleChange: noop, link: "https://x.y" }),
  PermBanner: h(E.PermissionBanner, { role: "viewer", onRequestEdit: noop }),
  AccessReq: h(E.AccessRequestCard, { person: { id: "1", name: "A", email: "a@b.co" }, role: "editor", onApprove: noop, onDecline: noop }),
  Connection: h(E.ConnectionBanner, { state: { status: "offline", pendingChanges: 2 } }),
  Activity: h(E.ActivityPanel, { items: [{ id: "1", kind: "mention", actor: { id: "1", name: "A" }, summary: "x", createdAt: 0, unread: true }], onOpen: noop, onMarkAllRead: noop, now: 1000 }),
  Templates: h(E.TemplateGallery, { templates: [{ id: "t", name: "T", category: "C", thumbnail: "x" }], onUse: noop, onBlank: noop }),
  Browser: h(E.DocumentBrowser, { docs: [{ id: "d", name: "Doc", modified: 0 }], view: "recents", onViewChange: noop, onOpen: noop, onRename: noop, onStar: noop, onTrash: noop, onRestore: noop, onDeleteForever: noop, now: 1000 }),
  Dropzone: h(E.ImportDropzone, { accept: [".docx"], onFiles: noop }, "drop"),
  Imports: h(E.ImportProgress, { jobs: [{ id: "1", name: "a.docx", size: 10, stage: "uploading", progress: 0.4 }, { id: "2", name: "b.docx", size: 10, stage: "password" }] , onPassword: noop }),
  Export: h(E.ExportDialog, { open: false, onOpenChange: noop, documentName: "D", onExport: noop }),
  Info: h(E.DocumentInfo, { title: "D", stats: { words: 1, characters: 1, charactersNoSpaces: 1, paragraphs: 1, pages: 1 }, tags: ["a"], onTagsChange: noop }),
  WordCount: h(E.WordCountDialog, { open: false, onOpenChange: noop, stats: { words: 1, characters: 1, charactersNoSpaces: 1, paragraphs: 1, pages: 1 } }),
  Recovery: h(E.RecoveryBanner, { savedAt: 0, onRestore: noop, onDiscard: noop }),
  Unsaved: h(E.UnsavedChangesDialog, { open: false, onOpenChange: noop, documentName: "D", onSave: noop, onDontSave: noop }),
  KbBar: h(E.KeyboardToolbar, { mode: "always" }, h(E.KeyboardToolbarButton, { label: "B", icon: "B" })),
  Sheet: h(E.BottomSheet, { open: false, onOpenChange: noop, title: "S" }, "x"),
  Handles: h(E.SelectionHandles, { start: { x: 0, y: 0, width: 5, height: 10 }, end: { x: 9, y: 0, width: 5, height: 10 }, onDrag: noop }),
  EditMenu: h(E.EditMenu, { open: true, rect: { x: 0, y: 100, width: 10, height: 10 }, items: [{ id: "c", label: "Copy", onSelect: noop }] }),
  RespToolbar: h(E.ResponsiveToolbar, { "aria-label": "t", items: [{ id: "b", label: "Bold", icon: "B", onSelect: noop }] }),
  Compare: h(E.VersionCompare, { before: ["a b", "c"], after: ["a x b", "c", "d"] }),
  Code: h(E.CodeBlock, { code: "x\ny", language: "javascript", onLanguageChange: noop }),
  Bookmarks: h(E.BookmarksDialog, { open: false, onOpenChange: noop, bookmarks: [], onAdd: noop, onGoTo: noop, onDelete: noop }),
  CrossRef: h(E.CrossReferenceDialog, { open: false, onOpenChange: noop, targets: [], onInsert: noop }),
  Autocorrect: h(E.AutocorrectSettings, { value: { smartQuotes: true, smartDashes: true, capitalizeSentences: true, correctSpelling: true, symbols: true, autoLists: true, replacements: [{ from: "teh", to: "the" }] }, onValueChange: noop }),
  AcUndo: h(E.AutocorrectUndo, { open: false, onOpenChange: noop, rect: null, from: "teh", to: "the", onUndo: noop }),
  GradientHero: h(T.GradientHero, null, "hero"),
  BarChart3D: h(T.BarChart3D, { title: "t", data: [{ label: "a", value: 1 }] }),
  ParticleText: h(T.ParticleText, { text: "Hi" }),
  ModelViewer: h(T.ModelViewer, { src: "/m.glb", alt: "m" }),
  // ---- social (4ab)
  SAvatar: h(S.Avatar, { person: { id: "a", name: "Ana B", color: "#0a84ff" }, ring: "new", online: true }),
  SBadges: h("div", null, h(S.VerifiedBadge), h(S.LiveBadge, { viewers: 1200 }), h(S.CountBadge, { count: 3 })),
  SIcon: h(S.Icon, { name: "heart", filled: true }),
  SPressable: h(S.Pressable, { "aria-label": "x" }, "x"),
  SBurst: h(S.Burst, { trigger: 0 }),
  STabBar: h(S.TabBar, { items: [{ id: "h", label: "Home", icon: "home", badge: 2 }], value: "h", onValueChange: noop, create: { label: "New", onPress: noop } }),
  SLargeTitle: h(S.LargeTitleBar, { title: "Home", scrollRef: { current: null }, hideOnScroll: true }),
  SFeedTabs: h(S.FeedTabs, { "aria-label": "f", tabs: [{ id: "a", label: "A" }], value: "a", onValueChange: noop, variant: "underline" }),
  SActionSheet: h(S.ActionSheet, { open: true, onOpenChange: noop, title: "t", actions: [{ label: "x", onSelect: noop }] }),
  SSearch: h(S.SearchField, { value: "q", onChange: noop }),
  SPost: h(S.PostCard, { now: 0, post: { id: "p", author: { id: "a", name: "A" }, time: 0, text: "hi #tag @me", media: [{ id: "m", alt: "m", background: "red" }, { id: "n", alt: "n" }], likes: 5, liked: false, saved: false, comments: 2, likedBy: [{ id: "b", name: "B" }] }, onComment: noop, onMore: noop, onShare: noop }),
  SVote: h(S.VoteControl, { score: 10, vote: "up", onVote: noop }),
  SReaction: h(S.ReactionButton, { value: "love", onChange: noop }),
  SProfile: h(S.ProfileHeader, { person: { id: "a", name: "A", handle: "a" }, stats: [{ label: "Posts", value: 3 }], bio: "b", mutuals: { people: [{ id: "b", name: "B" }], total: 4 } }),
  SFollow: h(S.FollowButton, { state: "none", onChange: noop, name: "A" }),
  SSugg: h(S.PeopleSuggestions, { people: [{ person: { id: "a", name: "A" }, reason: "r", state: "none" }], onFollowChange: noop, onDismiss: noop }),
  SNotifs: h(S.NotificationsList, { now: 0, groups: [{ title: "Today", items: [{ id: "n", kind: "follow", actors: [{ id: "a", name: "A" }], time: 0, followState: "none" }] }], onFollowChange: noop }),
  SGrid: h(S.MediaGrid, { items: [{ id: "g", alt: "g", background: "red", views: 9 }] }),
  STray: h(S.StoryTray, { items: [{ person: { id: "a", name: "A" }, ring: "new" }], onOpen: noop, self: { person: { id: "me", name: "Me" }, onAdd: noop } }),
  SStory: h(S.StoryViewer, { open: true, users: [{ person: { id: "a", name: "A" }, time: 0, segments: [{ id: "s", alt: "s" }] }], onClose: noop }),
  SVideo: h(S.VerticalVideo, { author: { id: "a", name: "A" }, active: true, muted: true, onMutedChange: noop, likes: 1, liked: false, comments: 0, sound: "s", caption: "c" }),
  SLive: h(S.VerticalVideo, { author: { id: "a", name: "A" }, active: true, muted: true, onMutedChange: noop, likes: 1, liked: false, comments: 0, live: { viewers: 3, comments: [{ id: "c", person: { id: "b", name: "B" }, text: "hi" }] } }),
  SSnap: h(S.SnapFeed, { items: [1, 2], getKey: String, render: (n) => h("div", null, n) }),
  SChatList: h(S.ChatList, { now: 0, chats: [{ id: "c", person: { id: "a", name: "A" }, last: "x", time: 0, unread: 2, fromMe: true, status: "read" }], onOpen: noop, onAction: noop }),
  SThread: h(S.MessageThread, { now: 0, meId: "me", people: { a: { id: "a", name: "A" } }, typing: [{ id: "a", name: "A" }], messages: [{ id: "1", from: "a", time: 0, text: "hi", reactions: [{ glyph: "x", by: ["me"] }] }, { id: "2", from: "me", time: 1, replyTo: "1", text: "yo", status: "read" }, { id: "3", from: "me", time: 2, voice: { duration: 3, waveform: [0.2, 0.5] }, status: "failed" }] }),
  SComposer: h(S.MessageComposer, { value: "", onChange: noop, onSend: noop, onAttach: noop, replyTo: { name: "A", text: "t" } }),
  SChatHead: h(S.ChatHeader, { person: { id: "a", name: "A" }, subtitle: "typing…", onBack: noop, onCall: noop }),
  SAttach: h(S.AttachmentSheet, { open: false, onOpenChange: noop, onPick: noop }),
  // ---- 4c: calls
  CCtrl: h(S.CallControlButton, { icon: "mic", activeIcon: "micOff", label: "Mute", active: true, onPress: noop }),
  CCtrlNA: h(S.CallControlButton, { icon: "video", label: "Camera", unavailable: "Camera access is off" }),
  CAction: h(S.CallActionButton, { kind: "end", onPress: noop }),
  CTray: h(S.CallControlsTray, { hidden: true }, h(S.CallActionButton, { kind: "accept", onPress: noop })),
  CStatus: h(S.CallStatus, { state: "active", startedAt: 0 }),
  CStatusEnd: h(S.CallStatus, { state: "ended", endReason: "busy" }),
  CRoute: h(S.AudioRouteButton, { value: "bluetooth", onChange: noop, available: ["phone", "speaker", "bluetooth"] }),
  CQuality: h(S.ConnectionQuality, { level: "poor", showLabel: true }),
  CNotice: h(S.CallNotice, { action: { label: "Fix", onPress: noop } }, "Poor connection"),
  CRing: h(S.SpeakingRing, { level: 0.5, size: 40 }, h("span", null, "a")),
  CKeypad: h(S.CallKeypad, { value: "12", onDigit: noop, onHide: noop }),
  CIncoming: h(S.IncomingCallScreen, { caller: { id: "a", name: "A B" }, kind: "video", onAccept: noop, onDecline: noop, answerStyle: "slide", quickReplies: ["x"], reminders: ["y"] }),
  CVoice: h(S.VoiceCallScreen, { peer: { id: "a", name: "A" }, state: "active", startedAt: 0, muted: false, onMutedChange: noop, route: "phone", onRouteChange: noop, onEnd: noop, onDigit: noop, onVideo: noop, onMinimize: noop, quality: "good" }),
  CVideo: h(S.VideoCallScreen, { peer: { id: "a", name: "A" }, self: { id: "m", name: "M" }, state: "reconnecting", startedAt: 0, cameraOn: false, onCameraChange: noop, muted: true, onMutedChange: noop, remoteCameraOff: true, route: "speaker", onRouteChange: noop, onEnd: noop, quality: "poor", onAudioOnly: noop, screenSharing: true, onScreenShareChange: noop }),
  CGroup: h(S.GroupCallGrid, { activeSpeakerId: "p8", participants: Array.from({ length: 9 }, (_, i) => ({ person: { id: `p${i}`, name: `P ${i}` }, self: i === 0, muted: i === 2 })) }),
  CPill: h(S.OngoingCallPill, { name: "A", startedAt: 0, muted: true, onReturn: noop }),
  CHistory: h(S.CallHistoryList, { now: 86400000 * 3, items: [{ id: "1", person: { id: "a", name: "A" }, direction: "missed", kind: "video", at: 0, count: 2 }], onCall: noop, onInfo: noop }),
  // ---- 4c: 3D showpieces (render their DOM layer on the server)
  TGlassBar: h(T.GlassTabBar3D, { items: [{ id: "a", label: "A", icon: "a", badge: 3 }, { id: "b", label: "B", icon: "b" }], value: "a", onValueChange: noop }),
  TBurst: h(T.ReactionBurst3D, { trigger: 0 }),
  TCard: h(T.ProfileCard3D, { person: { name: "A B", handle: "@ab", verified: true }, stats: [{ label: "Posts", value: 1200 }], bio: "Hi", details: [{ label: "Joined", value: "2020" }] }),
  // ---- 5a–5c: commerce (inside a ShopProvider, per market)
  ...Object.fromEntries(["INR", "USD", "EUR"].flatMap((cur) => {
    const m = (n) => C.money(n, cur);
    const P = { id: "p", title: "Shoe", brand: "B", image: "x.png", price: m(10), was: m(20), rating: 4.5, ratingCount: 10, stock: 2, etaMinutes: 9 };
    const W = (el) => h(L.ToastProvider, null, h(C.ShopProvider, { currency: cur }, el));
    const all = {
      Price: h(C.Price, { price: m(10), was: m(15) }),
      Card: h(C.ProductCard, { product: P, quantity: 1, onQuantityChange: noop }),
      CardRow: h(C.ProductCard, { product: { ...P, stock: 0 }, variant: "row", onNotify: noop }),
      Pickers: h("div", null, h(C.SwatchPicker, { label: "Colour", options: [{ id: "a", label: "Red", color: "#f00" }], value: "a", onChange: noop }), h(C.SizePicker, { label: "Size", options: [{ id: "s", label: "S" }], value: null, onChange: noop })),
      Buy: h("div", null, h(C.BuyBar, { price: m(10), onAdd: noop, onBuy: noop }), h(C.MiniCartBar, { count: 2, total: m(20), onOpen: noop }), h(C.CartButton, { count: 3 })),
      Discover: h("div", null, h(C.DeliveryHeader, { etaMinutes: 10, address: "Home" }), h(C.ShopSearch, { value: "", onChange: noop, suggestions: [] }), h(C.FilterBar, { filters: [], onOpen: noop }), h(C.CouponChip, { code: "X", text: "10% off" })),
      FilterSheet: h(C.FilterSheet, { open: false, onOpenChange: noop, sections: [], resultCount: 3, onApply: noop, onClear: noop }),
      Cart: h("div", null, h(C.CartLineItem, { line: { id: "l", product: P, qty: 2 }, onQtyChange: noop, onRemove: noop }), h(C.FreeDeliveryProgress, { subtotal: m(10), threshold: m(50) }), h(C.OrderSummary, { lines: [{ label: "Items", amount: m(10) }], total: m(10) }), h(C.CheckoutSteps, { steps: ["Bag", "Address", "Pay"], current: 1 })),
      Address: h("div", null, h(C.AddressForm, { onSubmit: noop }), h(C.DeliverySlotPicker, { days: [{ id: "d", label: "Today" }], slots: { d: [{ id: "s", label: "7–9" }] }, value: { day: "d", slot: null }, onChange: noop })),
      Pay: h("div", null, h(C.PaymentMethodPicker, { methods: C.defaultPaymentMethods(cur === "INR" ? "IN" : cur === "USD" ? "US" : "EU", m(1)), value: "card", onChange: noop }), h(C.CardForm, { value: { number: "", expiry: "", cvc: "", name: "" }, onChange: noop })),
      Orders: h("div", null, h(C.OrderTracker, { steps: [{ id: "a", label: "Placed" }, { id: "b", label: "Packed" }], current: 1, etaMinutes: 5 }), h(C.OrderCard, { id: "1", status: "out", when: "now", items: [P], total: m(10) }), h(C.OrderConfirmation, { orderId: "1", eta: "Soon" })),
      Loyalty: h("div", null, h(C.CoinBalance, { count: 1240, worth: m(12) }), h(C.WalletCard, { balance: m(5), history: [{ id: "1", label: "x", date: "d", amount: m(-2) }] }), h(C.BuyAgainShelf, { products: [P], quantities: {}, onQuantityChange: noop }), h(C.WishlistCollections, { lists: [{ id: "w", name: "W", items: [P] }], onOpen: noop, onCreate: noop })),
      Extras: h("div", null, h(C.CompareTable, { products: [P], attributes: [{ id: "a", label: "A", values: { p: "1" } }] }), h(C.StorePicker, { stores: [{ id: "s", name: "S", address: "a", distanceKm: 1, open: true, hours: "h" }], value: null, onChange: noop }), h(C.Scanner, { open: true, onClose: noop, onCode: noop }), h(C.RatingSummary, { average: 4.2, counts: [5, 4, 3, 2, 1] }), h(C.ReviewCard, { review: { id: "r", author: "A", rating: 4, body: "ok", date: "d" } }), h(C.QuoteCard, { title: "Q", amount: m(100) })),
      T3D: h("div", null, h(T.ProductSpin3D, { faces: { front: "a", back: "b", left: "c", right: "d" }, label: "Box" }), h(T.GlassCard3D, null, "card"), h(T.CartDrop3D, { count: 2 })),
    };
    return Object.entries(all).map(([k, el]) => [`5:${cur}:${k}`, W(el)]);
  })),
  // ---- 6a: dating
  ...(() => {
    const P = { id: "p", members: [{ name: "A", age: 27, pronouns: "she/her" }], photos: [{ id: "1", src: "a.png", alt: "A" }, { id: "2", src: "b.png", alt: "B" }], prompts: [{ id: "q", question: "Q?", answer: "A." }], voice: { duration: 10 }, verified: true, distanceKm: 3, facts: [{ kind: "height", value: "170" }, { kind: "drinks", value: "Sometimes" }], interests: ["x"], match: 88, active: "now", isNew: true };
    const Pair = { ...P, id: "pp", members: [{ name: "R", age: 29, photo: "r.png" }, { name: "S", age: 31, photo: "s.png" }] };
    return {
      "6:Deck": h(D.SwipeDeck, { items: [P, Pair], getLabel: D.profileSpoken, onDecision: noop, renderCard: (p) => h(D.DeckCard, { profile: p, units: "mi", onOpen: noop }) }),
      "6:DeckEmpty": h(D.SwipeDeck, { items: [], getLabel: D.profileSpoken, onDecision: noop, renderCard: () => null, empty: "none" }),
      "6:Actions": h(D.ActionRow, { actions: [{ kind: "undo", onPress: noop, disabled: true }, { kind: "pass", onPress: noop }, { kind: "super", onPress: noop, remaining: 2 }, { kind: "like", onPress: noop }, { kind: "boost", onPress: noop, locked: true }] }),
      "6:Profile": h(D.DatingProfileCard, { profile: P, onSendLike: noop, onPass: noop, onHide: noop, onReport: noop, rosesLeft: 1, myInterests: ["x"], contained: true }),
      "6:Couple": h(D.DatingProfileCard, { profile: Pair, units: "mi" }),
      "6:Composer": h(D.LikeComposer, { open: true, onOpenChange: noop, profile: P, target: { kind: "prompt", prompt: P.prompts[0] }, onSend: noop, rosesLeft: 0 }),
      "6:Bits": h("div", null, h(D.MatchPercent, { value: 42 }), h(D.ActiveBadge, { active: "today" }), h(D.LifestyleFacts, { facts: P.facts, units: "mi", layout: "row" }), h(D.InterestChips, { label: "I", options: [{ id: "a", label: "A" }], value: ["a"], onChange: noop, max: 1 }), h(D.PromptCard, { prompt: P.prompts[0] }), h(D.VoiceIntro, { voice: { duration: 5, src: "x.wav" }, name: "A" })),
      "6:Filters": h(D.DiscoveryFilters, { open: true, onOpenChange: noop, value: D.DEFAULT_FILTERS, onChange: noop, intentOptions: [{ id: "l", label: "Long" }], locked: ["heightCm"], resultCount: 3, units: "mi" }),
      "6:Mode": h(D.ModeSwitch, { value: "date", onChange: noop }),
    };
  })(),
  // ---- 6b–6c: dating
  ...(() => {
    const P = { id: "p", members: [{ name: "A", age: 27, photo: "a.png" }], photos: [{ id: "1", src: "a.png", alt: "A" }], prompts: [{ id: "q", question: "Q?", answer: "A." }], verified: true, distanceKm: 3 };
    const now = 1_700_000_000_000;
    return {
      "6:Likes": h(D.LikesYouGrid, { likes: [{ id: "l", profile: P, at: now, rose: true, comment: "hi" }], onOpen: noop }),
      "6:LikesLocked": h(D.LikesYouGrid, { likes: [{ id: "l", profile: P, at: now }], locked: true, onUpgrade: noop }),
      "6:Match": h(D.MatchCelebration, { open: true, onClose: noop, me: { name: "M", photo: "m.png" }, them: P, suggestions: ["Hi"], onSend: noop }),
      "6:Matches": h(D.MatchesList, { matches: [{ id: "m", profile: P, matchedAt: now - 1e6, expiresAt: now + 1e6, yourTurn: true }, { id: "n", profile: P, matchedAt: now, lastMessage: { text: "hey", at: now, fromMe: true }, unread: 1 }], onOpen: noop, onUnmatch: noop, onSortChange: noop }),
      "6:Ice": h(D.IcebreakerSheet, { open: true, onOpenChange: noop, profile: P, suggestions: ["x"], remaining: 0, onSend: noop }),
      "6:Batch": h(D.DailyBatch, { profiles: [P], nextAt: now + 3600e3, seen: ["p"], onOpen: noop }),
      "6:Cross": h(D.CrossingsTimeline, { crossings: [{ id: "c", profile: P, place: "Cafe", at: now, times: 2, x: 0.5, y: 0.5, mutual: true }], onCharm: noop, onPass: noop, onSave: noop }),
      "6:Map": h(D.CrossingsMap, { crossings: [{ id: "c", profile: P, place: "Cafe", at: now, times: 1, x: 0.5, y: 0.5 }], area: "Town" }),
      "6:Nearby": h(D.NearbyGrid, { people: [{ id: "n", profile: P, online: true, tapped: "hot" }], units: "mi", onTap: noop, onFavourite: noop }),
      "6:Photos": h(D.PhotoGrid, { photos: P.photos, onChange: noop, onAdd: noop }),
      "6:Prompts": h(D.PromptEditor, { questions: ["Q?", "R?"], value: P.prompts, onChange: noop }),
      "6:Complete": h(D.CompletenessRing, { value: 80, next: "Add a voice intro", onNext: noop }),
      "6:Report": h(D.ReportFlow, { open: true, onOpenChange: noop, name: "A", onSubmit: noop }),
      "6:Share": h(D.ShareDateSheet, { open: true, onOpenChange: noop, withName: "A" }),
      "6:Kit": h(D.SafetyToolkit, { name: "A", emergency: "112", onReport: noop, onBlock: noop, onShareDate: noop, onUnmatch: noop, onTips: noop }),
      "6:Verify": h(D.SelfieVerification, { status: "camera", onStart: noop, onCapture: noop, onRetry: noop }),
      "6:Mood": h("div", null, h(D.MoodPicker, { value: "coffee", onChange: noop }), h(D.MoodBadge, { mood: D.DEFAULT_MOODS[0] })),
      "6:Rate": h(D.RatingFeedback, { subject: "A", onSubmit: noop }),
      "6:Boost": h(D.BoostTimer, { endsAt: null, onStart: noop, remaining: 0, onUpgrade: noop }),
      "6:Plans": h(D.PlanCards, { plans: [{ id: "p", name: "Plus", price: 499, currency: "INR", period: "month", features: ["x"], badge: "Popular" }], value: "p", onChange: noop, onContinue: noop }),
      "6:DeckDepth": h(D.SwipeDeck, { depth: true, items: [P], getLabel: D.profileSpoken, onDecision: noop, renderCard: (p) => h(D.DeckCard, { profile: p }) }),
      "6:Discs3D": h(T.ActionDiscs3D, { discs: [{ id: "like", glyph: "heart", color: "#f00", filled: true }] }, h(D.ActionRow, { actions: [{ kind: "like", onPress: noop }] })),
      "6:Burst3D": h(T.MatchBurst3D, { a: "a.png", b: "b.png" }),
    };
  })(),
  SComments: h(S.CommentsSheet, { open: false, onOpenChange: noop, comments: [], me: { id: "m", name: "M" }, onPost: noop }),
};
let fail = 0;
for (const [name, el] of Object.entries(cases)) {
  try {
    const html = renderToString(el);
    console.log("PASS", name.padEnd(15), html.length, "bytes");
  } catch (e) {
    fail++;
    console.log("FAIL", name, String(e).slice(0, 200));
  }
}
console.log(fail ? `${fail} failed` : "all server-rendered");
process.exit(fail ? 1 : 0);
