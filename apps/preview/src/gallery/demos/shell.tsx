/** Gallery demos for batch 2.2. Each demo is an exported function; its entry goes in ../meta/shell.ts. */
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Accordion,
  AccordionItem,
  Alert,
  AppShell,
  Badge,
  Banner,
  Breadcrumbs,
  Button,
  Card,
  Collapsible,
  DataTable,
  DonutChart,
  EmptyState,
  HeaderNav,
  LineChart,
  LoadMore,
  PageHeader,
  Pagination,
  ProgressBar,
  ProgressRing,
  SectionHeader,
  SegmentedControl,
  SegmentedProgress,
  Separator,
  SideSheet,
  SidebarNav,
  Skeleton,
  SkeletonCard,
  SkeletonCircle,
  SkeletonGroup,
  SkeletonText,
  Spinner,
  StatCard,
  Steps,
  Switch,
  Tab,
  TabList,
  Tabs,
  TreeView,
  type DataTableColumn,
  type HeaderLink,
  type SidebarSection,
  type TreeNode,
} from "@aadi-ui/react";
import type { DemoProps } from "../types";
export type { DemoProps };

const col = { display: "grid", gap: 16 } as const;
const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 } as const;
const muted = { margin: 0, color: "var(--lk-text-secondary)", fontSize: 14 } as const;
const full = { width: "100%" } as const;

/* ---------------------------------------------------------------- icons */
const sv = (d: ReactNode) => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    {d}
  </svg>
);
const I = {
  home: sv(<path d="M3.5 9 10 3.5 16.5 9v7a1 1 0 0 1-1 1h-3v-4.5h-5V17h-3a1 1 0 0 1-1-1z" />),
  inbox: sv(<><path d="M3 11.5 5 4.5h10l2 7v4H3z" /><path d="M3 11.5h4l1 2h4l1-2h4" /></>),
  chart: sv(<path d="M4 16V9M8 16V5M12 16v-6M16 16V7" />),
  users: sv(<><circle cx="8" cy="7" r="3" /><path d="M2.5 16.5c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5M13.5 4.5a3 3 0 0 1 0 5.6M15.5 12.3c1.1.6 1.8 1.9 2 4.2" /></>),
  box: sv(<><path d="M3.5 6.5 10 3l6.5 3.5v7L10 17l-6.5-3.5z" /><path d="M3.5 6.5 10 10l6.5-3.5M10 10v7" /></>),
  card: sv(<><rect x="2.5" y="4.5" width="15" height="11" rx="2" /><path d="M2.5 8.5h15M5.5 12.5h3" /></>),
  gear: sv(<><circle cx="10" cy="10" r="2.6" /><path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M4.7 15.3l1.4-1.4M13.9 6.1l1.4-1.4" /></>),
  folder: (open: boolean) => sv(open ? <path d="M2.5 6V5a1 1 0 0 1 1-1h4l1.5 1.5h7a1 1 0 0 1 1 1V8M2.5 15.5 4.5 8h13l-2 7.5z" /> : <path d="M2.5 5a1 1 0 0 1 1-1h4l1.5 1.5h7a1 1 0 0 1 1 1V15a1 1 0 0 1-1 1h-12.5a1 1 0 0 1-1-1z" />),
  file: sv(<><path d="M5 2.5h6.5L15 6v11.5H5z" /><path d="M11.5 2.5V6H15" /></>),
  image: sv(<><rect x="3" y="3.5" width="14" height="13" rx="2" /><circle cx="7.5" cy="8" r="1.4" /><path d="m3.5 15 4.5-4.5 3 3 2-2 3.5 3.5" /></>),
  bell: sv(<path d="M5.5 13.5V9a4.5 4.5 0 0 1 9 0v4.5l1.3 1.5H4.2zM8.5 17.5h3" />),
  search: sv(<><circle cx="8.7" cy="8.7" r="5.2" /><path d="m12.6 12.6 4 4" /></>),
  plus: sv(<path d="M10 4.5v11M4.5 10h11" />),
  shield: sv(<path d="M10 2.5 4 5v5c0 3.6 2.5 6.3 6 7.5 3.5-1.2 6-3.9 6-7.5V5z" />),
  truck: sv(<><path d="M2.5 5.5h9v8h-9zM11.5 8.5h3l3 3v2h-6z" /><circle cx="6" cy="14.5" r="1.5" /><circle cx="14.5" cy="14.5" r="1.5" /></>),
  book: sv(<path d="M4 3.5h9.5a1 1 0 0 1 1 1V16H5a1 1 0 0 1-1-1zM4 15a1 1 0 0 1 1-1h9.5" />),
  sparkle: sv(<path d="M10 3v4M10 13v4M3 10h4M13 10h4M5.5 5.5l2 2M12.5 12.5l2 2M5.5 14.5l2-2M12.5 7.5l2-2" />),
};

function Logo({ name = "Orbit" }: { name?: string }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
        <defs>
          <linearGradient id="g22-logo" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#5ac8fa" />
            <stop offset="1" stopColor="#5e5ce6" />
          </linearGradient>
        </defs>
        <rect width="24" height="24" rx="7" fill="url(#g22-logo)" />
        <circle cx="12" cy="12" r="5" fill="none" stroke="#fff" strokeWidth="2.2" />
      </svg>
      <span>{name}</span>
    </span>
  );
}

function Avatar({ name, size = 28 }: { name: string; size?: number }) {
  const hue = [...name].reduce((h, c) => h + c.charCodeAt(0), 0) % 360;
  return (
    <span aria-hidden="true" style={{ display: "inline-grid", placeItems: "center", width: size, height: size, borderRadius: "50%", flex: "none", background: `linear-gradient(135deg, hsl(${hue} 70% 62%), hsl(${(hue + 40) % 360} 70% 48%))`, color: "#fff", fontSize: size * 0.4, fontWeight: 700 }}>
      {name.split(" ").map((p) => p[0]).join("").slice(0, 2)}
    </span>
  );
}

