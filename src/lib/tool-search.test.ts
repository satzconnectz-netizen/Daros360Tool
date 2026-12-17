import { describe, expect, it } from "vitest";
import { searchTools } from "./tool-search";

describe("tool search", () => {
  it("finds tools by name, description, keyword, and category name", () => {
    expect(searchTools("word counter").map((tool) => tool.id)).toContain(
      "word-counter",
    );
    expect(searchTools("json token debugger").map((tool) => tool.id)).toContain(
      "json-token-debugger",
    );
    expect(searchTools("browser").length).toBeGreaterThan(0);
    expect(searchTools("developer").length).toBeGreaterThan(0);
    expect(searchTools("image tools").length).toBeGreaterThan(0);
  });

  it("returns no result for unknown queries and all active tools for blank input", () => {
    expect(searchTools("not a real utility")).toEqual([]);
    expect(searchTools("   ").length).toBeGreaterThan(0);
  });
});
