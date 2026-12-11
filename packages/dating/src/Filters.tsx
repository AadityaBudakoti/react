import { useId, type ReactNode } from "react";
import { BottomSheet, Button, RangeSlider, SegmentedControl, Slider, Switch, cx } from "@aadi-ui/react";
import { DatingIcon, type DatingIconName } from "./icons";
import { InterestChips, type InterestOption } from "./Badges";
import { formatHeight, spokenHeight, type DistanceUnit } from "./types";
import "./filters.css";

/* ================================================================== discovery filters */

export interface DiscoveryFilterValues {
  ages: [number, number];
  /** Maximum distance, in km (shown in the viewer's units). */
  distanceKm: number;
  /** Show people a little outside the age and distance range when you run out. */
  stretch: boolean;
  intents: string[];
  /** Height range in cm. */
  heightCm: [number, number];
  activeToday: boolean;
  newHere: boolean;
  verifiedOnly: boolean;
}

export type FilterKey = keyof DiscoveryFilterValues;

export const DEFAULT_FILTERS: DiscoveryFilterValues = {
  ages: [24, 34],
  distanceKm: 40,
  stretch: true,
  intents: [],
  heightCm: [140, 210],
  activeToday: false,
  newHere: false,
  verifiedOnly: false,
};

export interface DiscoveryFiltersProps {
  /** Whether it is shown (controlled). */
  open: boolean;
  /** Called with the new open state; `false` when it is dismissed (close button, Escape, backdrop). */
  onOpenChange: (o: boolean) => void;
  /** Current filters (controlled). */
  value: DiscoveryFilterValues;
  /** Called with the updated filters on every change. */
  onValueChange?: (v: DiscoveryFilterValues) => void;
  /**
   * Old name for `onValueChange`; still works.
   * @deprecated Use `onValueChange`.
   */
  onChange?: (v: DiscoveryFilterValues) => void;
  /** Distance and height units: "km" (metric) or "mi" (imperial). */
  units?: DistanceUnit;
  /** “Looking for” options. */
  intentOptions?: InterestOption[];
  /** Filters that need a plan: shown with a lock; tapping calls `onLocked`. */
  locked?: FilterKey[];
  /** Called with the new value. */
  onLockedPress?: (k: FilterKey) => void;
  /**
   * Old name for `onLockedPress`; still works.
   * @deprecated Use `onLockedPress`.
   */
  onLocked?: (k: FilterKey) => void;
  /** Plan name on locked rows ("Plus"). */
  planName?: string;
  /** Live count for the button ("Show 42 people"). */
  resultCount?: number;
  /** Render inside the nearest `[data-lks-bounds]` frame (a phone mock-up, a panel) instead of over the whole viewport. */
  contained?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Discovery preferences as an iOS-style grouped sheet: age range, maximum distance,
 * “a little outside” switch, what they're looking for, height, and quick toggles.
 * Filters behind a plan stay visible with a lock and open your upsell instead of
 * pretending to work. Changes apply as you go; the button shows the live count.
 */
export function DiscoveryFilters({ open, onOpenChange, value: v, onValueChange, onChange: onChangeDeprecated, units = "km", intentOptions = [], locked = [], onLockedPress, onLocked: onLockedDeprecated, planName = "Plus", resultCount, contained, className }: DiscoveryFiltersProps) {
  const onLocked = onLockedPress ?? onLockedDeprecated;
  const onChange = onValueChange ?? onChangeDeprecated ?? (() => {});
  const set = <K extends FilterKey>(k: K, x: DiscoveryFilterValues[K]) => onChange({ ...v, [k]: x });
  const mi = units === "mi";
  const maxD = mi ? 100 : 160;
  const shown = mi ? Math.round(v.distanceKm * 0.621371) : Math.round(v.distanceKm);
  const isLocked = (k: FilterKey) => locked.includes(k);
  const dirty = JSON.stringify(v) !== JSON.stringify(DEFAULT_FILTERS);
  return (
    <BottomSheet className={className} open={open} onOpenChange={onOpenChange} title="Dating preferences" detents={[0.92]} contained={contained}>
      <div className="lkd-filt">
        <Group title="Basics">
          <Row label="Age range" value={`${v.ages[0]}–${v.ages[1] >= 80 ? "80+" : v.ages[1]}`}>
            <RangeSlider label="Age" min={18} max={80} value={v.ages} onValueChange={(x) => set("ages", x)} accent="var(--lkd-like)" />
          </Row>
          <Row label="Maximum distance" value={`${shown >= maxD ? `${maxD}+` : shown} ${units}`}>
            <Slider
              aria-label="Maximum distance"
              min={1}
              max={maxD}
              value={Math.min(maxD, shown)}
              onValueChange={(x) => set("distanceKm", mi ? x / 0.621371 : x)}
              formatValue={(x) => (x >= maxD ? `${maxD} ${mi ? "miles" : "kilometres"} or more` : `${x} ${mi ? (x === 1 ? "mile" : "miles") : "kilometres"}`)}
            />
          </Row>
          <ToggleRow label="Show people a little outside these" hint="Only when you've seen everyone in range" checked={v.stretch} onChange={(x) => set("stretch", x)} />
        </Group>
        {intentOptions.length > 0 && (
          <Group title="Looking for">
            <div className="lkd-filt__chips">
              <InterestChips label="Looking for" showLabel={false} options={intentOptions} value={v.intents} onValueChange={(x) => set("intents", x)} />
            </div>
          </Group>
        )}
        <Group title="More filters">
          {isLocked("heightCm") ? (
            <LockedRow label="Height" icon="ruler" plan={planName} onPress={() => onLocked?.("heightCm")} />
          ) : (
            <Row label="Height" value={`${formatHeight(v.heightCm[0], units)}–${v.heightCm[1] >= 210 ? `${formatHeight(210, units)}+` : formatHeight(v.heightCm[1], units)}`}>
              <RangeSlider label="Height" min={140} max={210} value={v.heightCm} onValueChange={(x) => set("heightCm", x)} format={(x) => spokenHeight(x, units)} accent="var(--lkd-like)" />
            </Row>
          )}
          {isLocked("activeToday") ? <LockedRow label="Active today" icon="clock" plan={planName} onPress={() => onLocked?.("activeToday")} /> : <ToggleRow label="Active today" checked={v.activeToday} onChange={(x) => set("activeToday", x)} />}
          {isLocked("newHere") ? <LockedRow label="New here" icon="sparkle" plan={planName} onPress={() => onLocked?.("newHere")} /> : <ToggleRow label="New here" checked={v.newHere} onChange={(x) => set("newHere", x)} />}
          {isLocked("verifiedOnly") ? <LockedRow label="Verified only" icon="check" plan={planName} onPress={() => onLocked?.("verifiedOnly")} /> : <ToggleRow label="Verified only" hint="People who passed a selfie check" checked={v.verifiedOnly} onChange={(x) => set("verifiedOnly", x)} />}
        </Group>
        <div className="lkd-filt__foot">
          <button type="button" className="lkd-filt__reset" disabled={!dirty} onClick={() => onChange(DEFAULT_FILTERS)}>
            Reset
          </button>
          <Button variant="filled" size="lg" className="lkd-filt__apply" onClick={() => onOpenChange(false)}>
            {resultCount == null ? "Done" : resultCount === 0 ? "No one matches yet" : `Show ${resultCount} ${resultCount === 1 ? "person" : "people"}`}
          </Button>
        </div>
        <p className="lk-sr-only" role="status">
          {resultCount == null ? "" : `${resultCount} ${resultCount === 1 ? "person matches" : "people match"}`}
        </p>
      </div>
    </BottomSheet>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section className="lkd-filt__group" aria-labelledby={id}>
      <h3 className="lkd-filt__gh" id={id}>
        {title}
      </h3>
      <div className="lkd-filt__card">{children}</div>
    </section>
  );
}

function Row({ label, value, children }: { label: string; value: string; children: ReactNode }) {
  return (
    <div className="lkd-filt__row lkd-filt__row--stack">
      <div className="lkd-filt__rowhead">
        <span>{label}</span>
        <span className="lkd-filt__val" aria-hidden="true">
          {value}
        </span>
      </div>
      {children}
    </div>
  );
}

function ToggleRow({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  const id = useId();
  return (
    <div className="lkd-filt__row">
      <span className="lkd-filt__rowtext">
        <span id={id}>{label}</span>
        {hint && (
          <small id={`${id}-h`} className="lkd-filt__hint">
            {hint}
          </small>
        )}
      </span>
      <Switch checked={checked} onCheckedChange={onChange} aria-labelledby={id} aria-describedby={hint ? `${id}-h` : undefined} />
    </div>
  );
}

function LockedRow({ label, icon, plan, onPress }: { label: string; icon: DatingIconName; plan: string; onPress: () => void }) {
  const id = useId();
  return (
    <>
      <button type="button" className="lkd-filt__row lkd-filt__locked" onClick={onPress} aria-describedby={id}>
        <span className="lkd-filt__rowtext">
          <span>
            <DatingIcon name={icon} size={16} strokeWidth={2} />
            {label}
          </span>
        </span>
        <span className="lkd-filt__plan">
          <DatingIcon name="lockSmall" size={12} strokeWidth={2.6} />
          {plan}
        </span>
      </button>
      <span className="lk-sr-only" id={id}>
        Needs {plan}. Opens the plan details.
      </span>
    </>
  );
}

/* ================================================================== mode switch */

export interface DatingMode {
  id: string;
  label: string;
  /** Accent while this mode is on (CSS colour). */
  accent?: string;
}

export const DEFAULT_MODES: DatingMode[] = [
  { id: "date", label: "Date" },
  { id: "friends", label: "Friends", accent: "#0a7d5a" },
  { id: "network", label: "Network", accent: "#3a57c4" },
];

export interface ModeSwitchProps {
  /** Modes to offer. Default `DEFAULT_MODES`. */
  modes?: DatingMode[];
  /** Id of the current mode. */
  value: string;
  /** Called with the id of the mode the user picks. */
  onValueChange?: (id: string) => void;
  /**
   * Old name for `onValueChange`; still works.
   * @deprecated Use `onValueChange`.
   */
  onChange?: (id: string) => void;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Switch between dating, friends and networking (or your own modes). A segmented
 * control; the chosen mode's accent is exposed as `--lkd-mode` for the screen below.
 */
export function ModeSwitch({ modes = DEFAULT_MODES, value, onValueChange, onChange: onChangeDeprecated, className }: ModeSwitchProps) {
  const onChange = onValueChange ?? onChangeDeprecated ?? (() => {});
  const cur = modes.find((m) => m.id === value);
  return (
    <div className={cx("lkd-mode", className)} style={cur?.accent ? { ["--lkd-mode" as string]: cur.accent } : undefined}>
      <SegmentedControl aria-label="Mode" value={value} onValueChange={onChange} options={modes.map((m) => ({ value: m.id, label: m.label }))} size="sm" block />
    </div>
  );
}