/* ---------------------------------------------------------------- data */
const FIRST = ["Maya", "Arjun", "Leah", "Tom", "Priya", "Sam", "Noor", "Kabir", "Elena", "Ravi", "Zoe", "Omar", "Ishita", "Ben", "Aisha", "Dev"];
const LAST = ["Patel", "Rao", "Kim", "Meyer", "Sharma", "Lopez", "Haddad", "Singh", "Rossi", "Iyer", "Brooks", "Nair", "Fischer", "Das"];
const CITIES = ["Dehradun", "Pune", "Kochi", "Jaipur", "Mysuru", "Shillong", "Indore", "Nashik"];
const STATUS = ["Paid", "Pending", "Refunded", "Failed"] as const;
type Status = (typeof STATUS)[number];
interface Order {
  id: string;
  customer: string;
  city: string;
  status: Status;
  items: number;
  amount: number;
  date: string;
}
function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
}
function makeOrders(n: number): Order[] {
  const r = rng(7);
  return Array.from({ length: n }, (_, i) => {
    const status = STATUS[r() < 0.68 ? 0 : r() < 0.6 ? 1 : r() < 0.5 ? 2 : 3]!;
    const amount = Math.round((400 + r() * 24000) * 100) / 100;
    return {
      id: `ORD-${10001 + i}`,
      customer: `${FIRST[Math.floor(r() * FIRST.length)]} ${LAST[Math.floor(r() * LAST.length)]}`,
      city: CITIES[Math.floor(r() * CITIES.length)]!,
      status,
      items: 1 + Math.floor(r() * 6),
      amount: status === "Refunded" ? -amount : amount,
      date: new Date(Date.UTC(2026, 10, 30) - Math.floor(r() * 120) * 86400000).toISOString(),
    };
  });
}
const STATUS_TONE: Record<Status, "green" | "orange" | "gray" | "red"> = { Paid: "green", Pending: "orange", Refunded: "gray", Failed: "red" };

const orderColumns: DataTableColumn<Order>[] = [
  { id: "id", header: "Order", width: 130, hideable: false },
  { id: "customer", header: "Customer", width: 180, cell: (o) => <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}><Avatar name={o.customer} size={22} />{o.customer}</span>, sortValue: (o) => o.customer },
  { id: "city", header: "City", width: 120 },
  { id: "status", header: "Status", width: 120, cell: (o) => <Badge tone={STATUS_TONE[o.status]} dot>{o.status}</Badge> },
  { id: "items", header: "Items", format: "number", width: 90 },
  { id: "amount", header: "Amount", format: "currency", currency: "INR", width: 140 },
  { id: "date", header: "Date", format: "date", width: 130, sortValue: (o) => o.date },
];

/* ================================================================ SidebarNav */
const sidebarSections: SidebarSection[] = [
  {
    id: "main",
    items: [
      { id: "home", label: "Home", icon: I.home },
      { id: "inbox", label: "Inbox", icon: I.inbox, badge: 12, badgeLabel: "unread" },
      { id: "reports", label: "Reports", icon: I.chart },
    ],
  },
  {
    id: "workspace",
    title: "Workspace",
    items: [
      {
        id: "customers",
        label: "Customers",
        icon: I.users,
        defaultOpen: true,
        children: [
          { id: "all-customers", label: "All customers" },
          { id: "segments", label: "Segments", badge: "New" },
          { id: "a-very-long-label", label: "Customers who haven’t ordered in the last ninety days" },
        ],
      },
      { id: "orders", label: "Orders", icon: I.box, badge: 1284, badgeLabel: "orders" },
      { id: "billing", label: "Billing", icon: I.card },
      { id: "archive", label: "Archive", icon: I.book, disabled: true },
    ],
  },
];

function AccountFooter({ collapsed }: { collapsed: boolean }) {
  return (
    <button type="button" className="g22-account">
      <Avatar name="Maya Patel" />
      {collapsed && <span className="lk-sr-only">Account: Maya Patel</span>}
      {!collapsed && (
        <span style={{ display: "grid", textAlign: "start", minWidth: 0 }}>
          <strong style={{ fontSize: 13 }}>Maya Patel</strong>
          <span style={{ fontSize: 12, color: "var(--lk-text-secondary)" }}>Admin</span>
        </span>
      )}
    </button>
  );
}

export function SidebarNavDemo({ thumb }: DemoProps) {
  const [value, setValue] = useState("inbox");
  return (
    <div className="g22-frame" style={{ height: thumb ? 420 : 520, display: "flex" }}>
      <style>{G22_CSS}</style>
      <SidebarNav
        sections={sidebarSections}
        value={value}
        onValueChange={setValue}
        mode="sidebar"
        header={({ collapsed }) => (collapsed ? null : <Logo />)}
        footer={({ collapsed }) => <AccountFooter collapsed={collapsed} />}
      />
      <div style={{ flex: 1, padding: 24, minWidth: 0 }}>
        <p style={muted}>Selected</p>
        <p style={{ margin: "4px 0 0", fontSize: 22, fontWeight: 700 }}>{value}</p>
      </div>
    </div>
  );
}

