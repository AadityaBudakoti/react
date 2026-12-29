/** Gallery demos for the special-purpose buttons (batch 8b). */
import { useEffect, useRef, useState } from "react";
import { Button, ButtonGroup, DownloadButton, FloatingActions, HoldButton, PeelReveal, ProviderButton, ScrollToTop, SlideToConfirm, SplitButton, StatusButton, Switch, ThemeToggle, VoiceButton, useToast, type ThemeChoice } from "@aadi-ui/react";
import { AlertIcon, DocIcon, FolderPlusIcon, ImageIcon, KeyIcon, MailIcon, MinusIcon, PlusIcon, TrashIcon, UploadIcon } from "@aadi-ui/icons";
import type { DemoProps } from "../types";
import "./batch8.css";

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function HoldButtonDemo({ thumb }: DemoProps) {
  const [gone, setGone] = useState(false);
  return (
    <div className="b8-col">
      {gone && !thumb ? <Button variant="tinted" onClick={() => setGone(false)}>Project deleted. Bring it back</Button> : <HoldButton icon={<TrashIcon />} onConfirm={() => setGone(true)}>Delete project</HoldButton>}
      <HoldButton tone="green" size="md" duration={800} onConfirm={() => {}}>Mark as resolved</HoldButton>
    </div>
  );
}

export function SlideDemo() {
  const [fail, setFail] = useState(false);
  return (
    <div className="b8-col" style={{ width: 320 }}>
      <SlideToConfirm label="Slide to pay ₹1,240" doneLabel="Paid" resetAfter={2200} onConfirm={async () => { await wait(1100); if (fail) throw new Error("declined"); }} />
      <SlideToConfirm label="Slide for help" tone="red" doneLabel="Help is on the way" icon={<AlertIcon />} resetAfter={2200} onConfirm={() => {}} />
      <Switch checked={fail} onCheckedChange={setFail}>Make the payment fail</Switch>
    </div>
  );
}

export function SplitButtonDemo() {
  const { toast } = useToast();
  const [align, setAlign] = useState("day");
  const say = (title: string) => () => toast({ title });
  return (
    <div className="b8-col">
      <div className="b8-row">
        <SplitButton onClick={say("Published")} items={[{ label: "Schedule…", onSelect: say("Schedule") }, { label: "Save as draft", shortcut: "Mod+S", onSelect: say("Saved as draft") }, { type: "separator" }, { label: "Discard", destructive: true, onSelect: say("Discarded") }]}>Publish</SplitButton>
        <SplitButton variant="tinted" onClick={say("Exported PDF")} leadingIcon={<DocIcon />} items={[{ label: "Export as Word" }, { label: "Export as Markdown" }]}>Export PDF</SplitButton>
      </div>
      <ButtonGroup aria-label="Range">
        {["day", "week", "month"].map((v) => <Button key={v} variant={align === v ? "filled" : "tinted"} magnetic={false} aria-pressed={align === v} onClick={() => setAlign(v)}>{v[0]!.toUpperCase() + v.slice(1)}</Button>)}
      </ButtonGroup>
      <ButtonGroup aria-label="Zoom">
        <Button variant="tinted" tone="gray" magnetic={false} iconOnly aria-label="Zoom out"><MinusIcon /></Button>
        <Button variant="tinted" tone="gray" magnetic={false}>100%</Button>
        <Button variant="tinted" tone="gray" magnetic={false} iconOnly aria-label="Zoom in"><PlusIcon /></Button>
      </ButtonGroup>
    </div>
  );
}

export function StatusButtonDemo({ thumb }: DemoProps) {
  if (thumb) return <div className="b8-col"><StatusButton size="lg">Save changes</StatusButton><div className="b8-row"><StatusButton status="loading">Save</StatusButton><StatusButton status="success" successLabel="Saved">Save</StatusButton></div></div>;
  return (
    <div className="b8-col">
      <StatusButton size="lg" loadingLabel="Saving…" successLabel="Saved" onAction={() => wait(1300)}>Save changes</StatusButton>
      <StatusButton size="lg" icon={<UploadIcon />} loadingLabel="Sending…" errorLabel="Couldn’t send. Try again" onAction={() => wait(1100).then(() => Promise.reject(new Error("offline")))}>Send report</StatusButton>
    </div>
  );
}

export function DownloadButtonDemo({ thumb }: DemoProps) {
  const [p, setP] = useState<number | null>(thumb ? 0.62 : null);
  const [done, setDone] = useState(false);
  const running = p !== null && !done && !thumb;
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setP((v) => (v === null ? v : v + 0.03 + (v < 0.5 ? 0.02 : 0))), 120);
    return () => clearInterval(t);
  }, [running]);
  useEffect(() => { if (!thumb && p !== null && p >= 1) setDone(true); }, [p, thumb]);
  return (
    <div className="b8-col">
      <DownloadButton size="lg" detail="4.2 MB" progress={p} done={done} onStart={() => setP(0)} onCancel={() => setP(null)} onOpen={() => { setDone(false); setP(null); }}>Download</DownloadButton>
      <div className="b8-row"><DownloadButton /><DownloadButton progress={0.35} /><DownloadButton done /></div>
    </div>
  );
}

