export type RgbColor = { r: number; g: number; b: number };
export type HslColor = { h: number; s: number; l: number };

export function parseHexColor(value: string): RgbColor {
  const hex = value.trim().replace(/^#/, "");
  const expanded =
    hex.length === 3
      ? [...hex].map((channel) => `${channel}${channel}`).join("")
      : hex;
  if (!/^[\da-f]{6}$/i.test(expanded)) {
    throw new Error("Enter a valid 3- or 6-digit HEX color.");
  }
  return {
    r: Number.parseInt(expanded.slice(0, 2), 16),
    g: Number.parseInt(expanded.slice(2, 4), 16),
    b: Number.parseInt(expanded.slice(4, 6), 16),
  };
}

export function rgbToHex({ r, g, b }: RgbColor): string {
  return `#${[r, g, b]
    .map((channel) =>
      Math.round(Math.max(0, Math.min(255, channel)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

export function rgbToHsl({ r, g, b }: RgbColor): HslColor {
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const delta = max - min;
  let h = 0;
  const l = (max + min) / 2;
  const s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1));

  if (delta !== 0) {
    if (max === red) h = ((green - blue) / delta) % 6;
    else if (max === green) h = (blue - red) / delta + 2;
    else h = (red - green) / delta + 4;
  }
  return {
    h: Math.round((h * 60 + 360) % 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function hslToRgb({ h, s, l }: HslColor): RgbColor {
  const hue = ((h % 360) + 360) % 360;
  const saturation = Math.max(0, Math.min(100, s)) / 100;
  const lightness = Math.max(0, Math.min(100, l)) / 100;
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const section = hue / 60;
  const x = chroma * (1 - Math.abs((section % 2) - 1));
  const match = lightness - chroma / 2;
  const channels =
    section < 1
      ? [chroma, x, 0]
      : section < 2
        ? [x, chroma, 0]
        : section < 3
          ? [0, chroma, x]
          : section < 4
            ? [0, x, chroma]
            : section < 5
              ? [x, 0, chroma]
              : [chroma, 0, x];
  return {
    r: Math.round((channels[0] + match) * 255),
    g: Math.round((channels[1] + match) * 255),
    b: Math.round((channels[2] + match) * 255),
  };
}

export type PaletteMode =
  "complementary" | "analogous" | "triadic" | "monochromatic" | "random";

export function createColorPalette(
  baseHex: string,
  mode: PaletteMode,
): string[] {
  if (mode === "random") {
    const bytes = new Uint8Array(15);
    crypto.getRandomValues(bytes);
    return Array.from({ length: 5 }, (_, index) =>
      rgbToHex({
        r: bytes[index * 3],
        g: bytes[index * 3 + 1],
        b: bytes[index * 3 + 2],
      }),
    );
  }

  const base = rgbToHsl(parseHexColor(baseHex));
  const hues: Record<
    Exclude<PaletteMode, "random" | "monochromatic">,
    number[]
  > = {
    complementary: [0, 180],
    analogous: [-30, -15, 0, 15, 30],
    triadic: [0, 120, 240],
  };
  if (mode === "monochromatic") {
    return [14, 30, base.l, 70, 86].map((lightness) =>
      rgbToHex(hslToRgb({ ...base, l: lightness })),
    );
  }
  return hues[mode].map((offset) =>
    rgbToHex(hslToRgb({ ...base, h: base.h + offset })),
  );
}

const allowedSvgElements = new Set([
  "svg",
  "g",
  "defs",
  "path",
  "rect",
  "circle",
  "ellipse",
  "line",
  "polyline",
  "polygon",
  "text",
  "tspan",
  "title",
  "desc",
  "linearGradient",
  "radialGradient",
  "stop",
  "clipPath",
  "mask",
  "use",
]);
const allowedSvgAttributes = new Set([
  "id",
  "xmlns",
  "xmlns:xlink",
  "viewBox",
  "width",
  "height",
  "x",
  "y",
  "x1",
  "x2",
  "y1",
  "y2",
  "cx",
  "cy",
  "r",
  "rx",
  "ry",
  "d",
  "points",
  "fill",
  "fill-rule",
  "fill-opacity",
  "stroke",
  "stroke-width",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-dasharray",
  "stroke-dashoffset",
  "stroke-opacity",
  "opacity",
  "transform",
  "preserveAspectRatio",
  "role",
  "aria-label",
  "text-anchor",
  "dominant-baseline",
  "font-size",
  "font-family",
  "font-weight",
  "offset",
  "stop-color",
  "stop-opacity",
  "gradientUnits",
  "gradientTransform",
  "spreadMethod",
  "clip-path",
  "clip-rule",
  "mask",
  "href",
  "xlink:href",
]);

export function sanitizeSvg(source: string): string {
  if (source.length > 5_000_000) {
    throw new Error("SVG files must be smaller than 5 MB.");
  }
  if (/<!DOCTYPE|<!ENTITY/i.test(source)) {
    throw new Error(
      "SVG documents with custom declarations are not supported.",
    );
  }
  const document = new DOMParser().parseFromString(source, "image/svg+xml");
  const root = document.documentElement;
  if (
    root.localName !== "svg" ||
    root.namespaceURI !== "http://www.w3.org/2000/svg" ||
    document.querySelector("parsererror")
  ) {
    throw new Error("The selected file is not valid SVG markup.");
  }

  function clean(element: Element) {
    for (const child of [...element.children]) {
      if (!allowedSvgElements.has(child.localName)) {
        child.remove();
        continue;
      }
      clean(child);
    }

    for (const attribute of [...element.attributes]) {
      const name = attribute.name;
      const value = attribute.value.trim();
      const isInternalReference =
        (name === "href" || name === "xlink:href") && value.startsWith("#");
      const hasUnsafeUrl =
        /url\s*\(/i.test(value) &&
        !/^url\(\s*['"]?#[-\w:.]+['"]?\s*\)$/i.test(value);
      if (
        !allowedSvgAttributes.has(name) ||
        /^on/i.test(name) ||
        ((name === "href" || name === "xlink:href") && !isInternalReference) ||
        hasUnsafeUrl
      ) {
        element.removeAttribute(name);
      }
    }
  }

  clean(root);
  return new XMLSerializer().serializeToString(root);
}

export function extractDominantColors(
  imageData: Pick<ImageData, "data">,
  count = 6,
): string[] {
  const buckets = new Map<
    string,
    { r: number; g: number; b: number; n: number }
  >();
  const { data } = imageData;
  for (let index = 0; index < data.length; index += 4) {
    if (data[index + 3] < 128) continue;
    const r = data[index];
    const g = data[index + 1];
    const b = data[index + 2];
    const key = `${r >> 4}:${g >> 4}:${b >> 4}`;
    const bucket = buckets.get(key) ?? { r: 0, g: 0, b: 0, n: 0 };
    bucket.r += r;
    bucket.g += g;
    bucket.b += b;
    bucket.n += 1;
    buckets.set(key, bucket);
  }
  return [...buckets.values()]
    .sort((a, b) => b.n - a.n)
    .slice(0, count)
    .map(({ r, g, b, n }) => rgbToHex({ r: r / n, g: g / n, b: b / n }));
}