/* ================================================================ AppShell */
export function AppShellDemo({ thumb }: DemoProps) {
  const [value, setValue] = useState("orders");
  return (
    <div className="g22-frame" style={{ height: thumb ? 420 : 560 }}>
      <style>{G22_CSS}</style>
      <AppShell
        fill
        mainElement="div"
        header={<HeaderNav logo={<Logo />} actions={<Button size="sm" variant="tinted" leadingIcon={I.plus}>New</Button>} glass="scroll" />}
        sidebar={<SidebarNav sections={sidebarSections} value={value} onValueChange={setValue} footer={({ collapsed }) => <AccountFooter collapsed={collapsed} />} />}
        aside={
          <div style={col}>
            <SectionHeader title="Activity" size="sm" headingLevel={2} />
            {["Leah refunded ORD-10012", "Tom added a segment", "Priya exported a report"].map((t) => (
              <p key={t} style={{ ...muted, fontSize: 13 }}>{t}</p>
            ))}
          </div>
        }
      >
        <PageHeader title="Orders" description="Everything your customers bought in the last 120 days." breadcrumbs={<Breadcrumbs items={[{ label: "Workspace", href: "#/c/app-shell" }, { label: "Orders" }]} />} />
        {Array.from({ length: 8 }, (_, i) => (
          <Card key={i} headingLevel={2} title={`Section ${i + 1}`} description="Scroll the main area: the header turns to glass." style={{ marginBottom: 12 }} />
        ))}
      </AppShell>
    </div>
  );
}

/* ================================================================ HeaderNav */
const headerLinks: HeaderLink[] = [
  {
    id: "product",
    label: "Product",
    menu: [
      { title: "Build", links: [{ label: "Dashboards", description: "Live numbers for every team", icon: I.chart, onClick: (e) => e.preventDefault(), href: "#" }, { label: "Automations", description: "Rules that run while you sleep", icon: I.sparkle, onClick: (e) => e.preventDefault(), href: "#" }] },
      { title: "Run", links: [{ label: "Shipping", description: "Labels, pickups and tracking", icon: I.truck, onClick: (e) => e.preventDefault(), href: "#" }, { label: "Security", description: "Roles, audit log and SSO", icon: I.shield, onClick: (e) => e.preventDefault(), href: "#" }] },
    ],
  },
  { id: "resources", label: "Resources", menu: [{ links: [{ label: "Guides", href: "#", onClick: (e) => e.preventDefault() }, { label: "Changelog", href: "#", onClick: (e) => e.preventDefault() }, { label: "Community", href: "#", onClick: (e) => e.preventDefault() }] }] },
  { id: "pricing", label: "Pricing", href: "#", onClick: (e) => e.preventDefault() },
  { id: "customers", label: "Customers", href: "#", onClick: (e) => e.preventDefault() },
];

export function HeaderNavDemo({ thumb }: DemoProps) {
  const [value, setValue] = useState("pricing");
  return (
    <div className="g22-frame" style={{ height: thumb ? 380 : 480 }}>
      <style>{G22_CSS}</style>
      <AppShell
        fill
        mainElement="div"
        header={
          <HeaderNav
            logo={<a href="#/c/header-nav" onClick={(e) => e.preventDefault()}><Logo /></a>}
            links={headerLinks}
            value={value}
            onValueChange={setValue}
            actions={
              <>
                <button type="button" className="lk-hnav__iconbtn" aria-label="Search">{I.search}</button>
                <Button size="sm">Sign up</Button>
              </>
            }
          />
        }
      >
        <div style={{ ...col, maxWidth: 680 }}>
          <h2 style={{ margin: 0, fontSize: 30, letterSpacing: "-0.02em" }}>Current page: {value}</h2>
          <p style={muted}>Open Product or Resources. Esc closes and returns focus; ← → move along the bar; scroll and the bar turns to glass.</p>
          {Array.from({ length: 10 }, (_, i) => (
            <div key={i} style={{ height: 80, borderRadius: 16, background: `linear-gradient(135deg, hsl(${200 + i * 12} 80% 70%), hsl(${240 + i * 12} 70% 60%))` }} />
          ))}
        </div>
      </AppShell>
    </div>
  );
}

/* ================================================================ Breadcrumbs */
const crumbs = [
  { label: "Home", href: "#", icon: I.home, iconOnly: true },
  { label: "Workspace", href: "#" },
  { label: "Customers", href: "#" },
  { label: "Segments", href: "#" },
  { label: "Lapsed in the last quarter", href: "#" },
  { label: "Maya Patel’s order history with a very long title that will not fit" },
].map((c) => ({ ...c, onClick: c.href ? (e: { preventDefault: () => void }) => e.preventDefault() : undefined }));

export function BreadcrumbsDemo() {
  return (
    <div style={{ ...col, ...full, maxWidth: 720 }}>
      <Breadcrumbs items={crumbs} label="Breadcrumb, long path" />
      <Breadcrumbs items={crumbs.slice(1, 4)} label="Breadcrumb, short path" />
      <Breadcrumbs items={crumbs.slice(0, 4)} separator="/" size="sm" label="Breadcrumb, slashes" />
    </div>
  );
}

/* ================================================================ Pagination */
export function PaginationDemo() {
  const [page, setPage] = useState(2);
  const [size, setSize] = useState(20);
  const [loc, setLoc] = useState("en-IN");
  return (
    <div style={{ ...col, ...full }}>
      <div><SegmentedControl size="sm" aria-label="Number format" value={loc} onValueChange={setLoc} options={[{ value: "en-IN", label: "en-IN" }, { value: "de-DE", label: "de-DE" }, { value: "ar-EG", label: "ar-EG" }]} /></div>
      <Pagination total={128400} value={page} onValueChange={setPage} pageSize={size} onPageSizeChange={setSize} itemLabel="results" locale={loc} />
      <Separator />
      <p style={muted}>Compact (phones)</p>
      <Pagination total={1284} value={page} onValueChange={setPage} pageSize={size} onPageSizeChange={setSize} variant="compact" pageSizeOptions={[]} label="Pagination, compact" locale={loc} />
      <Pagination total={0} label="Pagination, empty" pageSizeOptions={[]} />
    </div>
  );
}

