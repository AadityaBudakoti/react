import type { ReactNode } from "react";
import { cx } from "@aadi-ui/react";
import { Actions, type LandingAction } from "./shared";
import "./landing.css";

export interface SiteFooterProps {
  /** Your name or logo. */
  brand: ReactNode;
  /** A line about you, or an address. */
  text?: ReactNode;
  columns?: { title: string; links: { label: string; href: string; newTab?: boolean }[] }[];
  /** Icons or links to other places. Give each a name. */
  social?: { label: string; href: string; icon: ReactNode }[];
  /** Last line: who owns it, registration numbers. */
  legal?: ReactNode;
  /** Links on the last line (Privacy, Terms). */
  legalLinks?: { label: string; href: string }[];
  /** Anything beside the brand, such as a language switch or sign-up form. */
  children?: ReactNode;
  action?: LandingAction;
  /** Accessible name of the links. Default "Footer". */
  label?: string;
  className?: string;
}
/** The end of the page: where else to go, how to reach you, and the small print. */
export function SiteFooter({ brand, text, columns = [], social = [], legal, legalLinks = [], children, action, label = "Footer", className }: SiteFooterProps) {
  const link = (l: { label: string; href: string; newTab?: boolean }) => <a href={l.href} {...(l.newTab ? { target: "_blank", rel: "noopener noreferrer" } : null)}>{l.label}{l.newTab && <span className="lk-sr-only"> (opens in a new tab)</span>}</a>;
  return (
    <footer className={cx("lkl-footer", className)}>
      <div className="lkl-footer__top">
        <div className="lkl-footer__brand"><div>{brand}</div>{text && <div className="lkl-footer__text">{text}</div>}{action && <Actions actions={[action]} />}{children}</div>
        {columns.length > 0 && <nav aria-label={label}>{columns.map((c) => <div key={c.title}><h2>{c.title}</h2><ul>{c.links.map((l) => <li key={l.href + l.label}>{link(l)}</li>)}</ul></div>)}</nav>}
      </div>
      {(legal || legalLinks.length > 0 || social.length > 0) && <div className="lkl-footer__end">{legal && <p>{legal}</p>}{legalLinks.length > 0 && <ul>{legalLinks.map((l) => <li key={l.label}>{link(l)}</li>)}</ul>}{social.length > 0 && <ul className="lkl-footer__social">{social.map((x) => <li key={x.label}><a href={x.href} aria-label={x.label} target="_blank" rel="noopener noreferrer">{x.icon}</a></li>)}</ul>}</div>}
    </footer>
  );
}
