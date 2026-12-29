import { useState, type MouseEvent, type ReactNode } from "react";
import { cx } from "@aadi-ui/react";
import { ChevronRightIcon } from "@aadi-ui/icons";

/** Heading level, so the page keeps one h1 and an unbroken outline. */
export type Level = 1 | 2 | 3 | 4;
export interface LandingAction {
  /** What happens when it's pressed ("Start a free trial"). */
  label: string;
  /** Address. Without one it's a button. */
  href?: string;
  onClick?: (e: MouseEvent) => void;
  /** Open in a new tab. */
  newTab?: boolean;
}
export interface LandingImage {
  src: string;
  /** What it shows. "" when it's only decoration. */
  alt: string;
  /** Width and height in px, so nothing jumps while it loads. */
  width?: number;
  height?: number;
}

/** One action as a link or a button: filled, tinted or plain. */
export function ActionLink({ action: a, look = "filled", size = "lg", className }: { action: LandingAction; look?: "filled" | "tinted" | "plain"; size?: "md" | "lg"; className?: string }) {
  const cls = cx("lkl-btn", className), inner = <>{a.label}{look === "plain" && <ChevronRightIcon size={15} weight="bold" />}</>;
  return a.href !== undefined ? <a className={cls} data-look={look} data-size={size} href={a.href} onClick={a.onClick} {...(a.newTab ? { target: "_blank", rel: "noopener noreferrer" } : null)}>{inner}{a.newTab && <span className="lk-sr-only"> (opens in a new tab)</span>}</a> : <button type="button" className={cls} data-look={look} data-size={size} onClick={a.onClick}>{inner}</button>;
}
/** Up to two actions: the main one filled, the second quieter. */
export function Actions({ actions, center }: { actions?: LandingAction[]; center?: boolean }) {
  if (!actions?.length) return null;
  return <div className="lkl-actions" data-center={center || undefined}>{actions.map((a, i) => <ActionLink key={a.label} action={a} look={i === 0 ? "filled" : i === 1 ? "tinted" : "plain"} />)}</div>;
}
/** A picture that turns into a plain panel with its description when it can't load. */
export function Pic({ image, eager, className }: { image: LandingImage; eager?: boolean; className?: string }) {
  const [bad, setBad] = useState(false);
  if (bad || !image.src) return <span className={cx("lkl-pic lkl-pic--none", className)} role={image.alt ? "img" : undefined} aria-label={image.alt || undefined}><span aria-hidden="true">{image.alt}</span></span>;
  return <img className={cx("lkl-pic", className)} src={image.src} alt={image.alt} width={image.width} height={image.height} loading={eager ? "eager" : "lazy"} decoding="async" onError={() => setBad(true)} />;
}
export function Heading({ level, children, ...rest }: { level: Level; children: ReactNode; className?: string; id?: string }) {
  const T = `h${level}` as "h1";
  return <T {...rest}>{children}</T>;
}
/** First letters of the first and last word, keeping vowel signs with their letter. */
export const initials = (n: string) => { const w = n.trim().split(/\s+/).filter(Boolean), f = (x?: string) => x?.match(/^\P{M}\p{M}*/u)?.[0]?.toLocaleUpperCase() ?? ""; return f(w[0]) + (w.length > 1 ? f(w[w.length - 1]) : ""); };