export function LoadMoreDemo() {
  const total = 132;
  const [n, setN] = useState(20);
  const [loading, setLoading] = useState(false);
  const more = () => {
    setLoading(true);
    setTimeout(() => {
      setN((x) => Math.min(total, x + 20));
      setLoading(false);
    }, 700);
  };
  return (
    <div style={{ ...col, ...full, maxWidth: 480 }}>
      <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "grid", gap: 6, maxHeight: 220, overflow: "auto" }} aria-label="Comments" tabIndex={0}>
        {Array.from({ length: n }, (_, i) => (
          <li key={i} style={{ display: "flex", gap: 10, alignItems: "center", fontSize: 14 }}>
            <Avatar name={`${FIRST[i % FIRST.length]} ${LAST[i % LAST.length]}`} size={24} /> Comment {i + 1}
          </li>
        ))}
      </ul>
      <LoadMore loaded={n} total={total} onLoadMore={more} loading={loading} itemLabel="comments" />
      <Button size="sm" variant="plain" onClick={() => setN(20)}>Reset</Button>
    </div>
  );
}

/* ================================================================ DataTable */
export function DataTableDemo({ thumb }: DemoProps) {
  const orders = useMemo(() => makeOrders(thumb ? 30 : 1000), [thumb]);
  const [state, setState] = useState<"data" | "loading" | "empty">("data");
  const [sel, setSel] = useState<string[]>([]);
  const [opened, setOpened] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const filtered = useMemo(() => (q ? orders.filter((o) => (o.customer + o.id + o.city).toLowerCase().includes(q.toLowerCase())) : orders), [orders, q]);
  return (
    <div style={{ ...col, ...full }}>
      {!thumb && (
        <div style={row}>
          <SegmentedControl size="sm" aria-label="Table state" value={state} onValueChange={setState} options={[{ value: "data", label: "1,000 rows" }, { value: "loading", label: "Loading" }, { value: "empty", label: "Empty" }]} />
          <span style={muted} aria-live="polite">{opened ? `Opened ${opened}` : ""}</span>
        </div>
      )}
      <DataTable
        caption="Orders"
        data={state === "empty" ? [] : filtered}
        columns={orderColumns}
        getRowId={(o) => o.id}
        getRowLabel={(o) => `${o.id}, ${o.customer}`}
        selectable
        value={sel}
        onValueChange={setSel}
        loading={state === "loading"}
        resizable
        maxHeight={thumb ? 320 : 460}
        locale="en-IN"
        itemLabel="orders"
        defaultSort={{ column: "date", direction: "descending" }}
        onRowClick={(o) => setOpened(o.id)}
        rowActions={(o) => [{ label: "Open", onSelect: () => setOpened(o.id) }, { label: "Copy order ID", onSelect: () => void navigator.clipboard?.writeText(o.id) }, { type: "separator" }, { label: "Refund", destructive: true, disabled: o.status !== "Paid", onSelect: () => setOpened(`refund for ${o.id}`) }]}
        toolbar={
          <input className="g22-search" type="search" placeholder="Search orders" aria-label="Search orders" value={q} onChange={(e) => setQ(e.target.value)} />
        }
        empty={q ? <EmptyState headingLevel={2} preset="no-results" query={q} size="sm" primaryAction={<Button size="sm" variant="tinted" onClick={() => setQ("")}>Clear search</Button>} /> : <EmptyState headingLevel={2} preset="no-data" size="sm" title="No orders yet" />}
      />
      <style>{G22_CSS}</style>
    </div>
  );
}

/* ================================================================ Accordion */
export function AccordionDemo() {
  return (
    <div style={{ ...col, ...full, maxWidth: 620 }}>
      <Accordion defaultValue={["shipping"]} variant="inset" headingLevel={2}>
        <AccordionItem value="shipping" title="Shipping" description="Where and how fast" icon={I.truck}>
          <p>We ship to every PIN code in India. Metro orders arrive in 1–2 days; elsewhere in 3–5.</p>
        </AccordionItem>
        <AccordionItem value="security" title="Security" description="Roles and sign-in" icon={I.shield}>
          <p>Admins can require two-step sign-in for everyone in the workspace.</p>
        </AccordionItem>
        <AccordionItem value="archive" title="Archive" description="Coming soon" icon={I.book} disabled>
          <p>Not yet.</p>
        </AccordionItem>
      </Accordion>
      <Accordion type="multiple" defaultValue={["a"]} size="sm" headingLevel={2}>
        <AccordionItem value="a" title="Multiple can be open">
          <p>This one uses type="multiple".</p>
        </AccordionItem>
        <AccordionItem value="b" title="A long section with a lot of text inside">
          <p>{"The panel animates its height with a grid trick: no measuring, no jump, and under Reduce Motion it just appears. ".repeat(4)}</p>
        </AccordionItem>
      </Accordion>
      <Collapsible trigger="Show advanced options">
        <div style={{ display: "grid", gap: 10 }}>
          <Switch>Send weekly summary</Switch>
          <Switch defaultChecked>Include refunds</Switch>
        </div>
      </Collapsible>
    </div>
  );
}

