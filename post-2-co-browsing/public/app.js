import { TOPICS, normalizeTopic } from "./articles.js";
import { SearchService } from "./search-service.js";

const modelContextReady = typeof document.modelContext?.registerTool === "function";
const canDiscoverTools = typeof document.modelContext?.getTools === "function";

const status = document.querySelector("#status");
const callLog = document.querySelector("#call-log");
const logEmpty = document.querySelector("#log-empty");
const searchForm = document.querySelector("#search-form");
const toggleButton = document.querySelector("#tool-toggle");
const toolState = document.querySelector("#tool-state");
const resultsList = document.querySelector("#results-list");
const resultsCount = document.querySelector("#results-count");
const agentPromptInput = document.querySelector("#agent-prompt-input");
const agentPromptSubmit = document.querySelector("#agent-prompt-submit");
const agentPromptStatus = document.querySelector("#agent-prompt-status");

const searchService = new SearchService();
let controller = null;
let aiSession = null;
let aiSessionToolsKey = "";
let registrationReady = Promise.resolve();

const tool = {
  name: "search_articles",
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
    return searchService.search({ query, topic, source: "search_articles (WebMCP)" });
  },
};

function renderStatus() {
  status.classList.remove("status-ok", "status-missing");
  if (modelContextReady && canDiscoverTools) {
    status.classList.add("status-ok");
    status.textContent =
      "document.modelContext detected. The tool can register, and the in-page agent can discover it with getTools().";
    return;
  }
  if (modelContextReady) {
    status.classList.add("status-ok");
    status.textContent =
      "document.modelContext.registerTool is available, but getTools() is missing. The in-page agent cannot discover tools.";
    return;
  }
  status.classList.add("status-missing");
  status.textContent =
    "document.modelContext was not detected. Enable chrome://flags/#enable-webmcp-testing, relaunch the browser, and reload. Manual search still works.";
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

function readForm(form) {
  return {
    query: String(form.elements.query.value ?? ""),
    topic: String(form.elements.topic.value ?? "All"),
  };
}

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  searchService.search({ ...readForm(searchForm), source: "manual search" });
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

function resetAiSession() {
  if (aiSession && typeof aiSession.destroy === "function") {
    try {
      aiSession.destroy();
    } catch {
      // Ignore destroy failures from older Prompt API builds.
    }
  }
  aiSession = null;
  aiSessionToolsKey = "";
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
  resetAiSession();
}

function abortRegistration() {
  controller?.abort();
  controller = null;
  setRegistered(false);
  resetAiSession();
}

toggleButton.addEventListener("click", async () => {
  if (!modelContextReady) return;
  toggleButton.disabled = true;
  try {
    if (controller && !controller.signal.aborted) {
      abortRegistration();
      appendLog("Aborted the registration signal for search_articles.");
    } else {
      await registerTool();
      appendLog("Registered search_articles.");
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

async function listRegisteredTools() {
  if (!canDiscoverTools) {
    throw new Error(
      "document.modelContext.getTools() is needed to discover and run tools.",
    );
  }
  const tools = await document.modelContext.getTools();
  return Array.isArray(tools) ? tools : [];
}

function findRegisteredTool(tools, name) {
  return tools.find((registeredTool) => registeredTool?.name === name) ?? null;
}

function formatInputSchema(schema) {
  if (schema == null) return "null";
  if (typeof schema === "string") return schema;
  try {
    return JSON.stringify(schema);
  } catch {
    return String(schema);
  }
}

function toolsFingerprint(tools) {
  return JSON.stringify(
    tools.map((registeredTool) => ({
      name: registeredTool?.name ?? "",
      description: registeredTool?.description ?? "",
      inputSchema: registeredTool?.inputSchema ?? null,
    })),
  );
}

function buildSystemPrompt(tools) {
  const toolLines = tools.length
    ? tools
        .map((registeredTool) => {
          const name = registeredTool?.name || "(unnamed)";
          const description = registeredTool?.description || "(no description)";
          return `- ${name}: ${description}\n  inputSchema: ${formatInputSchema(registeredTool?.inputSchema)}`;
        })
        .join("\n")
    : "(none currently registered)";

  const hasSearchArticles = Boolean(findRegisteredTool(tools, "search_articles"));
  const examples = hasSearchArticles
    ? `
Examples:
- "find all the articles with the word already" -> {"query": "already", "topic": "All"}
- "search for articles with shadow dom" -> {"query": "shadow dom", "topic": "All"}
- "find CSS articles about anchor positioning" -> {"query": "anchor positioning", "topic": "CSS"}
- "show me web components articles" -> {"query": "", "topic": "Web Components"}
- "show all performance articles" -> {"query": "", "topic": "Performance"}
- "list all articles" -> {"query": "", "topic": "All"}`
    : "";

  return `You are a co-browsing assistant in a web browser tab. Your task is to extract search parameters for a registered tool from the user's natural language prompt.
Available tools from document.modelContext.getTools():
${toolLines}

Rules:
1. Always respond ONLY with a raw JSON object containing "query" and "topic" keys, with no markdown formatting and no extra text.
2. "topic" must be STRICTLY one of these 5 exact values: "All", "Web Components", "MCP", "CSS", "Performance". Never use "general", "other", or invent any other category. Unless the user explicitly mentions one of the 4 specific topic names ("Web Components", "MCP", "CSS", "Performance"), ALWAYS use "All".
3. "query" is the search keyword or phrase (e.g., "already", "shadow dom", "INP", "anchor"). If the user asks to see all or list all articles, use "".
${examples}`;
}

async function executeRegisteredTool(registeredTool, input) {
  if (typeof document.modelContext?.executeTool === "function") {
    return document.modelContext.executeTool(registeredTool, input);
  }
  if (typeof registeredTool?.execute === "function") {
    return registeredTool.execute(input);
  }
  throw new Error(
    "Cannot execute the discovered tool: document.modelContext.executeTool() and Tool.execute() are unavailable.",
  );
}

function reportSearchArticlesMissing(parsed) {
  const message = "search_articles is not registered in document.modelContext.";
  agentPromptStatus.className = "prompt-status status-error";
  agentPromptStatus.textContent = message;
  if (parsed) {
    appendLog(
      `Prompt API parsed "${parsed.text}" -> query="${parsed.query}" topic="${parsed.topic}", but ${message}`,
    );
    return;
  }
  appendLog(message);
}

// Co-browsing LanguageModel Prompt API
function getLanguageModelApi() {
  if (typeof window !== "undefined") {
    if (typeof window.LanguageModel !== "undefined") return window.LanguageModel;
    if (window.ai?.languageModel) return window.ai.languageModel;
    if (window.ai?.assistant) return window.ai.assistant;
  }
  if (typeof globalThis !== "undefined") {
    if (typeof globalThis.LanguageModel !== "undefined") return globalThis.LanguageModel;
    if (globalThis.ai?.languageModel) return globalThis.ai.languageModel;
    if (globalThis.ai?.assistant) return globalThis.ai.assistant;
  }
  return null;
}

async function checkPromptApi() {
  const lm = getLanguageModelApi();
  if (!lm) {
    agentPromptInput.disabled = true;
    agentPromptSubmit.disabled = true;
    agentPromptStatus.className = "prompt-status status-error";
    agentPromptStatus.textContent =
      "Chrome Prompt API (LanguageModel) not detected. Enable chrome://flags/#prompt-api and relaunch Chrome.";
    return false;
  }

  try {
    let available = "readily";
    if (typeof lm.availability === "function") {
      available = await lm.availability();
    } else if (typeof lm.capabilities === "function") {
      const capabilities = await lm.capabilities();
      available = capabilities?.available ?? "readily";
    }

    if (available === "no") {
      agentPromptInput.disabled = true;
      agentPromptSubmit.disabled = true;
      agentPromptStatus.className = "prompt-status status-error";
      agentPromptStatus.textContent = "Chrome Prompt API unavailable on this device.";
      return false;
    }

    if (available === "after-download") {
      agentPromptInput.disabled = true;
      agentPromptSubmit.disabled = true;
      agentPromptStatus.className = "prompt-status";
      agentPromptStatus.textContent =
        "Gemini Nano model downloading. Check chrome://components -> Optimization Guide On Device Model.";
      return false;
    }

    agentPromptInput.disabled = false;
    agentPromptSubmit.disabled = false;
    agentPromptStatus.className = "prompt-status status-ok";
    if (!canDiscoverTools) {
      agentPromptStatus.className = "prompt-status status-error";
      agentPromptStatus.textContent =
        "Chrome Prompt API ready, but document.modelContext is needed to discover and run tools.";
      return true;
    }
    agentPromptStatus.textContent =
      "Chrome Prompt API ready. The agent discovers tools with document.modelContext.getTools().";
    return true;
  } catch (error) {
    agentPromptInput.disabled = true;
    agentPromptSubmit.disabled = true;
    agentPromptStatus.className = "prompt-status status-error";
    agentPromptStatus.textContent = `Chrome Prompt API error: ${error.message}`;
    return false;
  }
}

async function getOrCreateAiSession(tools) {
  const toolsKey = toolsFingerprint(tools);
  if (aiSession && aiSessionToolsKey === toolsKey) return aiSession;
  resetAiSession();

  const lm = getLanguageModelApi();
  if (!lm) throw new Error("Chrome Prompt API (LanguageModel) is unavailable.");

  const systemPrompt = buildSystemPrompt(tools);

  try {
    aiSession = await lm.create({
      systemPrompt,
      expectedInputLanguages: ["en"],
      expectedOutputLanguages: ["en"],
    });
  } catch {
    try {
      aiSession = await lm.create({
        initialPrompts: [{ role: "system", content: systemPrompt }],
      });
    } catch {
      aiSession = await lm.create({ systemPrompt });
    }
  }

  aiSessionToolsKey = toolsKey;
  return aiSession;
}

function parseModelJson(raw) {
  const match = String(raw ?? "").match(/\{[\s\S]*?\}/);
  return match ? JSON.parse(match[0]) : { query: String(raw ?? "").trim(), topic: "All" };
}

async function handleAgentPrompt() {
  const text = agentPromptInput.value.trim();
  if (!text) return;

  agentPromptSubmit.disabled = true;
  agentPromptStatus.className = "prompt-status";
  agentPromptStatus.textContent = "Asking Chrome Prompt API…";

  try {
    if (!canDiscoverTools) {
      agentPromptStatus.className = "prompt-status status-error";
      agentPromptStatus.textContent =
        "document.modelContext is needed to discover and run tools.";
      appendLog(
        `Prompt skipped for "${text}": document.modelContext is needed to discover and run tools.`,
      );
      return;
    }

    await registrationReady;

    let tools = await listRegisteredTools();
    if (!findRegisteredTool(tools, "search_articles")) {
      reportSearchArticlesMissing();
      return;
    }

    const session = await getOrCreateAiSession(tools);
    const promptText = `Convert the following user request into JSON arguments for the registered search tool.
User request: "${text}"
Output ONLY a JSON object:`;
    const response = await session.prompt(promptText);
    const { query, topic } = parseModelJson(response);

    const queryStr = typeof query === "string" ? query : "";
    const topicStr = normalizeTopic(topic) ?? "All";

    tools = await listRegisteredTools();
    const registeredTool = findRegisteredTool(tools, "search_articles");
    if (!registeredTool) {
      reportSearchArticlesMissing({ text, query: queryStr, topic: topicStr });
      return;
    }

    await executeRegisteredTool(registeredTool, { query: queryStr, topic: topicStr });
    const via =
      typeof document.modelContext?.executeTool === "function"
        ? "document.modelContext.executeTool()"
        : "Tool.execute()";
    agentPromptStatus.className = "prompt-status status-ok";
    agentPromptStatus.textContent = `Executed search_articles({ query: "${queryStr}", topic: "${topicStr}" }) via ${via}`;
  } catch (error) {
    agentPromptStatus.className = "prompt-status status-error";
    agentPromptStatus.textContent = `Error: ${error.message}`;
    appendLog(`Prompt API error: ${error.message}`);
  } finally {
    agentPromptSubmit.disabled = false;
  }
}

agentPromptSubmit?.addEventListener("click", handleAgentPrompt);
agentPromptInput?.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    handleAgentPrompt();
  }
});

if (canDiscoverTools && typeof document.modelContext.addEventListener === "function") {
  document.modelContext.addEventListener("toolchange", () => {
    resetAiSession();
  });
}

// UI State Binding
const paint = (state) => {
  syncForm(searchForm, state);
  renderResults(resultsList, resultsCount, state.articles);
};

paint(searchService.state);
searchService.addEventListener("change", (event) => {
  const state = event.detail;
  paint(state);
  if (state.source) logCall(state.source, state);
});

renderStatus();
checkPromptApi();

if (modelContextReady) {
  toggleButton.disabled = true;
  registrationReady = registerTool()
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