export function FloatingActionsDemo({ thumb }: DemoProps) {
  const { toast } = useToast();
  return (
    <div className="b8-phone">
      {["Meeting notes", "Trip budget", "Reading list", "Garden plan"].map((t, i) => <div key={t} className="b8-phone__row"><b>{t}</b><span>{["Today", "Yesterday", "Monday", "12 December"][i]}</span></div>)}
      <FloatingActions position="absolute" label="Create" defaultOpen={thumb} actions={[
        { id: "note", label: "New note", icon: <DocIcon />, onSelect: () => toast({ title: "New note" }) },
        { id: "folder", label: "New folder", icon: <FolderPlusIcon />, onSelect: () => toast({ title: "New folder" }) },
        { id: "photo", label: "Add photo", icon: <ImageIcon />, tone: "green", onSelect: () => toast({ title: "Add photo" }) },
      ]} />
    </div>
  );
}

export function ScrollToTopDemo() {
  const box = useRef<HTMLDivElement>(null);
  return (
    <div style={{ position: "relative", width: "100%", maxWidth: 520 }}>
      <div ref={box} className="b8-reader" tabIndex={0} role="region" aria-label="Article">
        <h3>The river road</h3>
        {Array.from({ length: 9 }, (_, i) => <p key={i}>The road follows the river for most of the morning, crossing it twice on narrow bridges. Tea stalls open early here, and by eight the first buses are already climbing towards the pass with their windows down.</p>)}
      </div>
      <ScrollToTop target={box} threshold={120} position="absolute" />
    </div>
  );
}

export function ThemeToggleDemo() {
  const [v, setV] = useState<ThemeChoice>("light");
  const [w, setW] = useState<ThemeChoice>("system");
  return (
    <div className="b8-col">
      <div className="b8-theme" data-lk-theme={v === "dark" ? "dark" : "light"}><ThemeToggle value={v} onValueChange={setV} /><span>{v === "dark" ? "Dark" : "Light"}</span></div>
      <ThemeToggle variant="segmented" value={w} onValueChange={setW} reveal={false} />
    </div>
  );
}

export function ProviderButtonDemo() {
  const [busy, setBusy] = useState(false);
  return (
    <div className="b8-col" style={{ width: 320, gap: 10 }}>
      <ProviderButton provider="Lotus ID" icon={<svg viewBox="0 0 24 24" fill="#0a84ff"><path d="M12 4c2.5 2.6 3.6 5.3 3.6 8S14.5 17.4 12 20c-2.5-2.6-3.6-5.3-3.6-8S9.5 6.6 12 4zM5 9c1.7.400 2.7 1.1 3 2.3-.3 2 .2 4.2 1.7 6.4C6.5 16.8 4.3 13.7 5 9zm14 0c-1.7.400-2.7 1.1-3 2.3.300 2-.2 4.2-1.7 6.4 3.2-.9 5.4-4 4.7-8.7z" /></svg>} lastUsed loading={busy} onClick={() => { setBusy(true); setTimeout(() => setBusy(false), 1500); }} />
      <ProviderButton provider="Campus" icon={<svg viewBox="0 0 24 24"><path d="M12 4 22 9l-10 5L2 9z" fill="#ff9500" /><path d="M6 12.5v4c3.5 2.7 8.5 2.7 12 0v-4l-6 3z" fill="#ffc266" /></svg>} />
      <ProviderButton provider="passkey" icon={<KeyIcon />}>Sign in with a passkey</ProviderButton>
      <ProviderButton provider="email" icon={<MailIcon />} />
    </div>
  );
}

export function VoiceButtonDemo({ thumb }: DemoProps) {
  const [on, setOn] = useState(!!thumb);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [level, setLevel] = useState<number | undefined>(thumb ? 0.6 : undefined);
  const [msg, setMsg] = useState("Tap and speak. Sound stays in this tab.");
  // Without a microphone the demo plays a made-up voice, so the motion can still be seen.
  useEffect(() => {
    if (!on || stream || thumb || level === undefined) return;
    const t = setInterval(() => setLevel(Math.max(0, Math.sin(Date.now() / 210) * 0.4 + Math.random() * 0.5)), 90);
    return () => clearInterval(t);
  }, [on, stream, thumb, level]);
  const change = async (next: boolean) => {
    setOn(next);
    if (!next) { stream?.getTracks().forEach((t) => t.stop()); setStream(null); setLevel(undefined); setMsg("Tap and speak. Sound stays in this tab."); return; }
    try { setStream(await navigator.mediaDevices.getUserMedia({ audio: true })); setMsg("Listening…"); }
    catch { setLevel(0.3); setMsg("No microphone, so this is a made-up voice."); }
  };
  return <div className="b8-col"><VoiceButton pressed={on} onPressedChange={change} stream={stream} level={level} size={84} /><p className="b8-muted" role="status">{thumb ? "Listening…" : msg}</p></div>;
}

export function PeelDemo({ thumb }: DemoProps) {
  const [open, setOpen] = useState(false);
  return (
    <div className="b8-col">
      <PeelReveal open={open} onOpenChange={setOpen} curl={thumb ? 90 : 38} label="Peel to see your coupon" style={{ width: 320, height: 180 }} content={<div className="b8-coupon"><small>Your code</small><b>PAHADI20</b><span>20% off your next order</span></div>}>
        <div className="b8-cover"><b>A little thank you</b><span>Peel the corner</span></div>
      </PeelReveal>
      {!thumb && <Button size="sm" variant="plain" disabled={!open} onClick={() => setOpen(false)}>Put it back</Button>}
    </div>
  );
}