export function FaqDemo() {
  const faqs = [
    ["Can I change my plan later?", "Yes. Upgrades apply straight away; downgrades at the end of the billing period."],
    ["Do you offer refunds?", "Within 14 days of purchase, no questions asked."],
    ["Where is my data stored?", "In data centres in India, encrypted at rest and in transit."],
    ["How do I cancel?", "Settings → Billing → Cancel plan. Your data stays for 30 days in case you change your mind."],
  ];
  return (
    <div style={{ ...full, maxWidth: 680 }}>
      <SectionHeader title="Frequently asked questions" size="lg" />
      <Accordion variant="faq" headingLevel={3}>
        {faqs.map(([q, a], i) => (
          <AccordionItem key={i} value={`q${i}`} title={q!}>
            <p>{a}</p>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}

/* ================================================================ Alerts */
export function AlertDemo() {
  const [shown, setShown] = useState(true);
  const [live, setLive] = useState<string[]>([]);
  return (
    <div style={{ ...col, ...full, maxWidth: 640 }}>
      <Alert tone="info" title="New: export to spreadsheet">Your reports can now be downloaded as .xlsx files.</Alert>
      <Alert tone="success" title="Payment received" open={shown} onOpenChange={setShown}>₹12,400 from Maya Patel was added to your balance.</Alert>
      <Alert tone="warning" title="Your trial ends in 3 days" actions={<><Button size="sm">Upgrade</Button><Button size="sm" variant="plain">Remind me later</Button></>}>Add a payment method to keep your dashboards.</Alert>
      <Alert tone="error" title="Couldn’t sync 3 orders" variant="outline">The courier didn’t respond. We’ll retry automatically.</Alert>
      <Alert tone="neutral" size="sm" icon={false}>Small, neutral, no icon.</Alert>
      <div style={row}>
        <Button size="sm" variant="tinted" onClick={() => setLive((l) => [...l, `Saved draft ${l.length + 1}`])}>Add a live alert</Button>
        {!shown && <Button size="sm" variant="plain" onClick={() => setShown(true)}>Show the dismissed one</Button>}
      </div>
      {live.map((t, i) => (
        <Alert key={i} tone="success" size="sm" announce onOpenChange={() => setLive((l) => l.filter((_, j) => j !== i))}>{t}</Alert>
      ))}
    </div>
  );
}

export function BannerDemo() {
  return (
    <div className="g22-frame" style={{ height: 300, overflow: "auto" }}>
      <style>{G22_CSS}</style>
      <Banner tone="warning" title="Scheduled maintenance" onOpenChange={() => {}} dismissible actions={<Button size="sm" variant="tinted" tone="orange">Details</Button>}>
        Sunday 02:00–03:00 IST. Checkout may be slow.
      </Banner>
      <div style={{ padding: 20, display: "grid", gap: 12 }}>
        <Banner tone="info" sticky={false} title="You’re viewing a shared workspace.">Changes you make are visible to everyone in it.</Banner>
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} style={{ height: 60, borderRadius: 12, background: "var(--lk-fill)" }} />
        ))}
      </div>
    </div>
  );
}

/* ================================================================ EmptyState */
export function EmptyStateDemo() {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 16, ...full }}>
      <Card><EmptyState headingLevel={2} preset="no-results" query="mango" size="sm" primaryAction={<Button size="sm" variant="tinted">Clear filters</Button>} /></Card>
      <Card><EmptyState headingLevel={2} preset="no-data" size="sm" title="No orders yet" primaryAction={<Button size="sm" leadingIcon={I.plus}>Create order</Button>} secondaryAction={<Button size="sm" variant="plain">Import</Button>} /></Card>
      <Card><EmptyState headingLevel={2} preset="error" size="sm" primaryAction={<Button size="sm" variant="tinted">Try again</Button>} /></Card>
      <Card><EmptyState headingLevel={2} preset="offline" size="sm" /></Card>
      <Card><EmptyState headingLevel={2} preset="no-permission" size="sm" primaryAction={<Button size="sm" variant="tinted">Request access</Button>} /></Card>
      <Card>
        <EmptyState
          headingLevel={2}
          size="sm"
          title="Your inbox is clear"
          illustration={
            <svg width="140" height="90" viewBox="0 0 140 90"><defs><linearGradient id="g22-e" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#5ac8fa" /><stop offset="1" stopColor="#5e5ce6" /></linearGradient></defs><circle cx="70" cy="48" r="38" fill="url(#g22-e)" opacity=".18" /><rect x="40" y="30" width="60" height="40" rx="8" fill="url(#g22-e)" /><path d="m40 36 30 20 30-20" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" /></svg>
          }
        >
          Nothing needs your attention.
        </EmptyState>
      </Card>
    </div>
  );
}

/* ================================================================ Skeleton & Spinner */
export function SkeletonDemo() {
  const [loading, setLoading] = useState(true);
  return (
    <div style={{ ...col, ...full, maxWidth: 640 }}>
      <Switch checked={loading} onCheckedChange={setLoading}>Loading</Switch>
      <SkeletonGroup
        loading={loading}
        label="Loading profile…"
        fallback={
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div style={{ display: "grid", gap: 12, alignContent: "start" }}>
              <div style={row}><SkeletonCircle size={44} /><div style={{ flex: 1 }}><SkeletonText lines={2} /></div></div>
              <SkeletonText lines={4} />
              <Skeleton shape="rect" height={90} />
            </div>
            <SkeletonCard avatar />
          </div>
        }
      >
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div style={{ display: "grid", gap: 12, alignContent: "start" }}>
            <div style={row}><Avatar name="Leah Kim" size={44} /><div><strong>Leah Kim</strong><p style={muted}>Product designer, Kochi</p></div></div>
            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>Leah designs calm tools for busy teams and spends weekends on the backwaters.</p>
          </div>
          <Card title="Latest order" description="ORD-10042 · ₹3,499">Arrives Thursday.</Card>
        </div>
      </SkeletonGroup>
    </div>
  );
}

export function SpinnerDemo() {
  return (
    <div style={{ ...row, gap: 28 }}>
      <Spinner size="sm" label="Loading results" />
      <Spinner label="Loading results" />
      <Spinner size="lg" label="Loading results" />
      <Spinner label="Syncing orders…" showLabel />
      <Button loading>Saving</Button>
    </div>
  );
}

