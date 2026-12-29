import { createContext, useContext, useMemo, type ReactNode } from "react";

/** Every built-in label. `{x}` marks a value filled in later. */
export const aiLabels = {
  copy: "Copy", copied: "Copied", copyFailed: "Couldn’t copy", copyCode: "Copy code", code: "Code", retry: "Try again", edit: "Edit", save: "Send", cancel: "Cancel", good: "Good reply", bad: "Bad reply", you: "You", assistant: "Assistant",
  jump: "Newest", replyStarted: "Reply started", replyReady: "Reply ready", conversation: "Conversation", stopped: "You stopped this reply", cut: "The reply ran out of room", goOn: "Carry on", failed: "Something went wrong. Your message is safe.", version: "Version {n} of {total}", earlier: "Earlier version", later: "Later version", editNote: "Everything after this message will be replaced.",
  imageFrom: "Picture from {host}, not loaded", imageBad: "A picture that can’t be shown", imageWhy: "Opening it tells that site you’re here, and sends it everything in the address.", loadImage: "Load it", goesTo: "goes to {host}", taskDone: "Done", taskOpen: "Not done",
  message: "Message", send: "Send", stop: "Stop", attach: "Add files", removeFile: "Remove {name}", tooBig: "{name} is over {size}", tooMany: "You can add {n} files at most", wrongType: "{name} isn’t a kind of file that works here", emptyFile: "{name} is empty", over: "{n} over the limit", left: "{n} left", sendFailed: "That didn’t send. Your message is still here.", waitOrStop: "Wait for the reply, or stop it, before sending another.", dropHere: "Drop files to add them",
  thinking: "Thinking", thought: "Thought for {time}", thoughtSome: "Thought about it", thoughtNote: "A summary the AI wrote. It may not be how it really got there.",
  toolWriting: "Getting ready", toolWaiting: "Needs your OK", toolRunning: "Working", toolDone: "Done", toolFailed: "Failed", toolDenied: "You said no", toolStopped: "Stopped", sent: "What it sent", got: "What came back", showAll: "Show all", showLess: "Show less", nothingBack: "Nothing came back",
  allow: "Allow once", always: "Always allow", deny: "Don’t allow", allowed: "Allowed", denied: "Not allowed", expired: "This request ran out of time. Nothing was done.", changed: "The details changed. Look again before you decide.", cantUndo: "This can’t be undone", hiddenFound: "This has hidden characters in it, marked below. Be careful.", from: "The idea came from {name}, not from you.", timeLeft: "{n} s left", decideFailed: "That didn’t go through. Nothing was done.", working: "One moment",
  plan: "Plan", progress: "{n} of {total} done", stepTodo: "To do", stepDoing: "Doing now", stepDone: "Done", stepFailed: "Failed", stepSkipped: "Skipped",
  sources: "{n} sources", source: "1 source", openSource: "Open", sourceN: "Source {n}: {title}",
  added: "{n} added", removed: "{n} removed", newFile: "New file", deletedFile: "Deleted", noChange: "No changes", endings: "Only the line endings changed", hiddenLines: "Show {n} unchanged lines", keep: "Keep", undo: "Undo change", kept: "Kept", undone: "Undone", binary: "This file can’t be shown as text",
  context: "Conversation length", used: "{n} of {max} used", usedOnly: "{n} used", nearFull: "Nearly full. Older messages may be forgotten.", full: "Full. Start a new conversation.", cost: "About {cost}", other: "Something else", yourAnswer: "Your answer", answer: "Answer", skip: "Skip", answered: "You answered: {text}", skipped: "You skipped this",
  orbIdle: "Ready", orbListening: "Listening", orbThinking: "Thinking", orbSpeaking: "Speaking", orbOff: "Off",
};
export type AiLabels = typeof aiLabels;
export interface AiContextValue {
  s: (key: keyof AiLabels, vars?: Record<string, string | number>) => string;
  imageHosts: string[];
  /** Return false to keep a link from opening. */
  onLink?: (href: string) => boolean | void;
}
const make = (l?: Partial<AiLabels>, imageHosts: string[] = [], onLink?: AiContextValue["onLink"]): AiContextValue => { const w = { ...aiLabels, ...l }; return { s: (k, v) => w[k].replace(/\{(\w+)\}/g, (m, x: string) => (v && x in v ? String(v[x]) : m)), imageHosts, onLink }; };
const Ctx = createContext<AiContextValue>(make());
export const useAi = () => useContext(Ctx);
export interface AiProviderProps {
  /** Your own wording, or another language. Missing ones stay in English. */
  labels?: Partial<AiLabels>;
  /** Sites whose pictures may load by themselves in replies. ".example.com" allows subdomains. Default none: an address can carry private text out. */
  imageHosts?: string[];
  /** Called before a link in a reply opens. Return false to stop it, e.g. to ask first. */
  onLink?: (href: string) => boolean | void;
  children: ReactNode;
}
/** Wording and safety rules for every AI component inside. Optional: without it you get English and the strictest rules. */
export function AiProvider({ labels, imageHosts, onLink, children }: AiProviderProps) {
  const hosts = imageHosts?.join(" ") ?? "";
  const v = useMemo(() => make(labels, hosts ? hosts.split(" ") : [], onLink), [labels, hosts, onLink]);
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}
