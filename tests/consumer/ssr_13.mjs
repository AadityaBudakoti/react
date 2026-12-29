// Batch 13: server-render the AI pack, every demo and the odd cases from source. Fails on any error or React warning.
// Run from tests/: node consumer/ssr_13.mjs
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, "../.."), out = resolve(here, "../.out/ssr13.mjs");
await build({ stdin: { contents: `
import { createElement as h } from "react";
import { renderToString } from "react-dom/server";
import * as C from "@aadi-ui/ai";
import * as Demos from "./src/gallery/demos/ai";
import { LibProvider, ToastProvider } from "@aadi-ui/react";
const f = () => {};
const each = Object.fromEntries(Object.entries(Demos).flatMap(([k, D]) => [[k, h(LibProvider, null, h(ToastProvider, null, h(D)))], [k + "Thumb", h(LibProvider, null, h(ToastProvider, null, h(D, { thumb: true })))]]));
const cases = {
  ...each,
  Text0: h(C.AiText, { text: "" }), TextLive0: h(C.AiText, { text: "", streaming: true }), TextNested: h(C.AiText, { text: "[a [b](https://x.example) c](https://y.example) **[1]** [https://x.example](https://y.example)", sources: [{ n: 1, title: "t" }] }), TextBad: h(C.AiText, { text: "<script>alert(1)</script> [x](javascript:alert(1)) ![x](data:a) ![](https://a.example/x)" }),
  Msg0: h(C.AiMessage, { from: "assistant" }), MsgErr: h(C.AiMessage, { from: "assistant", status: "error" }), MsgCut: h(C.AiMessage, { from: "assistant", status: "cut", text: "a" }), MsgVers: h(C.AiMessage, { from: "assistant", text: "a", versions: { at: 0, total: 1, onChange: f } }), Conv0: h(C.AiConversation, { empty: "x", children: [] }), Composer: h(C.AiComposer, { onSend: f }), ComposerOver: h(C.AiComposer, { onSend: f, defaultValue: "👍👍👍", maxLength: 2, disabled: true }), Starters0: h("div", null, h(C.AiStarters, { items: [], onPick: f })),
  Think: h(C.AiThinking, {}), ThinkNaN: h(C.AiThinking, { took: NaN, text: "" }), Tool: h(C.AiToolCall, { title: "t", status: "done" }), ToolOdd: h(C.AiToolCall, { title: "t", status: "failed", input: null, output: "x".repeat(5000), took: -1, defaultOpen: true }), Ask: h(C.AiApproval, { title: "t", onDecide: f }), AskLate: h(C.AiApproval, { title: "t", onDecide: f, expiresAt: 5, now: 10 }), AskDone: h(C.AiApproval, { title: "t", onDecide: f, decided: "always" }), Q0: h(C.AiQuestion, { question: "q", options: [], onAnswer: f }), Plan0: h(C.AiPlan, { steps: [] }), Sources0: h("div", null, h(C.AiSources, { sources: [] })), SourcesBad: h(C.AiSources, { defaultOpen: true, sources: [{ n: 1, title: "t", url: "javascript:x" }] }),
  Diff0: h(C.AiChanges, { file: "a", before: null, after: null }), DiffSame: h(C.AiChanges, { file: "a", before: "x", after: "x" }), DiffBin: h(C.AiChanges, { file: "a", before: "x", after: "a\\0b" }), Usage0: h(C.AiUsage, { used: NaN, max: 0 }), UsageNeg: h(C.AiUsage, { used: -5, max: 10, parts: [{ label: "a", value: -1 }] }), Orb: h(C.AiOrb, { state: "speaking", level: NaN }),
};
const err = console.error; let bad = 0, n = 0;
for (const [k, el] of Object.entries(cases)) { n++; console.error = (...a) => { bad++; err("WARN", k, String(a[0]).slice(0, 160), a[1] ?? ""); }; try { const html = renderToString(el); if (/<script|javascript:|href="data|src="data:a|onerror=(?!alert)|opacity:0[;"]|visibility:hidden/.test(html)) { bad++; err("HIDDEN BEFORE JAVASCRIPT", k); } if (html.includes("<script>")) { bad++; err("UNSAFE", k); } if (/undefined|NaN|\\[object/.test(html.replace(/<[^>]*>/g, " ")) || /\\{[a-z]+\\}/.test(html.replace(/<style.*?<\\/style>/gs, ""))) { bad++; err("ODD TEXT", k); } } catch (e) { bad++; err("THROW", k, e.message); } }
console.log(n + " cases, " + bad + " problems"); process.exit(bad ? 1 : 0);
`, resolveDir: resolve(root, "apps/preview"), loader: "tsx" }, bundle: true, format: "esm", platform: "node", ...(process.env.REACT_DIR ? { alias: { react: `${process.env.REACT_DIR}/node_modules/react`, "react-dom": `${process.env.REACT_DIR}/node_modules/react-dom` } } : null), outfile: out, loader: { ".css": "empty" }, tsconfig: resolve(root, "tsconfig.json"), jsx: "automatic", define: { "process.env.NODE_ENV": '"development"' }, banner: { js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);' }, logLevel: "error", plugins: [{ name: "no-photos", setup: (b) => b.onResolve({ filter: /^@photos$/ }, () => ({ path: resolve(root, "apps/preview/src/photos/off.ts") })) }] });
await import(out);
