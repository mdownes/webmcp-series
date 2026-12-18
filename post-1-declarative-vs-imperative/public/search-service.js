import { articles, normalizeTopic, searchArticles } from "./articles.js";

export class SearchService extends EventTarget {
  #state = {
    query: "",
    topic: "All",
    articles: articles.slice(),
    count: articles.length,
    source: "",
  };

  get state() {
    return this.#state;
  }

  search({ query, topic, source } = {}) {
    const queryValue = typeof query === "string" ? query : "";
    const topicValue = typeof topic === "string" ? topic : "All";
    const applied = normalizeTopic(topicValue);
    const matches = searchArticles({ query: queryValue, topic: topicValue });
    const result = {
      query: queryValue,
      topic: applied ?? topicValue,
      count: matches.length,
      articles: matches,
    };
    this.#state = { ...result, source: typeof source === "string" ? source : "" };
    this.dispatchEvent(new CustomEvent("change", { detail: this.#state }));
    return result;
  }
}
