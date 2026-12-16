import { describe, expect, it } from "vitest";
import { getTranslationModelKey, localModels } from "./local-ai-models";

describe("local AI model configuration", () => {
  it("selects only the configured English-French model directions", () => {
    expect(getTranslationModelKey("en", "fr")).toBe("en-fr");
    expect(getTranslationModelKey("fr", "en")).toBe("fr-en");
    expect(() => getTranslationModelKey("en", "en")).toThrow(
      "Choose two different languages to translate.",
    );
  });

  it("pins every model to a public source revision with a license reference", () => {
    for (const model of Object.values(localModels)) {
      expect(model.revision).toMatch(/^[a-f0-9]{40}$/);
      expect(model.sourceUrl).toMatch(/^https:\/\/huggingface\.co\//);
      expect(model.licenseUrl).toMatch(/^https:\/\/huggingface\.co\//);
    }
  });
});
