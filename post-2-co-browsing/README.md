# Part 2 — Co-browsing

This demo registers a client-side search tool with `document.modelContext.registerTool()` and demonstrates co-browsing: an in-page agent uses Chrome's on-device `LanguageModel` Prompt API to interpret natural language requests, then acts as a WebMCP client.

- `search_articles`: Client-side tool registered with `document.modelContext.registerTool(tool, { signal })`.
- **Discover tools**: The agent calls `await document.modelContext.getTools()` and builds its system prompt from each live tool's `name`, `description`, and `inputSchema`. When the tool list changes — including after **Unregister tool (abort signal)** — the cached `LanguageModel` session is reset. `toolchange` also resets that session when the browser fires it.
- **Execute tools**: After the model returns `{ query, topic }`, the agent checks the live `getTools()` list for `search_articles`. If the tool is still registered, it runs `await document.modelContext.executeTool(registeredTool, { query, topic })`. If `executeTool` is absent, it falls back to `await registeredTool.execute({ query, topic })`.
- **Shared State**: The UI and the agent share the same `SearchService`, keeping form inputs, search results, and the call log synchronized in real time.

Unregistering is proven by `getTools()`: after the abort signal, `search_articles` drops out of the live list, and the agent reports that it is not registered in `document.modelContext`.

## Run

```bash
npm install
npm start
```

Open http://localhost:8080. Set `PORT` if 8080 is already in use.

## Try the tools in Chrome

1. Enable `chrome://flags/#enable-webmcp-testing` and `chrome://flags/#prompt-api`.
2. Open the page. The status bar should indicate `document.modelContext` and `LanguageModel` are detected.
3. Type a natural language query in the agent prompt box (e.g. `find CSS articles about anchor positioning`) and click **Ask AI**.
4. The agent discovers `search_articles` with `getTools()`, extracts `{ query: "anchor positioning", topic: "CSS" }`, runs the tool with `executeTool()`, and updates the results and call log.
5. Press **Unregister tool (abort signal)** and ask again. `getTools()` no longer returns `search_articles`, so the agent reports that the tool is not registered in `document.modelContext`.

Manual form search still works when `document.modelContext` is missing. The agent prompt then explains that `document.modelContext` is needed to discover and run tools.