/* ================================================================ Progress */
export function ProgressDemo({ thumb }: DemoProps) {
  const [v, setV] = useState(42);
  useEffect(() => {
    if (thumb) return;
    const t = setInterval(() => setV((x) => (x >= 100 ? 0 : x + 7)), 1200);
    return () => clearInterval(t);
  }, [thumb]);
  return (
    <div style={{ ...col, ...full, maxWidth: 560 }}>
      <ProgressBar label="Uploading report.pdf" value={v} showLabel showValue />
      <ProgressBar label="Streaming video" value={30} buffer={64} showLabel showValue formatValue={(x) => `0:${String(Math.round(x * 0.6)).padStart(2, "0")} of 1:00`} size="sm" />
      <ProgressBar label="Preparing export" value={null} showLabel />
      <div style={{ ...row, gap: 24 }}>
        <ProgressRing label="Storage used" value={v} size="lg" showLabel />
        <ProgressRing label="Daily goal" value={8200} max={10000} tone="green" showLabel formatValue={(x) => `${(x / 1000).toFixed(1)}k`} />
        <ProgressRing label="Syncing" value={null} size="sm" />
        <ProgressRing label="Tasks done" value={3} max={5} tone="orange" formatValue={(x, m) => `${x}/${m}`} />
      </div>
      <SegmentedProgress label="Profile setup" steps={4} value={2} stepLabels={["Name", "Photo", "Address", "Payment"]} showValue />
    </div>
  );
}

/* ================================================================ Steps */
const STEPS = [
  { id: "account", title: "Account", description: "Name and email" },
  { id: "address", title: "Address", description: "Where we deliver" },
  { id: "payment", title: "Payment", description: "Card or UPI", optional: true },
  { id: "review", title: "Review", description: "Check and confirm" },
];
export function StepsDemo() {
  const [cur, setCur] = useState("payment");
  const i = STEPS.findIndex((s) => s.id === cur);
  return (
    <div style={{ ...col, ...full }}>
      <Steps steps={STEPS} value={cur} onValueChange={setCur} label="Checkout progress" />
      <div style={row}>
        <Button size="sm" variant="tinted" disabled={i === 0} onClick={() => setCur(STEPS[i - 1]!.id)}>Back</Button>
        <Button size="sm" disabled={i === STEPS.length - 1} onClick={() => setCur(STEPS[i + 1]!.id)}>Continue</Button>
      </div>
      <Separator />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 24 }}>
        <Steps orientation="vertical" label="Order status" value="ship" steps={[{ id: "placed", title: "Order placed", description: "Mon, 9:41" }, { id: "packed", title: "Packed", description: "Tue, 14:02" }, { id: "ship", title: "Out for delivery", description: "Arriving today by 6 pm" }, { id: "done", title: "Delivered" }]} />
        <Steps orientation="vertical" size="sm" label="Import" value="map" steps={[{ id: "upload", title: "Upload file" }, { id: "map", title: "Match columns", status: "error", description: "2 columns couldn’t be matched" }, { id: "import", title: "Import" }]} />
      </div>
    </div>
  );
}

/* ================================================================ TreeView */
const files: TreeNode[] = [
  {
    id: "src",
    label: "src",
    icon: I.folder,
    children: [
      { id: "components", label: "components", icon: I.folder, children: [{ id: "Button.tsx", label: "Button.tsx", icon: I.file, meta: "4 KB" }, { id: "Card.tsx", label: "Card.tsx", icon: I.file, meta: "3 KB" }, { id: "Table.tsx", label: "Table.tsx", icon: I.file, meta: "18 KB" }] },
      { id: "index.ts", label: "index.ts", icon: I.file, meta: "1 KB" },
    ],
  },
  { id: "assets", label: "assets", icon: I.folder, hasChildren: true },
  { id: "broken", label: "remote-share", icon: I.folder, hasChildren: true },
  { id: "empty", label: "empty-folder", icon: I.folder, hasChildren: true },
  { id: "README.md", label: "README.md", icon: I.file, meta: "2 KB" },
  { id: "locked", label: "secrets (no access)", icon: I.folder, disabled: true, children: [] },
];
const load = (n: TreeNode) =>
  new Promise<TreeNode[]>((res, rej) =>
    setTimeout(() => {
      if (n.id === "broken") rej(new Error("offline"));
      else if (n.id === "empty") res([]);
      else res(["hero.png", "logo.svg", "photo-01.jpg", "photo-02.jpg"].map((f) => ({ id: `${n.id}/${f}`, label: f, icon: I.image, meta: "120 KB" })));
    }, 900),
  );

export function TreeViewDemo() {
  const [sel, setSel] = useState<string[]>(["Card.tsx"]);
  const [checked, setChecked] = useState<string[]>(["Button.tsx"]);
  const [mode, setMode] = useState<"single" | "multiple">("single");
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 24, ...full }}>
      <div style={col}>
        <div><SegmentedControl size="sm" aria-label="Selection" value={mode} onValueChange={setMode} options={[{ value: "single", label: "Single" }, { value: "multiple", label: "Multiple" }]} /></div>
        <TreeView label="Project files" data={files} defaultExpanded={["src", "components"]} value={sel} onValueChange={setSel} selectionMode={mode} loadChildren={load} />
        <p style={muted}>Selected: {sel.join(", ") || "none"}</p>
      </div>
      <div style={col}>
        <SectionHeader title="Sync folders" size="sm" />
        <TreeView label="Folders to sync" data={files.slice(0, 2)} defaultExpanded={["src", "components"]} value={checked} onValueChange={setChecked} checkboxes loadChildren={load} />
        <p style={muted}>Checked: {checked.length}</p>
      </div>
    </div>
  );
}

