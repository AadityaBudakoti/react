/** Gallery demos for @aadi-ui/icons (batch 8a). */
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { SearchInput, SegmentedControl, useToast } from "@aadi-ui/react";
import { AnimatedIcon, Icon, animatedIconNames, iconCatalog, iconGroups, icon, type AnimatedIconName, type IconName, type IconVariant, type IconWeight } from "@aadi-ui/icons";
import type { DemoProps } from "../types";
import "./batch8.css";

const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);

export function IconBrowserDemo({ thumb }: DemoProps) {
  const [q, setQ] = useState("");
  const [variant, setVariant] = useState<IconVariant>("outline");
  const [weight, setWeight] = useState<IconWeight>("regular");
  const { toast } = useToast();
  const query = useDeferredValue(q.trim().toLowerCase());
  const groups = useMemo(() => iconGroups.map((g) => ({ ...g, list: iconCatalog.filter((i) => i.group === g.id && (!query || `${i.name} ${i.keywords} ${g.label}`.toLowerCase().includes(query))) })).filter((g) => g.list.length), [query]);
  if (thumb) return <div className="b8-iconthumb">{(["bell", "rupee", "autoRickshaw", "heart", "map", "ballot", "pill", "camera", "plane", "diya", "wifi", "robot", "cloudSun", "gift", "megaphone", "folder", "plant", "waterTap"] as IconName[]).map((n, i) => <Icon key={n} name={n} size={30} variant={i % 3 === 1 ? "duotone" : "outline"} />)}</div>;
  const copy = (name: string) => {
    const text = `import { ${cap(name)}Icon } from "@aadi-ui/icons";`;
    navigator.clipboard?.writeText(text).then(() => toast({ title: `Copied ${cap(name)}Icon`, kind: "success" }), () => toast({ title: text }));
  };
  const total = groups.reduce((n, g) => n + g.list.length, 0);
  return (
    <div className="b8-icons">
      <div className="b8-icons__bar">
        <SearchInput shortcut={null} value={q} onValueChange={setQ} aria-label="Search icons" placeholder="Try “water” or “vote”" />
        <SegmentedControl aria-label="Style" value={variant} onValueChange={setVariant} options={[{ value: "outline", label: "Outline" }, { value: "duotone", label: "Duotone" }, { value: "filled", label: "Filled" }]} />
        <SegmentedControl aria-label="Weight" value={weight} onValueChange={setWeight} options={[{ value: "light", label: "Light" }, { value: "regular", label: "Regular" }, { value: "bold", label: "Bold" }]} />
      </div>
      <p className="lk-sr-only" role="status">{query ? `${total} icons match` : ""}</p>
      {groups.map((g) => (
        <section key={g.id} aria-label={g.label}>
          <h3>{g.label} <span>{g.list.length}</span></h3>
          <ul>{g.list.map((i) => <li key={i.name}><button type="button" className="lk-focusable" onClick={() => copy(i.name)} aria-label={`Copy import for ${i.name}`}><Icon name={i.name} variant={variant} weight={weight} /><span>{i.name}</span></button></li>)}</ul>
        </section>
      ))}
      {!total && <p className="b8-muted">No icon matches “{q}”. Try a plainer word, or draw your own with <code>icon()</code>.</p>}
    </div>
  );
}

const CivicMark = icon("civicMark", { g: "civic", o: "M12 3.5 19.5 7v5c0 4.5-3 7.3-7.5 8.5C7.5 19.3 4.5 16.5 4.5 12V7zM8 12h2.5l1.5-3 1.5 6 1.2-3H16" });

export function IconStylesDemo() {
  const names: IconName[] = ["bell", "home", "rupeeCircle", "bus", "heartPulse"];
  return (
    <div className="b8-istyles">
      <table>
        <thead><tr><td />{["Light", "Regular", "Bold", "Duotone", "Filled"].map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>
          {names.map((n) => (
            <tr key={n}><th scope="row">{n}</th>
              <td><Icon name={n} size={28} weight="light" /></td><td><Icon name={n} size={28} /></td><td><Icon name={n} size={28} weight="bold" /></td><td><Icon name={n} size={28} variant="duotone" style={{ color: "var(--lk-blue)" }} /></td><td><Icon name={n} size={28} variant="filled" /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="b8-muted"><CivicMark size="1.3em" style={{ verticalAlign: "-0.25em" }} /> Your own drawing, made with <code>icon()</code>, takes the same props and scales with text.</p>
    </div>
  );
}

const LABEL: Record<AnimatedIconName, string> = { menuClose: "Menu", plusClose: "Add", playPause: "Play", copyCheck: "Copy", downloadDone: "Download", sunMoon: "Dark mode", heart: "Like", bell: "Notify", mute: "Mute", lock: "Lock", eye: "Hide", trash: "Delete", chevron: "Expand", refresh: "Refresh", check: "Complete" };
export function AnimatedIconsDemo({ thumb }: DemoProps) {
  const [on, setOn] = useState<Partial<Record<AnimatedIconName, boolean>>>(thumb ? { heart: true, sunMoon: true, copyCheck: true, lock: true } : {});
  // Actions that finish by themselves go back after a moment.
  useEffect(() => {
    if (thumb || !on.copyCheck) return;
    const t = setTimeout(() => setOn((o) => ({ ...o, copyCheck: false })), 1600);
    return () => clearTimeout(t);
  }, [on.copyCheck, thumb]);
  return (
    <div className="b8-anim">
      {animatedIconNames.map((n) => (
        <button key={n} type="button" className="lk-focusable" aria-pressed={!!on[n]} onClick={() => setOn((o) => ({ ...o, [n]: !o[n] }))}>
          <AnimatedIcon name={n} on={on[n]} size={28} />
          <span>{LABEL[n]}</span>
        </button>
      ))}
    </div>
  );
}
