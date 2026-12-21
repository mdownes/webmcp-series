# WebMCP From Scratch

Hands-on demos for a three-part series on [advancedfrontends.com](https://advancedfrontends.com). Each post is plain HTML, CSS, and vanilla JavaScript (ES modules). `npm install` adds no runtime packages, and `npm start` serves the post with Node.

| Part | Folder | Status |
| --- | --- | --- |
| 1. Declarative vs imperative | [`post-1-declarative-vs-imperative`](post-1-declarative-vs-imperative/) | Implemented |
| 2. Co-browsing | [`post-2-co-browsing`](post-2-co-browsing/) | Implemented |
| 3. Co-browsing cart | `post-3-cobrowsing-cart` | Coming next |

Part 3 (`post-3-cobrowsing-cart`) is about co-browsing. An agent dynamically modifies a client-side cart in the open browser tab, alongside the user. There is no backend MCP server: the cart lives in the page, and the agent changes it through the same client-side service the UI uses.

## Local testing (part 1)

1. Enable `chrome://flags/#enable-webmcp-testing`, then relaunch the browser.
2. From `post-1-declarative-vs-imperative/`, run `npm install && npm start`.
3. Open http://localhost:8080.
4. Inspect and run the tools in Chrome DevTools → Application → WebMCP.

`npm start` listens on port 8080 unless `PORT` is set. The server binds `127.0.0.1` and `::1`, so `localhost` works over IPv4 and IPv6 on Windows, macOS, and Linux.

The 14 Dec 2026 W3C draft is moving registration to `window.toolManager`. Chrome 159, Edge, ChatGPT desktop, and Opera currently use `document.modelContext`. This series registers tools with `document.modelContext.registerTool(tool, { signal })`.
