import { TOPICS } from "./articles.js";
import { SearchService } from "./search-service.js";

const modelContextReady = typeof document.modelContext?.registerTool === "function";

const status = document.querySelector("#status");
const callLog = document.querySelector("#call-log");
const logEmpty = document.querySelector("#log-empty");
const declarativeForm = document.querySelector("#declarative-form");
const imperativeForm = document.querySelector("#imperative-form");
const toggleButton = document.querySelector("#tool-toggle");
const toolState = document.querySelector("#tool-state");

const declarativeSearch = new SearchService();
const imperativeSearch = new SearchService();

let controller = null;

const tool = {
  name: "search_articles_imperative",
  description: "Search sample frontend articles by keyword and optional topic",
  inputSchema: {
    type: "object",
    properties: {
      query: {
        type: "string",
        description:
          "Words to match in the title or summary. An empty string lists every article in the topic.",
      },
      topic: {
        type: "string",
        enum: ["All", ...TOPICS],
        description: "Topic to keep. All includes every topic.",
      },
    },
  },
  annotations: { readOnlyHint: true },
  execute({ query, topic } = {}, { signal } = {}) {
    if (signal?.aborted) {
      throw new DOMException("The tool call was aborted.", "AbortError");
    }
    return imperativeSearch.search({ query, topic, source: "search_articles_imperative" });
  },
};

function renderStatus() {
  status.classList.remove("status-ok", "status-missing");
  if (modelContextReady) {
    status.classList.add("status-ok");
    status.textContent = "document.modelContext detected. The imperative tool can register.";
    return;
  }
  status.classList.add("status-missing");
  status.textContent =
    "document.modelContext was not detected. Enable chrome://flags/#enable-webmcp-testing, relaunch the browser, and reload.";
}

function renderResults(list, count, matches) {
  list.replaceChildren();
  count.textContent = matches.length === 1 ? "1 article" : `${matches.length} articles`;

  if (matches.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = "No articles match.";
    list.append(empty);
    return;
  }

  for (const article of matches) {
    const item = document.createElement("li");
    const topic = document.createElement("span");
    topic.className = "topic";
    topic.dataset.topic = article.topic;
    topic.textContent = article.topic;
    const title = document.createElement("strong");
    title.textContent = article.title;
    const summary = document.createElement("p");
    summary.textContent = article.summary;
    item.append(topic, title, summary);
    list.append(item);
  }
}

function timestamp() {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function appendLog(text) {
  const item = document.createElement("li");
  item.textContent = `${timestamp()}  ${text}`;
  callLog.prepend(item);
  logEmpty.hidden = true;
}

function logCall(source, result) {
  const titles = result.articles.map((article) => article.title).join("; ");
  const noun = result.count === 1 ? "result" : "results";
  const detail = titles ? `  ${titles}` : "";
  appendLog(
    `${source}  query="${result.query}" topic="${result.topic}"  ${result.count} ${noun}${detail}`,
  );
}

function syncForm(form, state) {
  form.elements.query.value = state.query;
  const topic = form.elements.topic;
  if ([...topic.options].some((option) => option.value === state.topic)) {
    topic.value = state.topic;
  }
}

function bindPanel(service, form, list, count) {
  const paint = (state) => {
    syncForm(form, state);
    renderResults(list, count, state.articles);
  };

  paint(service.state);
  service.addEventListener("change", (event) => {
    const state = event.detail;
    paint(state);
    if (state.source) logCall(state.source, state);
  });
}

function readForm(form) {
  return {
    query: String(form.elements.query.value ?? ""),
    topic: String(form.elements.topic.value ?? "All"),
  };
}

declarativeForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const result = declarativeSearch.search({
    ...readForm(declarativeForm),
    source: event.agentInvoked
      ? "search_articles_declarative (agent)"
      : "search_articles_declarative",
  });
  if (event.agentInvoked) event.respondWith(Promise.resolve(result));
});

imperativeForm.addEventListener("submit", (event) => {
  event.preventDefault();
  imperativeSearch.search({ ...readForm(imperativeForm), source: "imperative form" });
});

function setRegistered(registered) {
  toggleButton.textContent = registered
    ? "Unregister tool (abort signal)"
    : "Re-register tool";
  toggleButton.setAttribute("aria-pressed", registered ? "true" : "false");
  toolState.textContent = registered
    ? "Registered with document.modelContext."
    : "Unregistered. The registration signal was aborted.";
}

async function registerTool() {
  const next = new AbortController();
  try {
    await document.modelContext.registerTool(tool, { signal: next.signal });
  } catch (error) {
    next.abort();
    throw error;
  }
  controller = next;
  setRegistered(true);
}

function abortRegistration() {
  controller?.abort();
  controller = null;
  setRegistered(false);
}

toggleButton.addEventListener("click", async () => {
  if (!modelContextReady) return;
  toggleButton.disabled = true;
  try {
    if (controller && !controller.signal.aborted) {
      abortRegistration();
      appendLog("Aborted the registration signal for search_articles_imperative.");
    } else {
      await registerTool();
      appendLog("Registered search_articles_imperative.");
    }
  } catch (error) {
    controller = null;
    setRegistered(false);
    toolState.textContent = `Registration failed: ${error.message}`;
    appendLog(error.message);
  } finally {
    toggleButton.disabled = !modelContextReady;
  }
});

bindPanel(
  declarativeSearch,
  declarativeForm,
  document.querySelector("#declarative-results"),
  document.querySelector("#declarative-count"),
);
bindPanel(
  imperativeSearch,
  imperativeForm,
  document.querySelector("#imperative-results"),
  document.querySelector("#imperative-count"),
);
renderStatus();

if (modelContextReady) {
  toggleButton.disabled = true;
  registerTool()
    .catch((error) => {
      controller = null;
      setRegistered(false);
      toolState.textContent = `Registration failed: ${error.message}`;
      appendLog(error.message);
    })
    .finally(() => {
      toggleButton.disabled = false;
    });
} else {
  toggleButton.disabled = true;
  toolState.textContent = "Not registered. document.modelContext.registerTool is unavailable.";
}
