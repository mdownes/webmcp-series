# WebMCP From Scratch

Hands-on demos for a two-part series on [advancedfrontends.com](https://advancedfrontends.com). Each post is plain HTML, CSS, and vanilla JavaScript (ES modules). `npm install` adds no runtime packages, and `npm start` serves the post with Node.

| Part | Folder | Status |
| --- | --- | --- |
| 1. Declarative vs imperative | [`post-1-declarative-vs-imperative`](post-1-declarative-vs-imperative/) | Implemented |
| 2. Co-browsing | [`post-2-co-browsing`](post-2-co-browsing/) | Implemented |

Part 2 is co-browsing in the open tab. An on-device `LanguageModel` agent discovers registered tools with `document.modelContext.getTools()` and runs them with `document.modelContext.executeTool()`, alongside the user. There is no backend MCP server: search lives in the page, and the agent calls the same client-side tool the UI uses.

## Local testing (part 1)

1. Enable `chrome://flags/#enable-webmcp-testing`, then relaunch the browser.
2. From `post-1-declarative-vs-imperative/`, run `npm install && npm start`.
3. Open http://localhost:8080.
4. Inspect and run the tools in Chrome DevTools → Application → WebMCP.

## Local testing (part 2)

1. Enable `chrome://flags/#enable-webmcp-testing` and `chrome://flags/#prompt-api`, then relaunch the browser.
2. From `post-2-co-browsing/`, run `npm install && npm start`.
3. Open http://localhost:8080.
4. Ask the on-device agent to search. It lists live tools with `getTools()` and invokes `search_articles` with `executeTool()`.

`npm start` listens on port 8080 unless `PORT` is set. The server binds `127.0.0.1` and `::1`, so `localhost` works over IPv4 and IPv6 on Windows, macOS, and Linux.

The 14 Dec 2026 W3C draft is moving registration to `window.toolManager`. Chrome 159, Edge, ChatGPT desktop, and Opera currently use `document.modelContext`. This series registers tools with `document.modelContext.registerTool(tool, { signal })`. In-page agents discover those tools with `document.modelContext.getTools()` and execute them with `document.modelContext.executeTool()`, with a fallback to `Tool.execute()` when that is the interface the browser exposes.
