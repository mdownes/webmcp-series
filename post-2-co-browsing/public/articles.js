export const TOPICS = ["Web Components", "MCP", "CSS", "Performance"];

export const articles = [
  {
    id: "form-associated-elements",
    title: "Form-associated custom elements, without a framework",
    topic: "Web Components",
    summary:
      "ElementInternals lets a custom input join validation, FormData, and form reset beside the native controls.",
  },
  {
    id: "declarative-shadow-dom",
    title: "Declarative shadow DOM for server-rendered markup",
    topic: "Web Components",
    summary:
      "Ship the shadow tree in HTML so the first paint already has styles, then upgrade the element when the module loads.",
  },
  {
    id: "client-side-webmcp",
    title: "Client-side tools with WebMCP, not a second backend",
    topic: "MCP",
    summary:
      "A page can expose the functions it already runs — search, filter, add to cart — as tools an agent calls in the same tab.",
  },
  {
    id: "tool-descriptions",
    title: "Tool descriptions an agent can choose between",
    topic: "MCP",
    summary:
      "Say when to call the tool. Leave parameter names, enums, and limits in the schema the browser already sends.",
  },
  {
    id: "anchor-positioning",
    title: "Anchor positioning for overlays that stay on screen",
    topic: "CSS",
    summary:
      "Position a popover against a button with CSS anchor positioning, and let the browser flip it when it would overflow.",
  },
  {
    id: "container-queries",
    title: "Container queries for a card that owns its layout",
    topic: "CSS",
    summary:
      "Switch a card from stacked to horizontal when its container is wide enough, independent of the viewport.",
  },
  {
    id: "inp-long-tasks",
    title: "Find the long task behind a poor INP",
    topic: "Performance",
    summary:
      "Interaction to Next Paint points at a handler. Record the click, find the long task, then split that work.",
  },
  {
    id: "native-dialog",
    title: "Cut JavaScript by using dialog and popover",
    topic: "Performance",
    summary:
      "Native dialog and popover cover menus, confirmations, and lightboxes that used to arrive as a component library.",
  },
];

export function normalizeTopic(topic) {
  if (topic == null || String(topic).trim() === "" || String(topic).trim().toLowerCase() === "all") {
    return "All";
  }
  const match = TOPICS.find((item) => item.toLowerCase() === String(topic).trim().toLowerCase());
  return match ?? "All";
}

export function searchArticles({ query, topic } = {}) {
  const needle = String(query ?? "").trim().toLowerCase();
  const selected = normalizeTopic(topic);
  if (selected === null) return [];

  return articles.filter((article) => {
    if (selected !== "All" && article.topic !== selected) return false;
    if (!needle) return true;
    return `${article.title} ${article.summary} ${article.topic}`.toLowerCase().includes(needle);
  });
}
