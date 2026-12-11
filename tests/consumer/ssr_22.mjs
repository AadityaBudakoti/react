// Batch 2.2: server-render every app-shell and data component with no DOM, as Next.js would.
// Run like ssr.mjs (`node ssr_22.mjs` in the consumer app), or from source with Vite's SSR loader:
//   node -e "import('vite').then(async v=>{const s=await v.createServer({configFile:'apps/preview/vite.config.ts',server:{middlewareMode:true},appType:'custom'});await s.ssrLoadModule('/tests/consumer/ssr_22.mjs');await s.close()})"
// Expect "all server-rendered" and no warnings on stderr.
import { createElement as h } from "react";
import { renderToString } from "react-dom/server";
import * as L from "@aadi-ui/react";

const noop = () => {};
const rows = Array.from({ length: 60 }, (_, i) => ({ id: `r${i}`, name: `Person ${i}`, amount: i % 7 === 0 ? null : (i - 20) * 101.5, date: new Date(Date.UTC(2026, 0, 1 + i)).toISOString() }));
const columns = [
  { id: "name", header: "Name" },
  { id: "amount", header: "Amount", format: "currency", currency: "INR" },
  { id: "date", header: "Date", format: "date" },
];
const sections = [
  { id: "a", title: "Main", items: [{ id: "home", label: "Home", badge: 12, badgeLabel: "unread" }, { id: "g", label: "Group", children: [{ id: "c", label: "Child" }] }] },
];
const tree = [{ id: "src", label: "src", children: [{ id: "a.ts", label: "a.ts" }] }, { id: "lazy", label: "lazy", hasChildren: true }];