/* ================================================================ Charts */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const revenue = [182, 204, 198, 236, 251, null, 289, 312, 298, 336, 371, 402].map((v) => (v === null ? null : v * 1000));
const costs = [140, 151, 149, 160, 171, 178, 185, 190, 214, 220, 231, 238].map((v) => v * 1000);
const refunds = [-8, -12, -6, -9, -15, -11, -7, -10, -14, -9, -12, -16].map((v) => v * 1000);
const inr = (v: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(v);

export function LineChartDemo({ thumb }: DemoProps) {
  const [area, setArea] = useState(true);
  return (
    <div style={{ ...col, ...full }}>
      {!thumb && <div><Switch checked={area} onCheckedChange={setArea}>Area</Switch></div>}
      <LineChart
        title="Revenue, costs and refunds, 2026"
        labels={MONTHS}
        series={[{ id: "rev", label: "Revenue", data: revenue }, { id: "cost", label: "Costs", data: costs }, { id: "ref", label: "Refunds", data: refunds, tone: "red" }]}
        area={area}
        formatValue={inr}
        locale="en-IN"
        height={thumb ? 220 : 300}
        showDescription={!thumb}
      />
    </div>
  );
}

export function DonutChartDemo() {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 32, ...full }}>
      <DonutChart
        title="Spending by category, November"
        formatValue={inr}
        locale="en-IN"
        minShare={0.03}
        maxSlices={6}
        data={[
          { label: "Rent", value: 22000 },
          { label: "Groceries", value: 9400 },
          { label: "Transport", value: 3800 },
          { label: "Eating out", value: 5200 },
          { label: "Utilities", value: 2600 },
          { label: "Books", value: 450 },
          { label: "Plants", value: 300 },
          { label: "Gifts", value: 0 },
          { label: "Refund adjustment", value: -1200 },
        ]}
      />
      <DonutChart title="Orders by status" variant="pie" size={170} legend="bottom" data={[{ label: "Paid", value: 812, tone: "green" }, { label: "Pending", value: 214, tone: "orange" }, { label: "Refunded", value: 141, tone: "gray" }, { label: "Failed", value: 117, tone: "red" }]} />
    </div>
  );
}

/* ================================================================ Card, Badge, Separator, headers */
export function CardDemo() {
  const [opened, setOpened] = useState<string | null>(null);
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 16, ...full }}>
      <Card headingLevel={2} title="Weekly summary" description="Mon 1 – Sun 7 Dec" actions={<Button size="sm" variant="plain" iconOnly aria-label="More for Weekly summary" leadingIcon={I.gear} />} footer={<span>Updated 5 minutes ago</span>}>
        Orders are up 12% on last week, mostly from Pune.
      </Card>
      <Card
        headingLevel={2}
        title="Backwater weekend"
        description="Interactive: the whole card is one link"
        onClick={() => setOpened("Backwater weekend")}
        media={<svg viewBox="0 0 300 140" role="presentation"><defs><linearGradient id="g22-c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#5ac8fa" /><stop offset="1" stopColor="#34c759" /></linearGradient></defs><rect width="300" height="140" fill="url(#g22-c)" /><path d="M0 110q75-30 150 0t150 0v30H0z" fill="#fff" opacity=".35" /></svg>}
        footer={<Badge tone="green" dot>Available</Badge>}
      />
      <Card variant="sunken" headingLevel={2} title="Sunken" size="sm">Grouped background for secondary content.</Card>
      <Card headingLevel={2} title="Disabled" description="Can’t be opened" onClick={() => {}} disabled />
      {opened && <p style={muted} role="status">Opened {opened}</p>}
    </div>
  );
}

export function BadgeDemo() {
  const tones = ["gray", "blue", "green", "orange", "red", "purple", "teal", "pink"] as const;
  return (
    <div style={{ ...col, ...full }}>
      <div style={row}>{tones.map((t) => <Badge key={t} tone={t}>{t[0]!.toUpperCase() + t.slice(1)}</Badge>)}</div>
      <div style={row}>{tones.map((t) => <Badge key={t} tone={t} dot>Status</Badge>)}</div>
      <div style={row}>{tones.map((t) => <Badge key={t} tone={t} variant="filled">{12}</Badge>)}</div>
      <div style={row}>
        <Badge tone="blue" variant="outline" size="sm">Beta</Badge>
        <Badge tone="green" size="lg" dot>Online</Badge>
        <Badge tone="red" dot aria-label="Offline" />
        <span style={{ maxWidth: 140, display: "inline-flex" }}><Badge tone="purple">A very long badge label that truncates</Badge></span>
      </div>
    </div>
  );
}

export function SeparatorDemo() {
  return (
    <div style={{ ...col, ...full, maxWidth: 480 }}>
      <p style={{ margin: 0 }}>Above</p>
      <Separator />
      <p style={{ margin: 0 }}>Below</p>
      <Separator label="or" />
      <div style={{ ...row, height: 24 }}>
        <span>Edit</span>
        <Separator orientation="vertical" />
        <span>Share</span>
        <Separator orientation="vertical" decorative={false} />
        <span>Delete</span>
      </div>
    </div>
  );
}

export function PageHeaderDemo() {
  const [tab, setTab] = useState("overview");
  return (
    <div style={{ ...col, ...full }}>
      <PageHeader
        title="Maya Patel"
        meta={<><Badge tone="green" dot>Active</Badge><span>Customer since 2023</span></>}
        description="12 orders · ₹48,210 lifetime · Dehradun"
        breadcrumbs={<Breadcrumbs items={[{ label: "Customers", href: "#", onClick: (e) => e.preventDefault() }, { label: "Maya Patel" }]} />}
        actions={<><Button variant="tinted" size="sm">Message</Button><Button size="sm">New order</Button></>}
        tabs={
          <Tabs value={tab} onValueChange={setTab}>
            <TabList aria-label="Customer sections">
              <Tab value="overview">Overview</Tab>
              <Tab value="orders">Orders</Tab>
              <Tab value="notes">Notes</Tab>
            </TabList>
          </Tabs>
        }
        divider
      />
      <SectionHeader title="Recent orders" description="The last 30 days" actions={<Button size="sm" variant="plain">See all</Button>} />
    </div>
  );
}

