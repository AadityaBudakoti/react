import type { ReactNode, SVGProps } from "react";

/**
 * Line icons drawn on a 20×20 grid with 1.6px rounded strokes, to sit next to
 * system text the way SF Symbols do. Decorative: always pair with a text label.
 */
const make = (body: ReactNode, filled = false) =>
  function Icon(props: SVGProps<SVGSVGElement>) {
    return (
      <svg
        viewBox="0 0 20 20"
        fill={filled ? "currentColor" : "none"}
        stroke={filled ? "none" : "currentColor"}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
        {...props}
      >
        {body}
      </svg>
    );
  };

export const Icons = {
  bold: make(<path d="M6 4h5a3 3 0 0 1 0 6H6zM6 10h6a3 3 0 0 1 0 6H6z" strokeWidth="2" />),
  italic: make(<path d="M12 4H8.5M11.5 16H8M11 4 9 16" />),
  underline: make(<path d="M6 3.5v6a4 4 0 0 0 8 0v-6M5 17h10" />),
  strike: make(<path d="M4 10h12M13.5 6.5C13 5 11.7 4 10 4 8 4 6.5 5.2 6.5 6.8c0 1 .6 1.8 1.7 2.4M7 13.5c.5 1.5 1.8 2.5 3.6 2.5 2.1 0 3.6-1.2 3.6-2.8 0-.5-.1-.9-.4-1.2" />),
  superscript: make(<path d="M3.5 6l6 8M9.5 6l-6 8M13.5 5.5a1.5 1.5 0 0 1 3 .2c0 1.3-3 2.2-3 3.8h3" />),
  subscript: make(<path d="M3.5 5l6 8M9.5 5l-6 8M13.5 12.5a1.5 1.5 0 0 1 3 .2c0 1.3-3 2.2-3 3.8h3" />),
  alignLeft: make(<path d="M3.5 5h13M3.5 8.3h8.5M3.5 11.7h13M3.5 15h8.5" />),
  alignCenter: make(<path d="M3.5 5h13M5.8 8.3h8.4M3.5 11.7h13M5.8 15h8.4" />),
  alignRight: make(<path d="M3.5 5h13M8 8.3h8.5M3.5 11.7h13M8 15h8.5" />),
  alignJustify: make(<path d="M3.5 5h13M3.5 8.3h13M3.5 11.7h13M3.5 15h13" />),
  listBullet: make(<><circle cx="4.5" cy="6" r="1" fill="currentColor" stroke="none" /><circle cx="4.5" cy="10" r="1" fill="currentColor" stroke="none" /><circle cx="4.5" cy="14" r="1" fill="currentColor" stroke="none" /><path d="M8 6h8.5M8 10h8.5M8 14h8.5" /></>),
  listNumber: make(<><path d="M8 6h8.5M8 10h8.5M8 14h8.5" /><path d="M3.5 4.5 4.5 4v3.5M3.3 9.2c.3-.5 1.6-.6 1.6.3 0 .7-1.6 1.2-1.6 1.9h1.7M3.3 12.6h1.6l-.8 1 .1 0c.6 0 .9.4.8.9-.1.6-1.2.8-1.7.3" strokeWidth="1.2" /></>),
  checklist: make(<path d="M3.5 5.5l1.2 1.2 2-2.2M3.5 12.5l1.2 1.2 2-2.2M9.5 6h7M9.5 13h7" />),
  indent: make(<path d="M3.5 4.5h13M9 8.2h7.5M9 11.8h7.5M3.5 15.5h13M3.5 8l2.5 2-2.5 2" />),
  outdent: make(<path d="M3.5 4.5h13M9 8.2h7.5M9 11.8h7.5M3.5 15.5h13M6 8l-2.5 2L6 12" />),
  table: make(<><rect x="3" y="4" width="14" height="12" rx="2" /><path d="M3 8h14M3 12h14M8 4v12M12.5 4v12" /></>),
  chart: make(<path d="M4 16V9.5M8 16V5M12 16v-4.5M16 16V7.5" strokeWidth="2.2" />),
  text: make(<><rect x="3" y="3.5" width="14" height="13" rx="2.5" /><path d="M7 7.5h6M10 7.5v6" /></>),
  shape: make(<><circle cx="7.5" cy="8" r="4" /><rect x="9.5" y="9.5" width="7" height="7" rx="1.5" /></>),
  media: make(<><rect x="3" y="4" width="14" height="12" rx="2.5" /><circle cx="7.5" cy="8" r="1.4" /><path d="m3.5 14 4-3.5 3 2.5 2.5-2 3.5 3" /></>),
  comment: make(<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h7A2.5 2.5 0 0 1 16 5.5v5a2.5 2.5 0 0 1-2.5 2.5H9l-3.5 3v-3h0A2.5 2.5 0 0 1 4 10.5z" />),
  link: make(<path d="M8.5 11.5a3 3 0 0 0 4.2.2l2.6-2.6a3 3 0 0 0-4.2-4.3l-1 1M11.5 8.5a3 3 0 0 0-4.2-.2l-2.6 2.6a3 3 0 0 0 4.2 4.3l1-1" />),
  share: make(<path d="M10 12V3M6.5 6.5 10 3l3.5 3.5M5.5 9.5H5A1.5 1.5 0 0 0 3.5 11v4.5A1.5 1.5 0 0 0 5 17h10a1.5 1.5 0 0 0 1.5-1.5V11A1.5 1.5 0 0 0 15 9.5h-.5" />),
  collaborate: make(<><circle cx="7.5" cy="7" r="2.5" /><path d="M3 16c.3-2.5 2.2-4 4.5-4s4.2 1.5 4.5 4" /><circle cx="13.8" cy="7.5" r="2" /><path d="M13.5 12c1.8 0 3.2 1.2 3.5 3.5" /></>),
  brush: make(<path d="M12.5 3.5 16.5 7.5 10 14l-4-4zM6 10l-2 2c-1 1-.5 3-.5 4.5 1.5 0 3.5.5 4.5-.5l2-2" />),
  /** Format painter: a paint roller (the Format panel keeps the brush). */
  painter: make(<path d="M4.5 3.5h9a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1zM14.5 5.5h1.5v4H9.5v2.5M8.5 12h2v5h-2z" />),
  sidebar: make(<><rect x="3" y="4" width="14" height="12" rx="2.5" /><path d="M12.5 4v12" /></>),
  view: make(<><rect x="3" y="4" width="14" height="12" rx="2.5" /><path d="M3 8h14" /></>),
  zoom: make(<><circle cx="8.5" cy="8.5" r="4.5" /><path d="m12 12 4.5 4.5M6.5 8.5h4M8.5 6.5v4" /></>),
  addPage: make(<><path d="M11.5 3H6.5A1.5 1.5 0 0 0 5 4.5v11A1.5 1.5 0 0 0 6.5 17h7a1.5 1.5 0 0 0 1.5-1.5V6.5z" /><path d="M10 8.5v5M7.5 11h5" /></>),
  undo: make(<path d="M7 5 3.5 8.5 7 12M3.5 8.5h8a4.5 4.5 0 0 1 0 9H9" />),
  redo: make(<path d="M13 5l3.5 3.5L13 12M16.5 8.5h-8a4.5 4.5 0 0 0 0 9H11" />),
  chevronDown: make(<path d="m5.5 8 4.5 4.5L14.5 8" />),
  check: make(<path d="m4.5 10.5 3.5 3.5 7.5-8" />),
  search: make(<><circle cx="9" cy="9" r="5" /><path d="m13 13 3.5 3.5" /></>),
  eyedropper: make(<path d="M13 3.5a2.1 2.1 0 0 1 3 3L14.5 8l.8.8-1.4 1.4-.8-.8L7.5 15H5v-2.5l5.6-5.6-.8-.8 1.4-1.4.8.8z" />),
  heading: make(<path d="M5 4v12M15 4v12M5 10h10" />),
  quote: make(<path d="M8 6.5H5.5A1.5 1.5 0 0 0 4 8v2a1.5 1.5 0 0 0 1.5 1.5H7L6 15M16 6.5h-2.5A1.5 1.5 0 0 0 12 8v2a1.5 1.5 0 0 0 1.5 1.5H15L14 15" />),
  code: make(<path d="M7 6 3 10l4 4M13 6l4 4-4 4" />),
  divider: make(<path d="M3 10h14M6 6h8M6 14h8" />),
  more: make(<><circle cx="5" cy="10" r="1.2" fill="currentColor" stroke="none" /><circle cx="10" cy="10" r="1.2" fill="currentColor" stroke="none" /><circle cx="15" cy="10" r="1.2" fill="currentColor" stroke="none" /></>),
  keyboard: make(<><rect x="2.5" y="5" width="15" height="10" rx="2" /><path d="M5.5 8h1M8.5 8h1M11.5 8h1M14.5 8h0M6 12h8" /></>),
  cloud: make(<path d="M6 15.5h8a3.5 3.5 0 0 0 .4-7A4.5 4.5 0 0 0 5.8 8.2 3.6 3.6 0 0 0 6 15.5z" />),
  cloudOff: make(<path d="M6 15.5h8a3.5 3.5 0 0 0 1.6-.4M17 12.5a3.5 3.5 0 0 0-2.6-4A4.5 4.5 0 0 0 8 5.2M5.6 8.3A3.6 3.6 0 0 0 6 15.5M3 3l14 14" />),
  textColor: make(<path d="M6 13.5 10 4l4 9.5M7.3 10.5h5.4" />),
  highlight: make(<path d="M12.5 3.5l4 4-6.5 6.5H6v-4zM4 17h12" />),
  textSize: make(<path d="M3 15.5 6.5 6l3.5 9.5M4.2 12.5h4.6M12 15.5l2.3-6.5 2.2 6.5M12.8 13.5h3.1" />),
  symbol: make(<path d="M5 16h3.2v-1.6A5.5 5.5 0 1 1 11.8 14.4V16H15" />),
  equation: make(<path d="M15 4.5H5.5l5 5.5-5 5.5H15" />),
  footnote: make(<path d="M3.5 6h8M3.5 10h8M3.5 14h5M14.5 4.5l1.5-1v5M13.8 8.5h3" />),
  toc: make(<path d="M3.5 5h9M5.5 9h7M5.5 13h7M3.5 17h9M15 5h1.5M15 9h1.5M15 13h1.5M15 17h1.5" />),
  pageSetup: make(<path d="M5 2.5h10v15H5zM7.5 5.5h5v9h-5z" />),
  columns: make(<path d="M3 4h6M3 7h6M3 10h6M3 13h6M3 16h6M11 4h6M11 7h6M11 10h6M11 13h6M11 16h4" />),
  print: make(<path d="M6 7V3h8v4M6 14H3.5V8.5a1.5 1.5 0 0 1 1.5-1.5h10a1.5 1.5 0 0 1 1.5 1.5V14H14M6 11.5h8V17H6z" />),
  field: make(<path d="M4 6h12v8H4zM7.5 8.5 6.5 11.5M10 8.5 9 11.5M6 9.5h4.5M5.5 10.5h4.5M12.5 8.5h1.5v3" />),
  review: make(<path d="M4 15.5 13 6.5l1.5 1.5-9 9H4zM11.5 8l1.5 1.5M10 16.5h6" />),
  history: make(<path d="M3.5 10a6.5 6.5 0 1 0 2-4.7M3.5 3.5v3h3M10 6.5V10l2.5 2" />),
  accessibility: make(<path d="M10 3.2a1.3 1.3 0 1 0 0 .1M4 7l6 1.3L16 7M10 8.3v3.7l-2.5 5M10 12l2.5 5" />),
  invisibles: make(<path d="M13 3.5v13M10 3.5v13M15.5 3.5H8.5a3.5 3.5 0 0 0 0 7H10" />),
  pages: make(<path d="M6.5 3h9v11.5h-9zM4.5 5.5v11.5h9" />),
  outline: make(<path d="M3.5 5h1M7 5h9.5M5.5 10h1M9 10h7.5M7.5 15h1M11 15h5.5" />),
  crop: make(<path d="M5.5 2.5v12h12M2.5 5.5h12v12" />),
  alt: make(<path d="M3 5.5h14v9H3zM6 12l2.2-3 1.8 2 1.3-1.5L13.8 12M12.5 7.8v.1" />),
  spacing: make(<path d="M8 5h9M8 10h9M8 15h9M4 4v12M2.5 5.5 4 4l1.5 1.5M2.5 14.5 4 16l1.5-1.5" />),
};

export type IconName = keyof typeof Icons;