const cases = {
  AppShell: h(L.AppShell, { header: h(L.HeaderNav, { logo: "X", links: [{ id: "a", label: "A", href: "/" }] }), sidebar: h(L.SidebarNav, { sections, defaultValue: "c" }), aside: "aside", banner: h(L.Banner, { title: "B" }) }, "main"),
  AppShellFill: h(L.AppShell, { fill: true, header: "h" }, "main"),
  SidebarNav: h(L.SidebarNav, { sections, value: "home", onValueChange: noop }),
  SidebarRail: h(L.SidebarNav, { sections, defaultCollapsed: true, footer: ({ collapsed }) => (collapsed ? "c" : "e") }),
  SidebarDrawer: h(L.SidebarNav, { sections, mode: "drawer" }),
  HeaderNav: h(L.HeaderNav, { logo: "X", links: [{ id: "p", label: "Product", menu: [{ title: "T", links: [{ label: "L", href: "/l", description: "d" }] }] }, { id: "q", label: "Q", href: "/q" }], defaultValue: "q", actions: "a" }),
  Breadcrumbs: h(L.Breadcrumbs, { items: [{ label: "A", href: "/" }, { label: "B", href: "/b" }, { label: "C", href: "/c" }, { label: "D", href: "/d" }, { label: "E" }] }),
  Pagination: h(L.Pagination, { total: 1284, defaultValue: 3, locale: "en-IN" }),
  PaginationEmpty: h(L.Pagination, { total: 0 }),
  LoadMore: h(L.LoadMore, { loaded: 20, total: 50, onLoadMore: noop }),
  DataTable: h(L.DataTable, { caption: "T", data: rows, columns, getRowId: (r) => r.id, selectable: true, resizable: true, rowActions: () => [{ label: "Open" }], onRowClick: noop, defaultSort: { column: "amount", direction: "ascending" } }),
  DataTableLoading: h(L.DataTable, { caption: "T", data: [], columns, getRowId: (r) => r.id, loading: true }),
  DataTableEmpty: h(L.DataTable, { caption: "T", data: [], columns, getRowId: (r) => r.id, pagination: false }),
  DataTableCards: h(L.DataTable, { caption: "T", data: rows, columns, getRowId: (r) => r.id, layout: "cards", selectable: true }),
  Accordion: h(L.Accordion, { defaultValue: ["a"], variant: "faq" }, h(L.AccordionItem, { value: "a", title: "Q" }, "A"), h(L.AccordionItem, { value: "b", title: "Q2", description: "d" }, "B")),
  Collapsible: h(L.Collapsible, { trigger: "More" }, "x"),
  Alert: h(L.Alert, { tone: "warning", title: "T", actions: "a", onOpenChange: noop }, "body"),
  AlertLive: h(L.Alert, { tone: "error", announce: true }, "body"),
  Banner: h(L.Banner, { tone: "info", title: "T", dismissible: true }, "b"),
  EmptyState: h(L.EmptyState, { preset: "no-results", query: "q", primaryAction: "a" }),
  Skeleton: h("div", null, h(L.Skeleton, {}), h(L.SkeletonText, { lines: 3 }), h(L.SkeletonCircle, {}), h(L.SkeletonCard, { avatar: true }), h(L.SkeletonGroup, { fallback: "…" }, "x")),
  Spinner: h(L.Spinner, { showLabel: true }),
  ProgressBar: h(L.ProgressBar, { label: "L", value: 40, buffer: 60, showValue: true, showLabel: true }),
  ProgressIndet: h(L.ProgressBar, { label: "L", value: null }),
  ProgressRing: h(L.ProgressRing, { label: "L", value: 70, size: "lg" }),
  SegmentedProgress: h(L.SegmentedProgress, { label: "L", steps: 4, value: 2, showValue: true }),
  Steps: h(L.Steps, { steps: [{ id: "a", title: "A" }, { id: "b", title: "B", status: "error" }, { id: "c", title: "C" }], value: "b", onValueChange: noop }),
  StepsVertical: h(L.Steps, { orientation: "vertical", steps: [{ id: "a", title: "A", description: "d" }] }),
  TreeView: h(L.TreeView, { label: "Files", data: tree, defaultExpanded: ["src"], defaultValue: ["a.ts"] }),
  TreeCheck: h(L.TreeView, { label: "Files", data: tree, checkboxes: true, defaultExpanded: ["src"], defaultValue: ["a.ts"] }),
  LineChart: h(L.LineChart, { title: "T", labels: ["a", "b", "c"], series: [{ id: "s", label: "S", data: [1, null, -3] }, { id: "t", label: "T", data: [2, 2, 2] }], area: true }),
  LineChartEmpty: h(L.LineChart, { title: "T", labels: [], series: [] }),
  DonutChart: h(L.DonutChart, { title: "T", data: [{ label: "a", value: 10 }, { label: "b", value: 0 }, { label: "c", value: -2 }, { label: "d", value: 0.1 }, { label: "e", value: 0.1 }] }),
  DonutEmpty: h(L.DonutChart, { title: "T", data: [], variant: "pie" }),
  Card: h(L.Card, { title: "T", description: "D", actions: "a", footer: "f", media: h("svg") }, "body"),
  CardLink: h(L.Card, { title: "T", href: "/x" }),
  Badge: h(L.Badge, { tone: "green", dot: true }, "Paid"),
  Separator: h("div", null, h(L.Separator, {}), h(L.Separator, { label: "or" }), h(L.Separator, { orientation: "vertical", decorative: false })),
  PageHeader: h(L.PageHeader, { title: "T", description: "D", breadcrumbs: "b", actions: "a", tabs: "t", meta: "m" }),
  SectionHeader: h(L.SectionHeader, { title: "T", actions: "a" }),
  SideSheet: h(L.SideSheet, { open: false, title: "T" }, "x"),
  SideSheetOpen: h(L.SideSheet, { defaultOpen: true, title: "T", footer: "f" }, "x"),
};

// Any React warning during render counts as a failure.
const warnings = [];
const origError = console.error;
const origWarn = console.warn;
console.error = (...a) => warnings.push(a.join(" "));
console.warn = (...a) => warnings.push(a.join(" "));
let fail = 0;
for (const [name, el] of Object.entries(cases)) {
  const before = warnings.length;
  try {
    const html = renderToString(el);
    if (warnings.length > before) {
      fail++;
      origError("FAIL", name, warnings.slice(before).join(" | ").slice(0, 300));
    } else console.log("PASS", name.padEnd(18), html.length, "bytes");
  } catch (e) {
    fail++;
    console.log("FAIL", name, String(e).slice(0, 200));
  }
}
console.error = origError;
console.warn = origWarn;
console.log(fail ? `${fail} failed` : `all server-rendered (${Object.keys(cases).length} cases)`);
if (typeof process !== "undefined" && process.argv[1]?.endsWith("ssr_22.mjs")) process.exit(fail ? 1 : 0);
else if (fail) throw new Error(`${fail} SSR cases failed`);
