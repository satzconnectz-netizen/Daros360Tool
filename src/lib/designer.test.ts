import { describe, expect, it } from "vitest";
import {
  createColorPalette,
  extractDominantColors,
  hslToRgb,
  parseHexColor,
  rgbToHex,
  rgbToHsl,
  sanitizeSvg,
} from "./designer";

describe("designer utilities", () => {
  it("converts HEX, RGB, and HSL values without losing primary colors", () => {
    expect(parseHexColor("#0f0")).toEqual({ r: 0, g: 255, b: 0 });
    expect(rgbToHex(hslToRgb({ h: 210, s: 100, l: 50 }))).toBe("#0080ff");
    expect(rgbToHsl({ r: 255, g: 0, b: 0 })).toEqual({
      h: 0,
      s: 100,
      l: 50,
    });
  });

  it("creates palettes with the expected color-theory relationships", () => {
    expect(createColorPalette("#ff0000", "complementary")).toEqual([
      "#ff0000",
      "#00ffff",
    ]);
    expect(createColorPalette("#336699", "triadic")).toHaveLength(3);
    expect(createColorPalette("#336699", "monochromatic")).toHaveLength(5);
    expect(createColorPalette("#336699", "random")).toHaveLength(5);
  });

  it("removes active SVG content and external references before preview", () => {
    const clean = sanitizeSvg(
      '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><script>alert(1)</script><image href="https://example.com/track"/><rect width="10" height="10" onclick="alert(1)"/></svg>',
    );
    expect(clean).not.toContain("script");
    expect(clean).not.toContain("onload");
    expect(clean).not.toContain("onclick");
    expect(clean).not.toContain("https://");
    expect(clean).toContain("<rect");
    expect(() => sanitizeSvg("<!DOCTYPE svg><svg/>")).toThrow();
  });

  it("returns transparent-image dominant color buckets", () => {
    const data = new Uint8ClampedArray([
      240, 16, 16, 255, 242, 18, 18, 255, 12, 32, 240, 255, 0, 0, 0, 0,
    ]);
    expect(extractDominantColors({ data }, 2)).toEqual(["#f11111", "#0c20f0"]);
  });
});
