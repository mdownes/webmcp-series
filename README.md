# WebMCP From Scratch

Hands-on demos for a three-part series on [advancedfrontends.com](https://advancedfrontends.com). Each post is plain HTML, CSS, and vanilla JavaScript (ES modules). `npm install` adds no runtime packages, and `npm start` serves the post with Node.

| Part | Folder | Status |
| --- | --- | --- |
| 1. Declarative vs imperative | [`post-1-declarative-vs-imperative`](post-1-declarative-vs-imperative/) | Implemented |
| 2. Posts list | `post-2-posts-list` | Coming next |
| 3. Idempotent cart | `post-3-idempotent-cart` | Coming next |

## Local testing (part 1)

1. Enable `chrome://flags/#enable-webmcp-testing`, then relaunch the browser.
2. From `post-1-declarative-vs-imperative/`, run `npm install && npm start`.
3. Open http://localhost:8080.
4. Inspect and run the tools in Chrome DevTools → Application → WebMCP.

`npm start` listens on port 8080 unless `PORT` is set. The server binds `127.0.0.1` and `::1`, so `localhost` works over IPv4 and IPv6 on Windows, macOS, and Linux.

The 14 Dec 2026 W3C draft is moving registration to `window.toolManager`. Chrome 159, Edge, ChatGPT desktop, and Opera currently use `document.modelContext`. This series registers tools with `document.modelContext.registerTool(tool, { signal })`.
