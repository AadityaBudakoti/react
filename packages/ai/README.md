# @aadi-ui/ai

Interfaces for AI chat and agents in React. Works with any backend and any model: you pass text and status in, and get choices out. Part of [aadi ui](https://github.com/AadityaBudakoti/react).

```tsx
import { AiConversation, AiMessage, AiComposer } from "@aadi-ui/ai";

<AiConversation busy={busy} sentKey={lastSentId}>
  {messages.map((m) => <AiMessage key={m.id} from={m.from} text={m.text} status={m.status} />)}
</AiConversation>
<AiComposer busy={busy} onSend={send} onStop={stop} />
```

## Replies are treated as text from a stranger

An AI that reads web pages or email can be tricked into writing things you didn't ask for. `AiText` therefore:

- draws no HTML at all, and opens only `http`, `https`, `mailto` and `tel` links;
- loads no picture by itself unless its site is in `imageHosts`, because an address can carry private text out;
- says where a link really goes when its words name another site;
- draws raw tool output as plain text.

A link can still carry data when someone presses it. Use `onLink` to check first, and set a Content-Security-Policy on your site.

## Approvals

`AiApproval` shows what will happen, marks hidden characters, masks secrets, and ignores presses in the first moment. **It can't protect anything by itself.** Hold the action on your server until the answer arrives, and run exactly the details that `onDecide` gives back.

## Not included

Maths, colour in code blocks, Mermaid diagrams, and any connection to a model.
