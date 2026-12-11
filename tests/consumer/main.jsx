import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import "./app.css";
import "@aadi-ui/react/styles.css";
import "@aadi-ui/editor/styles.css";
import { Button, Switch, Checkbox, Tabs, TabList, Tab, TabPanel, Dialog, ToastProvider, useToast, TooltipProvider, DropdownMenu, BarChart } from "@aadi-ui/react";
import { EditorToolbar, FontPicker, ColorWell, editorMenus, FindReplaceBar, Ruler, EquationEditor, TableGridPicker, findMatches, ShareDialog, ResponsiveToolbar, BottomSheet, CodeBlock, Icons } from "@aadi-ui/editor";
import "katex/dist/katex.min.css";
import "@aadi-ui/social/styles.css";
import { PostCard, ChatList, TabBar } from "@aadi-ui/social";
import { MenuBar } from "@aadi-ui/react";
import { Menubar as RM } from "radix-ui";
function Raw(){return <RM.Root>{["X","Y"].map(l=><RM.Menu key={l}><RM.Trigger>{l}</RM.Trigger><RM.Portal><RM.Content className="lk-menu lk-glass"><RM.Item className="lk-menu__item">{l}1</RM.Item><RM.Item>{l}2</RM.Item></RM.Content></RM.Portal></RM.Menu>)}</RM.Root>}

function App() {
  const [open, setOpen] = useState(false);
  const [font, setFont] = useState("Arial");
  const [c, setC] = useState("#ff3b30");
  const { toast } = useToast();
  const [q, setQ] = useState("lib");
  const [ind, setInd] = useState({ firstLine: 0, left: 0, right: 0 });
  const [tabs, setTabs] = useState([]);
  const [tex, setTex] = useState("x^2");
  const text = "lib tools, lib styles, LIB";
  const r = findMatches(text, q, {});
  const [shareOpen, setShareOpen] = useState(false);
  const [sheet, setSheet] = useState(false);
  return (
    <div className="p-8 space-y-4">
      <MenuBar menus={editorMenus(() => {})} />
      <MenuBar menus={[{label:"A",items:[{label:"a1"},{label:"a2"}]},{label:"B",items:[{label:"b1"}]}]} />
      <Raw />
      <h1 className="text-2xl font-bold">Consumer app (Tailwind v4)</h1>
      <div className="flex gap-3">
        <Button id="plain-btn">Library button</Button>
        <Button id="tw-btn" className="bg-red-500">Tailwind override</Button>
        <DropdownMenu items={[{ label: "One", shortcut: "Mod+1" }, { label: "Two" }]}><Button id="menu-btn" variant="tinted">Menu</Button></DropdownMenu>
        <Button id="dlg-btn" variant="plain" onClick={() => setOpen(true)}>Dialog</Button>
        <Button id="toast-btn" variant="plain" onClick={() => toast({ title: "Hello" })}>Toast</Button>
      </div>
      <Switch id="sw">Switch</Switch>
      <Checkbox>Checkbox</Checkbox>
      <Tabs defaultValue="a"><TabList aria-label="t"><Tab value="a">A</Tab><Tab value="b">B</Tab></TabList><TabPanel value="a">Panel A</TabPanel><TabPanel value="b">Panel B</TabPanel></Tabs>
      <FontPicker value={font} onValueChange={setFont} />
      <ColorWell label="Colour" value={c} onValueChange={setC} />
      <EditorToolbar onCommand={() => {}} />
      <FindReplaceBar open onClose={() => {}} query={q} onQueryChange={setQ} options={{}} onOptionsChange={() => {}} count={r.ok ? r.matches.length : 0} current={0} onNext={() => {}} onPrevious={() => {}} />
      <div style={{ paddingLeft: 40 }}><Ruler pageWidth={700} marginLeft={60} marginRight={60} indents={ind} onIndentsChange={setInd} tabs={tabs} onTabsChange={setTabs} unit="in" /></div>
      <p id="ind-out">{ind.left}</p>
      <div id="eq"><EquationEditor value={tex} onValueChange={setTex} onInsert={() => {}} onCancel={() => {}} /></div>
      <TableGridPicker onPick={(s) => toast({ title: `${s.rows}x${s.cols}` })} />
      <Button id="share-btn" onClick={() => setShareOpen(true)}>Share</Button>
      <Button id="sheet-btn" variant="plain" onClick={() => setSheet(true)}>Sheet</Button>
      <ShareDialog open={shareOpen} onOpenChange={setShareOpen} documentName="Doc" members={[{ person: { id: "1", name: "Me", email: "me@x.com" }, role: "owner" }]} currentUserId="1" onInvite={() => {}} onRoleChange={() => {}} onRemove={() => {}} linkAccess="restricted" onLinkAccessChange={() => {}} linkRole="viewer" onLinkRoleChange={() => {}} link="https://x.com/d" />
      <BottomSheet open={sheet} onOpenChange={setSheet} title="Format"><p>Sheet body</p></BottomSheet>
      <div id="resp" style={{ width: 200 }}><ResponsiveToolbar aria-label="Resp" items={["bold","italic","underline","strike","listBullet","table","link","comment"].map((k) => ({ id: k, label: k, icon: (Icons[k] ? Icons[k]() : null), onSelect: () => {} }))} /></div>
      <CodeBlock code={"a\nb"} language="javascript" />
      <BarChart title="t" data={[{ label: "a", value: 3 }, { label: "b", value: 5 }]} />
      <div id="social" style={{ width: 390, position: "relative" }}>
        <PostCard now={0} post={{ id: "p", author: { id: "a", name: "Ana B", handle: "ana", verified: true, color: "#0a84ff" }, time: 0, text: "hello #world", media: [{ id: "m", alt: "m", background: "linear-gradient(#f6d365,#fda085)" }, { id: "n", alt: "n", background: "#a1c4fd" }], likes: 41, liked: false, saved: false, comments: 2 }} onComment={() => {}} />
        <ChatList now={0} chats={[{ id: "c", person: { id: "a", name: "Ana B" }, last: "see you", time: 0, unread: 2 }]} onOpen={() => {}} onAction={() => {}} />
      </div>
      <Dialog open={open} onOpenChange={setOpen} title="Hi" footer={<Button onClick={() => setOpen(false)}>OK</Button>} />
    </div>
  );
}
createRoot(document.getElementById("root")).render(<TooltipProvider><ToastProvider><App /></ToastProvider></TooltipProvider>);
