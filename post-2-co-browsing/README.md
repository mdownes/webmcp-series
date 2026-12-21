# Part 2 — Co-browsing

This demo registers a client-side search tool with `document.modelContext.registerTool()` and demonstrates co-browsing: an AI agent uses Chrome's on-device `LanguageModel` Prompt API to interpret natural language requests and invoke the tool on your behalf.

- `search_articles`: Client-side tool registered with `document.modelContext.registerTool(tool, { signal })`.
- **On-Device Agent**: Uses `LanguageModel.create()` to parse natural language prompts like `"search for articles with shadow dom"` into structured parameters `{ query, topic }` and invoke the tool.
- **Shared State**: The UI and the agent share the same `SearchService`, keeping form inputs, search results, and the call log synchronized in real time.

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
4. The agent extracts `{ query: "anchor positioning", topic: "CSS" }`, calls `search_articles`, and updates the results and call log.
5. Press **Unregister tool (abort signal)** to test how aborting the signal prevents agent tool execution.
