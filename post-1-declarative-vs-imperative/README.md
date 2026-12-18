# Part 1 — Declarative vs imperative

One page registers the same article search twice:

- `search_articles_declarative` is the HTML form (`toolname`, `tooldescription`, `toolautosubmit`).
- `search_articles_imperative` is registered with `document.modelContext.registerTool(tool, { signal })`.

Aborting that signal unregisters the imperative tool. The button on the right does that, then registers it again with a new `AbortController`.

Each column has its own `SearchService` (`public/search-service.js`). The service owns the query, topic, and matches, and emits a `change` event. A form submit and the imperative tool's `execute()` only call `search()` and return the result. Neither one writes the DOM. A listener updates the form fields, the results list, the count, and the call log. The page searches in any browser. WebMCP is a progressive enhancement on that service. An unknown topic returns no articles and does not throw.

## Run

```bash
npm install
npm start
```

Open http://localhost:8080. Set `PORT` if 8080 is already in use.

## Try the tools in Chrome

1. Enable `chrome://flags/#enable-webmcp-testing` and relaunch Chrome.
2. Open the page. The status bar should say `document.modelContext` was detected.
3. Open DevTools → Application → WebMCP.
4. Run `search_articles_declarative` or `search_articles_imperative`. The matching column updates, and the call log records the input and the articles returned.
5. Press **Unregister tool (abort signal)**. `search_articles_imperative` drops out of the tool list. Press **Re-register tool** to put it back.

While an agent fills the declarative form, `:tool-form-active` outlines the form and `:tool-submit-active` outlines the submit button.

The form still searches when WebMCP is unavailable. The imperative tool registers only when `document.modelContext.registerTool` exists.
