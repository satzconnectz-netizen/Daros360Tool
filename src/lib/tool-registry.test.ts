import { describe, expect, it } from "vitest";
import {
  categories,
  getCategoryBySlug,
  getPrimaryCategories,
  getToolCategoryIds,
} from "@/config/categories";
import {
  activeTools,
  getToolById,
  getToolBySlug,
  getToolsByCategory,
  tools,
  toolRegistry,
} from "@/config/tools";

describe("static tool registry", () => {
  it("keeps every tool addressable by a unique id and category route", () => {
    expect(toolRegistry.size).toBe(tools.length);
    expect(
      new Set(tools.map((tool) => `${tool.category}/${tool.slug}`)).size,
    ).toBe(tools.length);
    expect(new Set(tools.map((tool) => tool.seoTitle)).size).toBe(tools.length);
    expect(new Set(tools.map((tool) => tool.seoDescription)).size).toBe(
      tools.length,
    );
    for (const tool of tools) {
      expect(getToolById(tool.id)).toBe(tool);
      expect(getToolBySlug(tool.slug, tool.category)).toBe(tool);
      expect(getCategoryBySlug(tool.category)).toBeDefined();
      expect(tool.relatedTools.every((id) => toolRegistry.has(id))).toBe(true);
    }
  });

  it("returns only active tools when filtering by category", () => {
    for (const category of categories) {
      expect(getToolsByCategory(category.id)).toEqual(
        activeTools.filter((tool) => tool.category === category.id),
      );
    }
    expect(getToolBySlug("missing-tool")).toBeUndefined();
  });

  it("groups image and PDF tools without duplicating category definitions", () => {
    expect(getPrimaryCategories().map((category) => category.name)).toEqual([
      "Image & PDF",
      "Text Tools",
      "Developer Tools",
      "Calculators",
      "Productivity Tools",
      "Designer Tools",
      "AI Tools",
    ]);
    expect(getToolCategoryIds("image")).toEqual(["image", "pdf"]);
    expect(
      activeTools.filter((tool) =>
        getToolCategoryIds("image").includes(tool.category),
      ),
    ).toHaveLength(18);
  });

  it("registers all ten image tools as active utilities", () => {
    expect(
      getToolsByCategory("image")
        .map((tool) => tool.slug)
        .sort(),
    ).toEqual(
      [
        "image-compressor",
        "image-cropper",
        "image-resizer",
        "image-rotator",
        "image-to-pdf",
        "image-to-webp",
        "jpg-to-png",
        "passport-photo-maker",
        "png-to-jpg",
        "square-image-maker",
      ].sort(),
    );
  });

  it("registers all eight PDF tools as active utilities", () => {
    expect(
      getToolsByCategory("pdf")
        .map((tool) => tool.slug)
        .sort(),
    ).toEqual(
      [
        "add-page-numbers",
        "compress-pdf",
        "extract-pdf-pages",
        "jpg-to-pdf",
        "merge-pdf",
        "pdf-to-jpg",
        "rotate-pdf",
        "split-pdf",
      ].sort(),
    );
  });

  it("registers all eight text tools as active utilities", () => {
    expect(
      getToolsByCategory("text")
        .map((tool) => tool.slug)
        .sort(),
    ).toEqual(
      [
        "case-converter",
        "character-counter",
        "remove-duplicate-lines",
        "remove-extra-spaces",
        "reverse-text",
        "sort-lines",
        "text-formatter",
        "word-counter",
      ].sort(),
    );
  });

  it("registers all thirteen developer tools as active utilities", () => {
    expect(
      getToolsByCategory("developer")
        .map((tool) => tool.slug)
        .sort(),
    ).toEqual(
      [
        "base64-decoder",
        "base64-encoder",
        "color-converter",
        "html-formatter",
        "json-formatter",
        "json-token-debugger",
        "json-validator",
        "markdown-previewer",
        "timestamp-converter",
        "url-decoder",
        "url-encoder",
        "uuid-generator",
        "xml-formatter",
      ].sort(),
    );
  });

  it("publishes the JSON formatter route with viewer metadata", () => {
    const tool = getToolBySlug("json-formatter", "developer");
    expect(tool?.name).toBe("JSON Viewer & Formatter");
    expect(tool?.seoTitle).toContain("JSON Viewer & Formatter");
    expect(tool?.keywords).toContain("jsonpath explorer");
  });

  it("uses the requested JSON Token Debugger URL throughout the tool registry", () => {
    const tool = getToolBySlug("json-token-debugger", "developer");
    expect(tool).toMatchObject({
      name: "JSON Token Debugger (Encoder / Decoder)",
      routePath: "/developer-tools/json-token-debugger",
      seoTitle:
        "JSON Token Debugger – Base64 Encoder & Decoder | Daros 360 Tools",
    });
  });

  it("registers all eight calculator tools as active utilities", () => {
    expect(
      getToolsByCategory("calculators")
        .map((tool) => tool.slug)
        .sort(),
    ).toEqual(
      [
        "age-calculator",
        "bmi-calculator",
        "date-difference-calculator",
        "discount-calculator",
        "gst-calculator",
        "loan-emi-calculator",
        "percentage-calculator",
        "unit-converter",
      ].sort(),
    );
  });

  it("registers all eight productivity tools as active utilities", () => {
    expect(
      getToolsByCategory("productivity")
        .map((tool) => tool.slug)
        .sort(),
    ).toEqual(
      [
        "barcode-generator",
        "color-picker",
        "gradient-generator",
        "markdown-editor",
        "password-generator",
        "qr-code-generator",
        "text-comparison-tool",
        "word-character-counter",
      ].sort(),
    );
  });

  it("keeps legacy color and image cropper URLs distinct from designer tools", () => {
    expect(getToolBySlug("color-picker", "productivity")?.id).toBe(
      "color-picker",
    );
    expect(getToolBySlug("color-picker", "designer")?.id).toBe(
      "designer-color-picker",
    );
    expect(getToolBySlug("image-cropper", "image")?.id).toBe("image-cropper");
    expect(getToolBySlug("image-cropper", "designer")?.id).toBe(
      "designer-image-cropper",
    );
  });

  it("registers fifteen designer and fifteen AI tool pages", () => {
    expect(getToolsByCategory("designer")).toHaveLength(15);
    expect(getToolsByCategory("ai")).toHaveLength(15);
    expect(getToolById("ai-image-generator")).toMatchObject({
      isActive: true,
      isIndexable: false,
    });
  });
});
