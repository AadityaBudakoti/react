import { useId, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { SegmentedControl, useReducedMotion, cx } from "@aadi-ui/react";
import "./inspector.css";

export interface InspectorProps<T extends string> {
  /** Tabs across the top, like Pages' Style / Text / Arrange. */
  tabs: Array<{ value: T; label: string }>;
  /** Selected tab (controlled). */
  tab: T;
  /** Called with the tab the user picks. */
  onTabChange: (t: T) => void;
  /** Sections for the selected tab. */
  children: ReactNode;
  /** Names the sidebar landmark. */
  label?: string;
  /** Extra class on the root element. */
  className?: string;
}

/** Right-hand formatting sidebar. */
export function Inspector<T extends string>({ tabs, tab, onTabChange, children, label = "Format", className }: InspectorProps<T>) {
  const reduced = useReducedMotion();
  return (
    <aside className={cx("lk-inspector", className)} aria-label={label}>
      <div className="lk-inspector__tabs">
        <SegmentedControl value={tab} onValueChange={onTabChange} options={tabs} aria-label={`${label} sections`} block size="sm" />
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={tab}
          className="lk-inspector__body"
          initial={reduced ? false : { opacity: 0, x: 6 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, x: -6 }}
          transition={{ duration: 0.14 }}
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </aside>
  );
}

export interface InspectorSectionProps {
  /** Section heading (the disclosure button). */
  title: string;
  /** Rows in the section. */
  children: ReactNode;
  /** Initial open state when uncontrolled. */
  defaultOpen?: boolean;
  /** Optional control on the right of the header (e.g. a style menu). */
  accessory?: ReactNode;
  /** Extra class on the root element. */
  className?: string;
}

/** Collapsible group. The disclosure triangle rotates; content height animates. */
export function InspectorSection({ title, children, defaultOpen = true, accessory, className }: InspectorSectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  const reduced = useReducedMotion();
  const id = useId();
  return (
    <section className={cx("lk-insp-section", className)}>
      <div className="lk-insp-section__head">
        <button type="button" className="lk-insp-section__toggle lk-focusable" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          <svg className="lk-insp-section__tri" data-open={open || undefined} viewBox="0 0 10 10" aria-hidden="true">
            <path d="M3 2l4 3-4 3z" fill="currentColor" />
          </svg>
          {title}
        </button>
        {accessory}
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={id}
            className="lk-insp-section__clip"
            initial={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={reduced ? { opacity: 1 } : { height: "auto", opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.22, ease: [0.25, 0.1, 0.25, 1] }}
          >
            <div className="lk-insp-section__body">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

export interface InspectorRowProps {
  /** Row label; names the controls in the row. */
  label: string;
  /** The row's controls. */
  children: ReactNode;
  /** Extra class on the root element. */
  className?: string;
}

/** Label + control on one line. Groups the label with the control for screen readers. */
export function InspectorRow({ label, children, className }: InspectorRowProps) {
  const id = useId();
  return (
    <div className={cx("lk-insp-row", className)} role="group" aria-labelledby={id}>
      <span id={id} className="lk-insp-row__label">{label}</span>
      <div className="lk-insp-row__control">{children}</div>
    </div>
  );
}
