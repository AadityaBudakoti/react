import type { CSSProperties, ReactNode } from "react";
import type { Tone } from "@aadi-ui/core";
import { cx } from "../utils";
import { Button, type ButtonSize } from "../button/Button";
import { DropdownMenu, type MenuEntry } from "../primitives/Menu";
import { G, Glyph } from "./shared";
import "./actions.css";

export interface ButtonGroupProps {
  /** The buttons. Give them the same size and variant. */
  children: ReactNode;
  /** What the buttons act on, for screen readers ("Text alignment"). */
  "aria-label": string;
  /** Default "horizontal". */
  orientation?: "horizontal" | "vertical";
  /** Joined into one shape (default), or close together with a small gap. */
  attached?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** Buttons that belong together, joined into one shape with hairlines between them. */
export function ButtonGroup({ children, orientation = "horizontal", attached = true, className, style, ...rest }: ButtonGroupProps) {
  return (
    <div role="group" className={cx("lk-btngroup", className)} data-orientation={orientation} data-attached={attached || undefined} style={style} {...rest}>
      {children}
    </div>
  );
}

export interface SplitButtonProps {
  /** The main action's text. */
  children: ReactNode;
  /** Runs the main action. */
  onClick?: () => void;
  /** Other choices, same format as every menu in the kit. */
  items: MenuEntry[];
  /** Accessible name of the arrow. Default "More options". */
  menuLabel?: string;
  /** Default "filled". */
  variant?: "filled" | "tinted";
  /** Colour family. */
  tone?: Tone;
  /** Default "md". */
  size?: ButtonSize;
  /** Icon before the text. */
  leadingIcon?: ReactNode;
  /** The main action is running: it shows a spinner and the arrow is disabled. */
  loading?: boolean;
  disabled?: boolean;
  className?: string;
}

/** A main action with an arrow for its variations ("Save", "Save as…", "Save a copy"). */
export function SplitButton({ children, onClick, items, menuLabel = "More options", variant = "filled", tone, size = "md", leadingIcon, loading, disabled, className }: SplitButtonProps) {
  const same = { variant, tone, size, magnetic: false } as const;
  return (
    <div className={cx("lk-btngroup lk-split", className)} data-attached data-orientation="horizontal" data-variant={variant}>
      <Button {...same} onClick={onClick} loading={loading} disabled={disabled} leadingIcon={leadingIcon}>{children}</Button>
      <DropdownMenu items={items} align="end">
        <Button {...same} iconOnly aria-label={menuLabel} disabled={disabled || loading}><Glyph d={G.chevron} sw={2.4} /></Button>
      </DropdownMenu>
    </div>
  );
}

export interface ProviderButtonProps {
  /** Service name: the text reads "Continue with {provider}". */
  provider: string;
  /** The service's own mark. The kit ships none: use the one from the service's brand guidelines. */
  icon?: ReactNode;
  /** Full text, when "Continue with …" isn't right. */
  children?: ReactNode;
  onClick?: () => void;
  /** Shows a spinner in place of the mark. */
  loading?: boolean;
  /** Marks the service this person used last time. */
  lastUsed?: boolean;
  /** Text of that mark. Default "Last used". */
  lastUsedLabel?: string;
  disabled?: boolean;
  className?: string;
}

/** Full-width "Continue with …" button. The mark sits at the start, the text stays centred. */
export function ProviderButton({ provider, icon, children, onClick, loading, lastUsed, lastUsedLabel = "Last used", disabled, className }: ProviderButtonProps) {
  return (
    <button type="button" className={cx("lk-provider lk-focusable", className)} disabled={disabled} aria-busy={loading || undefined} aria-disabled={loading || undefined} onClick={() => !loading && onClick?.()}>
      <span className="lk-provider__mark" aria-hidden="true">{loading ? <span className="lk-act-spin" /> : icon}</span>
      <span className="lk-provider__text">{children ?? `Continue with ${provider}`}</span>
      <span className="lk-provider__end">{lastUsed && <span className="lk-provider__last">{lastUsedLabel}</span>}</span>
    </button>
  );
}