/* ================================================================ SideSheet */
export function SideSheetDemo() {
  const [open, setOpen] = useState<null | "start" | "end" | "lg">(null);
  return (
    <div style={row}>
      <Button variant="tinted" onClick={() => setOpen("end")}>Open from the end</Button>
      <Button variant="tinted" onClick={() => setOpen("start")}>Open from the start</Button>
      <Button variant="tinted" onClick={() => setOpen("lg")}>Large, with footer</Button>
      <SideSheet
        open={open !== null}
        onOpenChange={(o) => !o && setOpen(null)}
        side={open === "start" ? "start" : "end"}
        size={open === "lg" ? "lg" : "md"}
        title="Filters"
        description="Narrow the orders list"
        footer={open === "lg" ? <><Button variant="plain" onClick={() => setOpen(null)}>Cancel</Button><Button onClick={() => setOpen(null)} data-autofocus>Apply</Button></> : undefined}
      >
        <div style={col}>
          <Switch defaultChecked>Paid</Switch>
          <Switch>Pending</Switch>
          <Switch>Refunded</Switch>
          <Collapsible trigger="More filters"><p style={muted}>City, amount and date range.</p></Collapsible>
        </div>
      </SideSheet>
    </div>
  );
}

/* ================================================================ Dashboard */
export function DashboardDemo({ thumb }: DemoProps) {
  const [nav, setNav] = useState("home");
  const orders = useMemo(() => makeOrders(thumb ? 20 : 1000), [thumb]);
  const [range, setRange] = useState("12m");
  return (
    <div className="g22-frame" style={{ height: thumb ? 620 : 900 }}>
      <style>{G22_CSS}</style>
      <AppShell
        fill
        mainElement="div"
        breakpoint={720}
        banner={<Banner tone="info" sticky={false} title="Year-end reports are ready." dismissible>Download them from Reports.</Banner>}
        header={
          <HeaderNav
            logo={<Logo />}
            label="Site"
            links={[{ id: "dash", label: "Dashboard", href: "#", onClick: (e) => e.preventDefault() }, { id: "help", label: "Help", href: "#", onClick: (e) => e.preventDefault() }]}
            defaultValue="dash"
            actions={
              <>
                <button type="button" className="lk-hnav__iconbtn" aria-label="Notifications, 3 new">{I.bell}</button>
                <Avatar name="Maya Patel" />
              </>
            }
          />
        }
        sidebar={<SidebarNav sections={sidebarSections} value={nav} onValueChange={setNav} footer={({ collapsed }) => <AccountFooter collapsed={collapsed} />} />}
      >
        <div style={{ display: "grid", gap: 20 }}>
          <PageHeader
            title="Good morning, Maya"
            description="Here’s how the shop is doing."
            breadcrumbs={<Breadcrumbs items={[{ label: "Workspace", href: "#", onClick: (e) => e.preventDefault() }, { label: "Dashboard" }]} />}
            actions={<SegmentedControl size="sm" aria-label="Date range" value={range} onValueChange={setRange} options={[{ value: "30d", label: "30 days" }, { value: "12m", label: "12 months" }]} />}
          />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 14 }}>
            <StatCard label="Revenue" value={3297000} format={{ style: "currency", currency: "INR", notation: "compact" }} locale="en-IN" delta={12.4} trend={revenue} trendLabels={MONTHS} />
            <StatCard label="Orders" value={1284} format={{ maximumFractionDigits: 0 }} locale="en-IN" delta={4.1} trend={[80, 92, 88, 101, 110, 98, 120, 131, 126, 140, 151, 162]} />
            <StatCard label="Refund rate" value={0.031} format={{ style: "percent", maximumFractionDigits: 1 }} delta={-0.6} positiveIsGood={false} />
            <StatCard label="Avg. order" value={2568} format={{ style: "currency", currency: "INR", maximumFractionDigits: 0 }} locale="en-IN" delta={0} />
          </div>
          <Card headingLevel={2} title="Revenue and costs" description="Monthly, in rupees. June’s revenue is missing from the import.">
            <LineChart title="Revenue and costs by month" labels={MONTHS} series={[{ id: "rev", label: "Revenue", data: revenue }, { id: "cost", label: "Costs", data: costs }]} area formatValue={inr} locale="en-IN" height={240} />
          </Card>
          <section aria-labelledby="g22-recent">
            <SectionHeader title="Recent orders" headingId="g22-recent" />
            <DataTable caption="Recent orders" data={orders} columns={orderColumns} getRowId={(o) => o.id} getRowLabel={(o) => `${o.id}, ${o.customer}`} selectable pagination={10} pageSizeOptions={[10, 25, 50]} locale="en-IN" itemLabel="orders" defaultHiddenColumns={["city"]} defaultSort={{ column: "date", direction: "descending" }} rowActions={() => [{ label: "Open" }, { label: "Refund", destructive: true }]} />
          </section>
        </div>
      </AppShell>
    </div>
  );
}

/* Demo-only styles (frame, account button, search field). */
const G22_CSS = `
.g22-frame { width: 100%; border-radius: 16px; overflow: hidden; box-shadow: 0 0 0 0.5px color-mix(in srgb, var(--lk-text) 16%, transparent), 0 8px 30px rgba(0,0,0,.08); background: var(--lk-bg); }
.g22-account { all: unset; box-sizing: border-box; display: flex; align-items: center; gap: 10px; width: 100%; min-height: 44px; padding: 6px 8px; border-radius: 10px; cursor: pointer; font-family: var(--lk-font); color: var(--lk-text); }
.g22-account:hover { background: var(--lk-fill); }
.g22-account:focus-visible { outline: 3px solid var(--lk-focus); outline-offset: -1px; }
.g22-search { height: 30px; min-width: 180px; padding: 0 12px; border: 0; border-radius: 8px; background: var(--lk-fill); color: var(--lk-text); font: 14px var(--lk-font); }
.g22-search::placeholder { color: var(--lk-text-secondary); }
.g22-search:focus-visible { outline: 3px solid var(--lk-focus); outline-offset: 1px; }
@media (pointer: coarse) { .g22-search { height: 44px; } }
`;
