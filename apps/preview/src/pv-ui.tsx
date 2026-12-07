import type { ReactNode } from "react";

export function Section({ id, title, note, badge, children }: { id: string; title: string; note: string; badge?: string; children: ReactNode }) {
  return (
    <section className="pv-section" aria-labelledby={id}>
      <header className="pv-section__head">
        <h2 id={id}>
          {title} {badge && <span className="pv-badge">{badge}</span>}
        </h2>
        <p>{note}</p>
      </header>
      {children}
    </section>
  );
}

export function Checks({ items }: { items: string[] }) {
  return (
    <details className="pv-checks">
      <summary>Edge cases handled ({items.length})</summary>
      <ul>{items.map((i) => <li key={i}>{i}</li>)}</ul>
    </details>
  );
}

