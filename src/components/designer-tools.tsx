"use client";

import JSZip from "jszip";
import QRCode from "qrcode";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { LocalModelPanel } from "@/components/ai-tools/local-model-panel";
import { useLocalModel } from "@/components/ai-tools/local-model-hook";
import {
  createColorPalette,
  extractDominantColors,
  parseHexColor,
  rgbToHex,
  rgbToHsl,
  sanitizeSvg,
  type PaletteMode,
} from "@/lib/designer";

const fieldClass =
  "mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:ring-violet-950";
const buttonClass =
  "rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800";
const MAX_FILE_BYTES = 25 * 1024 * 1024;
const MAX_IMAGE_PIXELS = 40_000_000;
const imageMimeTypes = ["image/jpeg", "image/png", "image/webp"];
const ratioOptions: Record<string, number | null> = {
  Free: null,
  "1:1": 1,
  "4:3": 4 / 3,
  "3:2": 3 / 2,
  "16:9": 16 / 9,
};

type DesignerImage = {
  file: File;
  url: string;
  width: number;
  height: number;
};

function isRasterImage(file: File) {
  return imageMimeTypes.includes(file.type);
}

function validateRasterImage(file: File) {
  if (!isRasterImage(file)) {
    throw new Error("Choose a JPEG, PNG, or WebP image.");
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("Choose an image smaller than 25 MB.");
  }
}

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function saveText(text: string, filename: string, type = "text/plain") {
  saveBlob(new Blob([text], { type: `${type};charset=utf-8` }), filename);
}

async function copyText(value: string) {
  if (!navigator.clipboard?.writeText) {
    throw new Error("Clipboard access is unavailable in this browser.");
  }
  await navigator.clipboard.writeText(value);
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
      {label}
      {children}
    </label>
  );
}

function ActionButton({
  children,
  onClick,
}: {
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button type="button" className={buttonClass} onClick={onClick}>
      {children}
    </button>
  );
}

function DesignerSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
          {title}
        </h2>
        <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">
          {description}
        </p>
      </div>
      {children}
    </section>
  );
}

function useDesignerImage() {
  const [image, setImage] = useState<DesignerImage | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    return () => {
      if (image) URL.revokeObjectURL(image.url);
    };
  }, [image]);

  async function selectFile(file?: File) {
    if (!file) return;
    setError("");
    setImage(null);
    try {
      validateRasterImage(file);
      const bitmap = await createImageBitmap(file);
      const { width, height } = bitmap;
      const pixels = width * height;
      bitmap.close();
      if (pixels > MAX_IMAGE_PIXELS) {
        throw new Error("Choose an image smaller than 40 megapixels.");
      }
      setImage({ file, url: URL.createObjectURL(file), width, height });
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The image could not be opened.",
      );
    }
  }

  return { image, error, selectFile, setImage, setError };
}

function ColorPicker() {
  const [hex, setHex] = useState("#6d5dfc");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const color = useMemo(() => {
    try {
      const rgb = parseHexColor(hex);
      return {
        rgb,
        hex: rgbToHex(rgb),
        hsl: rgbToHsl(rgb),
      };
    } catch {
      return null;
    }
  }, [hex]);

  async function copy(value: string) {
    try {
      await copyText(value);
      setStatus(`Copied ${value}.`);
      setError("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Copy failed.");
    }
  }

  return (
    <DesignerSection
      title="Pick and convert a color"
      description="Choose a color or enter a 3- or 6-digit HEX value. Conversion and copying happen in your browser."
    >
      <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_12rem]">
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Color">
              <input
                type="color"
                value={color?.hex ?? "#000000"}
                onChange={(event) => {
                  setHex(event.target.value);
                  setError("");
                }}
                className={`${fieldClass} h-12 p-1`}
                aria-label="Choose a color"
              />
            </Field>
            <Field label="HEX">
              <input
                value={hex}
                onChange={(event) => {
                  setHex(event.target.value);
                  setError("");
                }}
                onBlur={() => {
                  if (!color)
                    setError("Enter a valid 3- or 6-digit HEX color.");
                }}
                className={fieldClass}
                spellCheck={false}
              />
            </Field>
          </div>
          {color && (
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                ["HEX", color.hex],
                ["RGB", `rgb(${color.rgb.r}, ${color.rgb.g}, ${color.rgb.b})`],
                [
                  "HSL",
                  `hsl(${color.hsl.h}, ${color.hsl.s}%, ${color.hsl.l}%)`,
                ],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                >
                  <div>
                    <p className="text-xs text-slate-500">{label}</p>
                    <p className="mt-1 font-mono text-sm">{value}</p>
                  </div>
                  <ActionButton onClick={() => void copy(value)}>
                    Copy
                  </ActionButton>
                </div>
              ))}
            </div>
          )}
          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}
          {status && (
            <p role="status" className="text-sm text-emerald-700">
              {status}
            </p>
          )}
        </div>
        <div
          className="min-h-36 rounded-2xl border border-slate-200 dark:border-slate-800"
          style={{ backgroundColor: color?.hex ?? "#e2e8f0" }}
          aria-label={
            color ? `Preview of ${color.hex}` : "Invalid color preview"
          }
        />
      </div>
    </DesignerSection>
  );
}

function PaletteGenerator() {
  const [base, setBase] = useState("#6d5dfc");
  const [mode, setMode] = useState<PaletteMode>("complementary");
  const [palette, setPalette] = useState(() =>
    createColorPalette("#6d5dfc", "complementary"),
  );
  const [error, setError] = useState("");

  function generate() {
    try {
      setPalette(createColorPalette(base, mode));
      setError("");
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Invalid base color.",
      );
    }
  }

  async function copy(value: string) {
    try {
      await copyText(value);
      setError(`Copied ${value}.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Copy failed.");
    }
  }

  return (
    <DesignerSection
      title="Generate a color palette"
      description="Create color-theory palettes from a base color, or generate a random set locally."
    >
      <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto]">
        <Field label="Base color">
          <input
            type="color"
            value={base}
            onChange={(event) => setBase(event.target.value)}
            className={`${fieldClass} h-11 p-1`}
          />
        </Field>
        <Field label="Palette type">
          <select
            value={mode}
            onChange={(event) => setMode(event.target.value as PaletteMode)}
            className={fieldClass}
          >
            {[
              "complementary",
              "analogous",
              "triadic",
              "monochromatic",
              "random",
            ].map((item) => (
              <option key={item} value={item}>
                {item[0].toUpperCase() + item.slice(1)}
              </option>
            ))}
          </select>
        </Field>
        <button
          type="button"
          onClick={generate}
          className="self-end rounded-lg bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-800"
        >
          Generate
        </button>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {palette.map((color) => (
          <button
            key={color}
            type="button"
            onClick={() => void copy(color)}
            className="overflow-hidden rounded-xl border border-slate-200 text-left dark:border-slate-800"
            aria-label={`Copy ${color}`}
          >
            <span className="block h-24" style={{ backgroundColor: color }} />
            <span className="block p-3 font-mono text-sm">{color}</span>
          </button>
        ))}
      </div>
      <ActionButton
        onClick={() => saveText(palette.join("\n"), "color-palette.txt")}
      >
        Download HEX palette
      </ActionButton>
      {error && (
        <p role="status" className="text-sm text-slate-600 dark:text-slate-300">
          {error}
        </p>
      )}
    </DesignerSection>
  );
}

function GradientGenerator() {
  const [type, setType] = useState<"linear" | "radial" | "conic">("linear");
  const [start, setStart] = useState("#6d5dfc");
  const [end, setEnd] = useState("#25c6da");
  const [angle, setAngle] = useState(135);
  const css = `${type === "linear" ? `linear-gradient(${angle}deg` : type === "radial" ? "radial-gradient(circle" : `conic-gradient(from ${angle}deg`}, ${start}, ${end})`;
  const [feedback, setFeedback] = useState("");

  return (
    <DesignerSection
      title="Build a CSS gradient"
      description="Adjust the gradient type, angle, and colors, then copy the CSS or save the preview."
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Gradient type">
          <select
            value={type}
            onChange={(event) =>
              setType(event.target.value as "linear" | "radial" | "conic")
            }
            className={fieldClass}
          >
            <option value="linear">Linear</option>
            <option value="radial">Radial</option>
            <option value="conic">Conic</option>
          </select>
        </Field>
        <Field label="Start color">
          <input
            type="color"
            value={start}
            onChange={(event) => setStart(event.target.value)}
            className={`${fieldClass} h-11 p-1`}
          />
        </Field>
        <Field label="End color">
          <input
            type="color"
            value={end}
            onChange={(event) => setEnd(event.target.value)}
            className={`${fieldClass} h-11 p-1`}
          />
        </Field>
      </div>
      {type !== "radial" && (
        <Field label={`Angle: ${angle}°`}>
          <input
            type="range"
            min="0"
            max="360"
            value={angle}
            onChange={(event) => setAngle(Number(event.target.value))}
            className="mt-3 w-full accent-violet-700"
          />
        </Field>
      )}
      <div
        className="h-52 rounded-2xl border border-slate-200 dark:border-slate-800"
        style={{ background: css }}
        aria-label="Gradient preview"
      />
      <div className="flex flex-wrap gap-3">
        <ActionButton
          onClick={() =>
            void copyText(`background: ${css};`)
              .then(() => setFeedback("CSS copied."))
              .catch((error: unknown) =>
                setFeedback(
                  error instanceof Error ? error.message : "Copy failed.",
                ),
              )
          }
        >
          Copy CSS
        </ActionButton>
        <code className="min-w-0 flex-1 break-all rounded-lg bg-slate-100 p-3 text-xs dark:bg-slate-900">
          background: {css};
        </code>
      </div>
      {feedback && (
        <p role="status" className="text-sm">
          {feedback}
        </p>
      )}
    </DesignerSection>
  );
}

const systemFonts = [
  { label: "System UI", value: "system-ui, sans-serif" },
  { label: "Georgia", value: "Georgia, serif" },
  { label: "Arial", value: "Arial, sans-serif" },
  { label: "Trebuchet MS", value: "'Trebuchet MS', sans-serif" },
  { label: "Monospace", value: "ui-monospace, monospace" },
];

function FontPairing() {
  const [headingFont, setHeadingFont] = useState(systemFonts[1].value);
  const [bodyFont, setBodyFont] = useState(systemFonts[0].value);
  const [headingSize, setHeadingSize] = useState(36);
  const [bodySize, setBodySize] = useState(16);
  const [headingWeight, setHeadingWeight] = useState(700);
  const [bodyWeight, setBodyWeight] = useState(400);
  const [sample, setSample] = useState("Design a better first impression.");
  const [feedback, setFeedback] = useState("");
  const css = `h1 {\n  font-family: ${headingFont};\n  font-size: ${headingSize}px;\n  font-weight: ${headingWeight};\n}\n\nbody {\n  font-family: ${bodyFont};\n  font-size: ${bodySize}px;\n  font-weight: ${bodyWeight};\n}`;

  return (
    <DesignerSection
      title="Preview a font pairing"
      description="Compare locally installed system font stacks. No remote font files are loaded."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Heading font">
          <select
            value={headingFont}
            onChange={(event) => setHeadingFont(event.target.value)}
            className={fieldClass}
          >
            {systemFonts.map((font) => (
              <option key={font.value} value={font.value}>
                {font.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Body font">
          <select
            value={bodyFont}
            onChange={(event) => setBodyFont(event.target.value)}
            className={fieldClass}
          >
            {systemFonts.map((font) => (
              <option key={font.value} value={font.value}>
                {font.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label={`Heading size: ${headingSize}px`}>
          <input
            type="range"
            min="20"
            max="56"
            value={headingSize}
            onChange={(event) => setHeadingSize(Number(event.target.value))}
            className="mt-3 w-full accent-violet-700"
          />
        </Field>
        <Field label={`Body size: ${bodySize}px`}>
          <input
            type="range"
            min="12"
            max="24"
            value={bodySize}
            onChange={(event) => setBodySize(Number(event.target.value))}
            className="mt-3 w-full accent-violet-700"
          />
        </Field>
        <Field label={`Heading weight: ${headingWeight}`}>
          <input
            type="range"
            min="300"
            max="900"
            step="100"
            value={headingWeight}
            onChange={(event) => setHeadingWeight(Number(event.target.value))}
            className="mt-3 w-full accent-violet-700"
          />
        </Field>
        <Field label={`Body weight: ${bodyWeight}`}>
          <input
            type="range"
            min="300"
            max="900"
            step="100"
            value={bodyWeight}
            onChange={(event) => setBodyWeight(Number(event.target.value))}
            className="mt-3 w-full accent-violet-700"
          />
        </Field>
      </div>
      <Field label="Sample text">
        <input
          value={sample}
          onChange={(event) => setSample(event.target.value)}
          className={fieldClass}
          maxLength={160}
        />
      </Field>
      <div className="space-y-3 rounded-2xl border border-slate-200 p-6 dark:border-slate-800">
        <p
          style={{
            fontFamily: headingFont,
            fontSize: `${headingSize}px`,
            fontWeight: headingWeight,
          }}
        >
          {sample || "Heading preview"}
        </p>
        <p
          style={{
            fontFamily: bodyFont,
            fontSize: `${bodySize}px`,
            fontWeight: bodyWeight,
          }}
        >
          Pair a clear, expressive heading with comfortable body text for
          readable interfaces and editorial pages.
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <ActionButton
          onClick={() =>
            void copyText(css)
              .then(() => setFeedback("Font CSS copied."))
              .catch((error: unknown) =>
                setFeedback(
                  error instanceof Error ? error.message : "Copy failed.",
                ),
              )
          }
        >
          Copy CSS
        </ActionButton>
        <pre className="min-w-0 flex-1 overflow-x-auto rounded-lg bg-slate-100 p-3 text-xs dark:bg-slate-900">
          {css}
        </pre>
      </div>
      {feedback && (
        <p role="status" className="text-sm">
          {feedback}
        </p>
      )}
    </DesignerSection>
  );
}

function BoxShadowGenerator() {
  const [x, setX] = useState(0);
  const [y, setY] = useState(14);
  const [blur, setBlur] = useState(28);
  const [spread, setSpread] = useState(0);
  const [opacity, setOpacity] = useState(20);
  const [color, setColor] = useState("#172554");
  const [feedback, setFeedback] = useState("");
  const rgb = parseHexColor(color);
  const css = `box-shadow: ${x}px ${y}px ${blur}px ${spread}px rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${opacity / 100});`;

  return (
    <DesignerSection
      title="Tune a box shadow"
      description="Adjust offset, blur, spread, opacity, and color with a live preview."
    >
      <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
        {[
          ["Horizontal offset", x, setX, -40, 40],
          ["Vertical offset", y, setY, -40, 40],
          ["Blur radius", blur, setBlur, 0, 80],
          ["Spread radius", spread, setSpread, -30, 40],
          ["Opacity", opacity, setOpacity, 0, 100],
        ].map(([label, value, setter, min, max]) => (
          <Field
            key={label as string}
            label={`${label}: ${value}${label === "Opacity" ? "%" : "px"}`}
          >
            <input
              type="range"
              min={min as number}
              max={max as number}
              value={value as number}
              onChange={(event) =>
                (setter as (value: number) => void)(Number(event.target.value))
              }
              className="mt-3 w-full accent-violet-700"
            />
          </Field>
        ))}
        <Field label="Shadow color">
          <input
            type="color"
            value={color}
            onChange={(event) => setColor(event.target.value)}
            className={`${fieldClass} h-11 p-1`}
          />
        </Field>
      </div>
      <div className="flex min-h-52 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-900">
        <div
          className="size-32 rounded-2xl bg-white dark:bg-slate-800"
          style={{
            boxShadow: css.replace("box-shadow: ", "").replace(/;$/, ""),
          }}
        />
      </div>
      <div className="flex flex-wrap gap-3">
        <ActionButton
          onClick={() =>
            void copyText(css)
              .then(() => setFeedback("CSS copied."))
              .catch((error: unknown) =>
                setFeedback(
                  error instanceof Error ? error.message : "Copy failed.",
                ),
              )
          }
        >
          Copy CSS
        </ActionButton>
        <code className="min-w-0 flex-1 break-all rounded-lg bg-slate-100 p-3 text-xs dark:bg-slate-900">
          {css}
        </code>
      </div>
      {feedback && (
        <p role="status" className="text-sm">
          {feedback}
        </p>
      )}
    </DesignerSection>
  );
}

function BorderRadiusGenerator() {
  const [corners, setCorners] = useState([24, 24, 24, 24]);
  const [linked, setLinked] = useState(true);
  const [feedback, setFeedback] = useState("");
  const css = `border-radius: ${corners.map((corner) => `${corner}px`).join(" ")};`;

  function updateCorner(index: number, value: number) {
    setCorners((current) =>
      linked
        ? current.map(() => value)
        : current.map((corner, i) => (i === index ? value : corner)),
    );
  }

  return (
    <DesignerSection
      title="Set each border radius"
      description="Link all corners for a uniform shape or adjust individual corners independently."
    >
      <label className="flex items-center gap-2 text-sm font-medium">
        <input
          type="checkbox"
          checked={linked}
          onChange={(event) => setLinked(event.target.checked)}
        />
        Link all four corners
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        {["Top left", "Top right", "Bottom right", "Bottom left"].map(
          (label, index) => (
            <Field key={label} label={`${label}: ${corners[index]}px`}>
              <input
                type="range"
                min="0"
                max="100"
                value={corners[index]}
                onChange={(event) =>
                  updateCorner(index, Number(event.target.value))
                }
                className="mt-3 w-full accent-violet-700"
              />
            </Field>
          ),
        )}
      </div>
      <div className="flex min-h-52 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-900">
        <div
          className="size-36 bg-violet-600"
          style={{
            borderRadius: css.replace("border-radius: ", "").replace(";", ""),
          }}
        />
      </div>
      <div className="flex flex-wrap gap-3">
        <ActionButton
          onClick={() =>
            void copyText(css)
              .then(() => setFeedback("CSS copied."))
              .catch((error: unknown) =>
                setFeedback(
                  error instanceof Error ? error.message : "Copy failed.",
                ),
              )
          }
        >
          Copy CSS
        </ActionButton>
        <code className="rounded-lg bg-slate-100 p-3 text-xs dark:bg-slate-900">
          {css}
        </code>
      </div>
      {feedback && (
        <p role="status" className="text-sm">
          {feedback}
        </p>
      )}
    </DesignerSection>
  );
}

function ButtonGenerator() {
  const [background, setBackground] = useState("#6d5dfc");
  const [foreground, setForeground] = useState("#ffffff");
  const [border, setBorder] = useState("#6d5dfc");
  const [radius, setRadius] = useState(12);
  const [shadow, setShadow] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [feedback, setFeedback] = useState("");
  const html = '<button class="daros-button">Action</button>';
  const css = `.daros-button {\n  color: ${foreground};\n  background: ${background};\n  border: 1px solid ${border};\n  border-radius: ${radius}px;\n  padding: 0.75rem 1.25rem;\n  font: inherit;\n  cursor: pointer;\n  transition: filter 150ms ease, transform 150ms ease;\n  ${shadow ? "box-shadow: 0 6px 16px rgba(30, 27, 75, 0.2);" : ""}\n}\n.daros-button:hover,\n.daros-button:focus-visible {\n  filter: brightness(0.9);\n  transform: translateY(-1px);\n}`;

  return (
    <DesignerSection
      title="Style a CSS button"
      description="Customize colors, corner radius, and shadow. Hover or focus the preview to inspect its hover state."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Background color">
          <input
            type="color"
            value={background}
            onChange={(event) => setBackground(event.target.value)}
            className={`${fieldClass} h-11 p-1`}
          />
        </Field>
        <Field label="Text color">
          <input
            type="color"
            value={foreground}
            onChange={(event) => setForeground(event.target.value)}
            className={`${fieldClass} h-11 p-1`}
          />
        </Field>
        <Field label="Border color">
          <input
            type="color"
            value={border}
            onChange={(event) => setBorder(event.target.value)}
            className={`${fieldClass} h-11 p-1`}
          />
        </Field>
        <Field label={`Border radius: ${radius}px`}>
          <input
            type="range"
            min="0"
            max="32"
            value={radius}
            onChange={(event) => setRadius(Number(event.target.value))}
            className="mt-3 w-full accent-violet-700"
          />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={shadow}
          onChange={(event) => setShadow(event.target.checked)}
        />{" "}
        Add a soft shadow
      </label>
      <div className="flex min-h-36 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-900">
        <button
          type="button"
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onFocus={() => setHovered(true)}
          onBlur={() => setHovered(false)}
          style={{
            color: foreground,
            backgroundColor: hovered ? background : background,
            border: `1px solid ${border}`,
            borderRadius: radius,
            boxShadow: shadow ? "0 6px 16px rgba(30, 27, 75, 0.2)" : "none",
            filter: hovered ? "brightness(.9)" : "none",
            transform: hovered ? "translateY(-1px)" : "none",
            padding: "0.75rem 1.25rem",
          }}
        >
          Action
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {[
          ["HTML", html],
          ["CSS", css],
        ].map(([label, code]) => (
          <div key={label}>
            <h3 className="mb-2 text-sm font-semibold">{label}</h3>
            <pre className="overflow-x-auto rounded-lg bg-slate-100 p-3 text-xs dark:bg-slate-900">
              {code}
            </pre>
            <button
              type="button"
              className={`${buttonClass} mt-2`}
              onClick={() =>
                void copyText(code)
                  .then(() => setFeedback(`${label} copied.`))
                  .catch((error: unknown) =>
                    setFeedback(
                      error instanceof Error ? error.message : "Copy failed.",
                    ),
                  )
              }
            >
              Copy {label}
            </button>
          </div>
        ))}
      </div>
      {feedback && (
        <p role="status" className="text-sm">
          {feedback}
        </p>
      )}
    </DesignerSection>
  );
}

function SvgViewer() {
  const [safeSource, setSafeSource] = useState("");
  const [zoom, setZoom] = useState(100);
  const [background, setBackground] = useState<
    "light" | "dark" | "transparent"
  >("light");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  async function openFile(file?: File) {
    if (!file) return;
    setError("");
    setFeedback("");
    if (file.size > 5 * 1024 * 1024) {
      setError("SVG files must be smaller than 5 MB.");
      return;
    }
    try {
      const sanitized = sanitizeSvg(await file.text());
      setSafeSource(sanitized);
    } catch (caught) {
      setSafeSource("");
      setError(
        caught instanceof Error ? caught.message : "The SVG is invalid.",
      );
    }
  }

  return (
    <DesignerSection
      title="View and validate an SVG"
      description="The SVG is sanitized locally before it is previewed. Scripts, event handlers, and external resource references are removed."
    >
      <Field label="Choose an SVG file">
        <input
          type="file"
          accept=".svg,image/svg+xml"
          onChange={(event) => void openFile(event.target.files?.[0])}
          className={fieldClass}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={`Preview zoom: ${zoom}%`}>
          <input
            type="range"
            min="25"
            max="200"
            value={zoom}
            onChange={(event) => setZoom(Number(event.target.value))}
            className="mt-3 w-full accent-violet-700"
          />
        </Field>
        <Field label="Preview background">
          <select
            value={background}
            onChange={(event) =>
              setBackground(event.target.value as typeof background)
            }
            className={fieldClass}
          >
            <option value="light">Light</option>
            <option value="dark">Dark</option>
            <option value="transparent">Transparent checkerboard</option>
          </select>
        </Field>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      {safeSource ? (
        <>
          <div
            className={`flex min-h-56 items-center justify-center overflow-auto rounded-xl border border-slate-200 p-4 dark:border-slate-800 ${background === "dark" ? "bg-slate-900" : background === "light" ? "bg-white" : "bg-[linear-gradient(45deg,#cbd5e1_25%,transparent_25%),linear-gradient(-45deg,#cbd5e1_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#cbd5e1_75%),linear-gradient(-45deg,transparent_75%,#cbd5e1_75%)] bg-[length:20px_20px] bg-[position:0_0,0_10px,10px_-10px,-10px_0px]"}`}
          >
            {/* Sanitized SVG is rendered as an isolated image, never inline active markup. */}
            <Image
              src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(safeSource)}`}
              alt="Sanitized SVG preview"
              width={640}
              height={420}
              unoptimized
              style={{
                width: `${zoom}%`,
                maxWidth: "none",
                objectFit: "contain",
              }}
            />
          </div>
          <details>
            <summary className="cursor-pointer text-sm font-medium">
              View sanitized SVG source
            </summary>
            <pre className="mt-3 max-h-80 overflow-auto rounded-lg bg-slate-100 p-3 text-xs dark:bg-slate-900">
              {safeSource}
            </pre>
          </details>
          <div className="flex flex-wrap gap-3">
            <ActionButton
              onClick={() =>
                void copyText(safeSource)
                  .then(() => setFeedback("Sanitized SVG copied."))
                  .catch((caught: unknown) =>
                    setFeedback(
                      caught instanceof Error ? caught.message : "Copy failed.",
                    ),
                  )
              }
            >
              Copy sanitized SVG
            </ActionButton>
            <ActionButton
              onClick={() =>
                saveText(safeSource, "sanitized.svg", "image/svg+xml")
              }
            >
              Download sanitized SVG
            </ActionButton>
          </div>
        </>
      ) : (
        <p className="text-sm text-slate-500">
          Choose a valid SVG to preview its sanitized content.
        </p>
      )}
      {feedback && (
        <p role="status" className="text-sm">
          {feedback}
        </p>
      )}
    </DesignerSection>
  );
}

function ImageColorExtractor() {
  const { image, error, selectFile } = useDesignerImage();
  const [colors, setColors] = useState<string[]>([]);
  const [status, setStatus] = useState("");

  async function extract() {
    if (!image) return;
    setStatus("");
    try {
      const bitmap = await createImageBitmap(image.file);
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 120 / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) throw new Error("Canvas processing is unavailable.");
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      setColors(
        extractDominantColors(
          context.getImageData(0, 0, canvas.width, canvas.height),
          6,
        ),
      );
    } catch (caught) {
      setStatus(
        caught instanceof Error
          ? caught.message
          : "Unable to sample image colors.",
      );
    }
  }

  return (
    <DesignerSection
      title="Extract a color palette from an image"
      description="A small local sample of the selected image is grouped by nearby colors. Transparent pixels are ignored."
    >
      <Field label="Choose an image">
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => {
            setColors([]);
            void selectFile(event.target.files?.[0]);
          }}
          className={fieldClass}
        />
      </Field>
      {image && (
        <Image
          src={image.url}
          alt="Selected image for local color extraction"
          width={800}
          height={600}
          unoptimized
          className="max-h-60 max-w-full rounded-xl object-contain"
        />
      )}
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      <button
        type="button"
        disabled={!image}
        onClick={() => void extract()}
        className="rounded-lg bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
      >
        Extract colors
      </button>
      {colors.length > 0 && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {colors.map((color) => {
              const rgb = parseHexColor(color);
              const rgbValue = `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
              return (
                <div
                  key={color}
                  className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800"
                >
                  <span
                    className="block h-20"
                    style={{ backgroundColor: color }}
                  />
                  <div className="space-y-2 p-2">
                    <button
                      type="button"
                      onClick={() =>
                        void copyText(color)
                          .then(() => setStatus(`Copied ${color}.`))
                          .catch((caught: unknown) =>
                            setStatus(
                              caught instanceof Error
                                ? caught.message
                                : "Copy failed.",
                            ),
                          )
                      }
                      className="block w-full text-left font-mono text-sm"
                    >
                      {color} <span className="sr-only">Copy HEX value</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void copyText(rgbValue)
                          .then(() => setStatus(`Copied ${rgbValue}.`))
                          .catch((caught: unknown) =>
                            setStatus(
                              caught instanceof Error
                                ? caught.message
                                : "Copy failed.",
                            ),
                          )
                      }
                      className="block w-full text-left font-mono text-xs text-slate-600 dark:text-slate-300"
                    >
                      {rgbValue} <span className="sr-only">Copy RGB value</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          <ActionButton
            onClick={() =>
              saveText(
                colors
                  .map((color) => {
                    const rgb = parseHexColor(color);
                    return `${color} — rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
                  })
                  .join("\n"),
                "image-color-palette.txt",
              )
            }
          >
            Download HEX and RGB palette
          </ActionButton>
        </>
      )}
      {status && (
        <p role="status" className="text-sm">
          {status}
        </p>
      )}
    </DesignerSection>
  );
}

const faviconSizes = [16, 32, 48, 180, 192, 512];

function FaviconGenerator() {
  const { image, error, selectFile } = useDesignerImage();
  const [status, setStatus] = useState("");
  const [working, setWorking] = useState(false);
  const markup = faviconSizes
    .map(
      (size) =>
        `<link rel="icon" type="image/png" sizes="${size}x${size}" href="/favicon-${size}.png">`,
    )
    .join("\n");

  async function makeIcons() {
    if (!image) return;
    setWorking(true);
    setStatus("");
    try {
      const bitmap = await createImageBitmap(image.file);
      const zip = new JSZip();
      for (const size of faviconSizes) {
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Canvas processing is unavailable.");
        const scale = Math.min(size / bitmap.width, size / bitmap.height);
        const width = Math.round(bitmap.width * scale);
        const height = Math.round(bitmap.height * scale);
        context.drawImage(
          bitmap,
          (size - width) / 2,
          (size - height) / 2,
          width,
          height,
        );
        const blob = await new Promise<Blob>((resolve, reject) =>
          canvas.toBlob(
            (result) =>
              result
                ? resolve(result)
                : reject(
                    new Error("Your browser could not create a PNG icon."),
                  ),
            "image/png",
          ),
        );
        zip.file(`favicon-${size}.png`, blob);
      }
      bitmap.close();
      zip.file("favicon-links.html", markup);
      const blob = await zip.generateAsync({ type: "blob" });
      saveBlob(blob, "favicons.zip");
      setStatus("Created six PNG icon sizes and an HTML markup file.");
    } catch (caught) {
      setStatus(
        caught instanceof Error
          ? caught.message
          : "Could not create favicon files.",
      );
    } finally {
      setWorking(false);
    }
  }

  return (
    <DesignerSection
      title="Generate favicon files"
      description="Create centered PNG icons at common browser, touch-icon, and app-icon sizes. Source images stay on your device."
    >
      <Field label="Choose an image">
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => void selectFile(event.target.files?.[0])}
          className={fieldClass}
        />
      </Field>
      {image && (
        <div className="flex flex-wrap items-end gap-3">
          {faviconSizes.map((size) => (
            <div key={size} className="text-center">
              <div
                className="mx-auto overflow-hidden rounded border border-slate-200"
                style={{
                  width: Math.min(size, 80),
                  height: Math.min(size, 80),
                }}
              >
                <Image
                  src={image.url}
                  alt=""
                  width={80}
                  height={80}
                  unoptimized
                  className="h-full w-full object-contain"
                />
              </div>
              <span className="mt-1 block text-xs text-slate-500">
                {size}px
              </span>
            </div>
          ))}
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      <button
        type="button"
        disabled={!image || working}
        onClick={() => void makeIcons()}
        className="rounded-lg bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
      >
        {working ? "Creating files…" : "Download favicon ZIP"}
      </button>
      <details>
        <summary className="cursor-pointer text-sm font-medium">
          HTML link markup
        </summary>
        <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-100 p-3 text-xs dark:bg-slate-900">
          {markup}
        </pre>
        <button
          type="button"
          className={`${buttonClass} mt-2`}
          onClick={() =>
            void copyText(markup)
              .then(() => setStatus("HTML markup copied."))
              .catch((caught: unknown) =>
                setStatus(
                  caught instanceof Error ? caught.message : "Copy failed.",
                ),
              )
          }
        >
          Copy markup
        </button>
      </details>
      {status && (
        <p role="status" className="text-sm">
          {status}
        </p>
      )}
    </DesignerSection>
  );
}

function QrDesignGenerator() {
  const [contentType, setContentType] = useState<
    "text" | "url" | "email" | "contact"
  >("text");
  const [text, setText] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [website, setWebsite] = useState("");
  const [foreground, setForeground] = useState("#111827");
  const [background, setBackground] = useState("#ffffff");
  const [size, setSize] = useState(512);
  const [svg, setSvg] = useState("");
  const [png, setPng] = useState("");
  const [error, setError] = useState("");
  const foregroundRgb = parseHexColor(foreground);
  const backgroundRgb = parseHexColor(background);
  const luminance = ({ r, g, b }: typeof foregroundRgb) => {
    const linear = [r, g, b].map((channel) => {
      const value = channel / 255;
      return value <= 0.04045
        ? value / 12.92
        : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  };
  const foregroundLuminance = luminance(foregroundRgb);
  const backgroundLuminance = luminance(backgroundRgb);
  const contrast =
    (Math.max(foregroundLuminance, backgroundLuminance) + 0.05) /
    (Math.min(foregroundLuminance, backgroundLuminance) + 0.05);
  const contrastPasses =
    foregroundLuminance < backgroundLuminance && contrast >= 4.5;

  function getValue() {
    if (contentType === "email") {
      if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
        throw new Error("Enter a valid email address.");
      return `mailto:${encodeURIComponent(email.trim())}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`;
    }
    if (contentType === "contact") {
      if (!contactName.trim()) throw new Error("Enter a contact name.");
      return `MECARD:N:${contactName.replace(/[;,:]/g, " ")};${phone.trim() ? `TEL:${phone.trim().replace(/[;,:]/g, "")};` : ""}${email.trim() ? `EMAIL:${email.trim().replace(/[;,:]/g, "")};` : ""}${website.trim() ? `URL:${website.trim().replace(/[;,:]/g, "")};` : ""};`;
    }
    if (!text.trim())
      throw new Error(
        `Enter ${contentType === "url" ? "a URL" : "text"} to encode.`,
      );
    if (contentType === "url") {
      let url: URL;
      try {
        url = new URL(text.trim());
      } catch {
        throw new Error(
          "Enter a complete URL beginning with https:// or http://.",
        );
      }
      if (!["http:", "https:"].includes(url.protocol))
        throw new Error("Only HTTP and HTTPS URLs are supported.");
      return url.toString();
    }
    return text.trim();
  }

  async function generate() {
    setError("");
    setSvg("");
    setPng("");
    try {
      const value = getValue();
      if (value.length > 2048)
        throw new Error("QR code content must be 2,048 characters or fewer.");
      const options = {
        width: size,
        margin: 3,
        errorCorrectionLevel: "H" as const,
        color: { dark: foreground, light: background },
      };
      const [svgResult, pngResult] = await Promise.all([
        QRCode.toString(value, { ...options, type: "svg" }),
        QRCode.toDataURL(value, options),
      ]);
      setSvg(svgResult);
      setPng(pngResult);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not generate this QR code.",
      );
    }
  }

  return (
    <DesignerSection
      title="Create a styled QR code"
      description="Encode text, an HTTP(S) URL, an email address, or a contact card. The QR code is generated locally. Scan it with another device to confirm it contains the intended information."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Content type">
          <select
            value={contentType}
            onChange={(event) => {
              setContentType(event.target.value as typeof contentType);
              setSvg("");
              setPng("");
            }}
            className={fieldClass}
          >
            <option value="text">Text</option>
            <option value="url">URL</option>
            <option value="email">Email</option>
            <option value="contact">Contact card</option>
          </select>
        </Field>
        <Field label={`Output size: ${size}px`}>
          <input
            type="range"
            min="256"
            max="1024"
            step="64"
            value={size}
            onChange={(event) => setSize(Number(event.target.value))}
            className="mt-3 w-full accent-violet-700"
          />
        </Field>
      </div>
      {contentType === "text" || contentType === "url" ? (
        <Field label={contentType === "url" ? "Complete URL" : "Text"}>
          <textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            maxLength={2048}
            rows={3}
            className={fieldClass}
          />
        </Field>
      ) : null}
      {contentType === "email" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email address">
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={fieldClass}
            />
          </Field>
          <Field label="Optional subject">
            <input
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              className={fieldClass}
            />
          </Field>
        </div>
      )}
      {contentType === "contact" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Contact name">
            <input
              value={contactName}
              onChange={(event) => setContactName(event.target.value)}
              className={fieldClass}
            />
          </Field>
          <Field label="Phone">
            <input
              type="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              className={fieldClass}
            />
          </Field>
          <Field label="Email">
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={fieldClass}
            />
          </Field>
          <Field label="Website URL">
            <input
              value={website}
              onChange={(event) => setWebsite(event.target.value)}
              className={fieldClass}
            />
          </Field>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Foreground">
          <input
            type="color"
            value={foreground}
            onChange={(event) => setForeground(event.target.value)}
            className={`${fieldClass} h-11 p-1`}
          />
        </Field>
        <Field label="Background">
          <input
            type="color"
            value={background}
            onChange={(event) => setBackground(event.target.value)}
            className={`${fieldClass} h-11 p-1`}
          />
        </Field>
      </div>
      <p
        role="status"
        className={`rounded-lg p-3 text-sm ${contrastPasses ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200" : "bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-100"}`}
      >
        Foreground/background contrast: {contrast.toFixed(2)}:1.{" "}
        {contrastPasses
          ? "This color pair has strong contrast, but scan the exported code on another device."
          : "Use a darker foreground and lighter background for more reliable scanning."}
      </p>
      <button
        type="button"
        onClick={() => void generate()}
        className="rounded-lg bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white"
      >
        Generate QR code
      </button>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      {png && svg && (
        <div className="flex flex-wrap items-center gap-5 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <Image
            src={png}
            alt="Generated QR code preview"
            width={256}
            height={256}
            unoptimized
          />
          <div className="flex flex-col gap-3">
            <ActionButton
              onClick={() => {
                const link = document.createElement("a");
                link.href = png;
                link.download = "daros-qr-code.png";
                link.click();
              }}
            >
              Download PNG
            </ActionButton>
            <ActionButton
              onClick={() =>
                saveText(svg, "daros-qr-code.svg", "image/svg+xml")
              }
            >
              Download SVG
            </ActionButton>
          </div>
        </div>
      )}
    </DesignerSection>
  );
}

function GlassmorphismGenerator() {
  const [blur, setBlur] = useState(16);
  const [opacity, setOpacity] = useState(22);
  const [borderOpacity, setBorderOpacity] = useState(42);
  const [shadow, setShadow] = useState(20);
  const [feedback, setFeedback] = useState("");
  const background = `rgba(255, 255, 255, ${opacity / 100})`;
  const borderColor = `rgba(255, 255, 255, ${borderOpacity / 100})`;
  const css = `background: ${background};\nbackdrop-filter: blur(${blur}px);\n-webkit-backdrop-filter: blur(${blur}px);\nborder: 1px solid ${borderColor};\nbox-shadow: 0 8px 32px rgba(15, 23, 42, ${shadow / 100});`;

  return (
    <DesignerSection
      title="Create a glass effect"
      description="Tune blur, transparency, border, and shadow. The background pattern helps you judge contrast."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {[
          ["Background transparency", opacity, setOpacity, 0, 90],
          ["Backdrop blur", blur, setBlur, 0, 40],
          ["Border opacity", borderOpacity, setBorderOpacity, 0, 100],
          ["Shadow strength", shadow, setShadow, 0, 60],
        ].map(([label, value, setter, min, max]) => (
          <Field
            key={label as string}
            label={`${label}: ${value}${label === "Backdrop blur" ? "px" : "%"}`}
          >
            <input
              type="range"
              min={min as number}
              max={max as number}
              value={value as number}
              onChange={(event) =>
                (setter as (value: number) => void)(Number(event.target.value))
              }
              className="mt-3 w-full accent-violet-700"
            />
          </Field>
        ))}
      </div>
      <div className="flex min-h-56 items-center justify-center rounded-2xl bg-[radial-gradient(circle_at_20%_20%,#f472b6,transparent_35%),radial-gradient(circle_at_80%_70%,#38bdf8,transparent_35%),linear-gradient(135deg,#312e81,#0f172a)] p-8">
        <div
          className="rounded-2xl p-8 text-center text-white"
          style={{
            background,
            backdropFilter: `blur(${blur}px)`,
            WebkitBackdropFilter: `blur(${blur}px)`,
            border: `1px solid ${borderColor}`,
            boxShadow: `0 8px 32px rgba(15, 23, 42, ${shadow / 100})`,
          }}
        >
          <h3 className="text-xl font-semibold">Glass preview</h3>
          <p className="mt-2 text-sm">Background blur and translucency</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <ActionButton
          onClick={() =>
            void copyText(css)
              .then(() => setFeedback("CSS copied."))
              .catch((caught: unknown) =>
                setFeedback(
                  caught instanceof Error ? caught.message : "Copy failed.",
                ),
              )
          }
        >
          Copy CSS
        </ActionButton>
        <pre className="overflow-x-auto rounded-lg bg-slate-100 p-3 text-xs dark:bg-slate-900">
          {css}
        </pre>
      </div>
      {feedback && (
        <p role="status" className="text-sm">
          {feedback}
        </p>
      )}
    </DesignerSection>
  );
}

function NeumorphismGenerator() {
  const [color, setColor] = useState("#e0e5ec");
  const [distance, setDistance] = useState(12);
  const [blur, setBlur] = useState(24);
  const [inset, setInset] = useState(false);
  const [shape, setShape] = useState<"rounded" | "circle">("rounded");
  const [feedback, setFeedback] = useState("");
  const shadows = `${inset ? "inset " : ""}${distance}px ${distance}px ${blur}px #bec3c9, ${inset ? "inset " : ""}-${distance}px -${distance}px ${blur}px #ffffff`;
  const css = `background: ${color};\nborder-radius: ${shape === "circle" ? "50%" : "24px"};\nbox-shadow: ${shadows};`;

  return (
    <DesignerSection
      title="Build a neumorphic surface"
      description="Adjust the surface, paired light and dark shadows, shape, and inset or raised appearance."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Surface color">
          <input
            type="color"
            value={color}
            onChange={(event) => setColor(event.target.value)}
            className={`${fieldClass} h-11 p-1`}
          />
        </Field>
        <Field label="Shape">
          <select
            value={shape}
            onChange={(event) => setShape(event.target.value as typeof shape)}
            className={fieldClass}
          >
            <option value="rounded">Rounded rectangle</option>
            <option value="circle">Circle</option>
          </select>
        </Field>
        <Field label={`Shadow distance: ${distance}px`}>
          <input
            type="range"
            min="2"
            max="30"
            value={distance}
            onChange={(event) => setDistance(Number(event.target.value))}
            className="mt-3 w-full accent-violet-700"
          />
        </Field>
        <Field label={`Shadow blur: ${blur}px`}>
          <input
            type="range"
            min="4"
            max="48"
            value={blur}
            onChange={(event) => setBlur(Number(event.target.value))}
            className="mt-3 w-full accent-violet-700"
          />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={inset}
          onChange={(event) => setInset(event.target.checked)}
        />{" "}
        Inset effect
      </label>
      <div
        className="flex min-h-56 items-center justify-center rounded-2xl p-8"
        style={{ backgroundColor: color }}
      >
        <div
          className="grid size-40 place-items-center text-center font-medium text-slate-600"
          style={{
            borderRadius: shape === "circle" ? "50%" : "24px",
            boxShadow: shadows,
          }}
        >
          Soft UI
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <ActionButton
          onClick={() =>
            void copyText(css)
              .then(() => setFeedback("CSS copied."))
              .catch((caught: unknown) =>
                setFeedback(
                  caught instanceof Error ? caught.message : "Copy failed.",
                ),
              )
          }
        >
          Copy CSS
        </ActionButton>
        <pre className="overflow-x-auto rounded-lg bg-slate-100 p-3 text-xs dark:bg-slate-900">
          {css}
        </pre>
      </div>
      {feedback && (
        <p role="status" className="text-sm">
          {feedback}
        </p>
      )}
    </DesignerSection>
  );
}

function ImageCropper() {
  const { image, error, selectFile } = useDesignerImage();
  const [ratio, setRatio] = useState("Free");
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [working, setWorking] = useState(false);
  const [status, setStatus] = useState("");
  const freeAspect =
    image &&
    (rotation % 180 === 0
      ? image.width / image.height
      : image.height / image.width);
  const previewAspect = ratioOptions[ratio] ?? freeAspect ?? 1;

  async function crop() {
    if (!image) return;
    setWorking(true);
    setStatus("");
    let bitmap: ImageBitmap | undefined;
    let rotatedCanvas: HTMLCanvasElement | undefined;
    try {
      bitmap = await createImageBitmap(image.file);
      const radians = (rotation * Math.PI) / 180;
      const rotatedWidth = Math.ceil(
        Math.abs(bitmap.width * Math.cos(radians)) +
          Math.abs(bitmap.height * Math.sin(radians)),
      );
      const rotatedHeight = Math.ceil(
        Math.abs(bitmap.width * Math.sin(radians)) +
          Math.abs(bitmap.height * Math.cos(radians)),
      );
      if (rotatedWidth * rotatedHeight > MAX_IMAGE_PIXELS)
        throw new Error(
          "Rotated image exceeds the 40-megapixel processing limit.",
        );
      rotatedCanvas = document.createElement("canvas");
      rotatedCanvas.width = rotatedWidth;
      rotatedCanvas.height = rotatedHeight;
      const rotatedContext = rotatedCanvas.getContext("2d");
      if (!rotatedContext) throw new Error("Canvas processing is unavailable.");
      rotatedContext.translate(rotatedWidth / 2, rotatedHeight / 2);
      rotatedContext.rotate(radians);
      rotatedContext.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
      bitmap.close();
      const targetRatio = ratioOptions[ratio];
      let cropWidth = rotatedWidth / zoom;
      let cropHeight = rotatedHeight / zoom;
      if (targetRatio) {
        if (cropWidth / cropHeight > targetRatio)
          cropWidth = cropHeight * targetRatio;
        else cropHeight = cropWidth / targetRatio;
      }
      const outScale = Math.min(1, 3000 / Math.max(cropWidth, cropHeight));
      const output = document.createElement("canvas");
      output.width = Math.max(1, Math.round(cropWidth * outScale));
      output.height = Math.max(1, Math.round(cropHeight * outScale));
      const context = output.getContext("2d");
      if (!context) throw new Error("Canvas processing is unavailable.");
      context.drawImage(
        rotatedCanvas,
        (rotatedWidth - cropWidth) / 2,
        (rotatedHeight - cropHeight) / 2,
        cropWidth,
        cropHeight,
        0,
        0,
        output.width,
        output.height,
      );
      const blob = await new Promise<Blob>((resolve, reject) =>
        output.toBlob(
          (result) =>
            result
              ? resolve(result)
              : reject(
                  new Error("Your browser could not export the cropped image."),
                ),
          "image/png",
        ),
      );
      saveBlob(blob, "cropped-image.png");
      setStatus(`Saved a ${output.width} × ${output.height} PNG.`);
      output.width = 0;
      output.height = 0;
    } catch (caught) {
      setStatus(
        caught instanceof Error ? caught.message : "Image cropping failed.",
      );
    } finally {
      bitmap?.close();
      if (rotatedCanvas) {
        rotatedCanvas.width = 0;
        rotatedCanvas.height = 0;
      }
      setWorking(false);
    }
  }

  return (
    <DesignerSection
      title="Crop and rotate an image"
      description="Choose an aspect-ratio preset, zoom around the center, and rotate in 90-degree increments. Processing and export stay in the browser."
    >
      <Field label="Choose a JPEG, PNG, or WebP image">
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => {
            setStatus("");
            void selectFile(event.target.files?.[0]);
          }}
          className={fieldClass}
        />
      </Field>
      {image && (
        <div
          className="relative mx-auto w-full max-w-2xl overflow-hidden rounded-xl border border-violet-500 bg-slate-100 dark:bg-slate-900"
          style={{
            maxWidth: `min(100%, ${Math.round(320 * previewAspect)}px)`,
            aspectRatio: String(previewAspect),
          }}
        >
          <Image
            src={image.url}
            alt="Centered crop preview"
            fill
            sizes="(max-width: 672px) 100vw, 672px"
            unoptimized
            className="object-cover"
            style={{ transform: `scale(${zoom}) rotate(${rotation}deg)` }}
          />
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Aspect ratio">
          <select
            value={ratio}
            onChange={(event) => setRatio(event.target.value)}
            className={fieldClass}
          >
            {Object.keys(ratioOptions).map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </Field>
        <Field label={`Zoom: ${zoom.toFixed(1)}×`}>
          <input
            type="range"
            min="1"
            max="3"
            step="0.1"
            value={zoom}
            onChange={(event) => setZoom(Number(event.target.value))}
            className="mt-3 w-full accent-violet-700"
          />
        </Field>
        <Field label={`Rotation: ${rotation}°`}>
          <select
            value={rotation}
            onChange={(event) => setRotation(Number(event.target.value))}
            className={fieldClass}
          >
            <option value="0">0°</option>
            <option value="90">90°</option>
            <option value="180">180°</option>
            <option value="270">270°</option>
          </select>
        </Field>
      </div>
      <button
        type="button"
        disabled={!image || working}
        onClick={() => void crop()}
        className="rounded-lg bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
      >
        {working ? "Processing locally…" : "Crop and download PNG"}
      </button>
      {status && (
        <p role="status" className="text-sm">
          {status}
        </p>
      )}
    </DesignerSection>
  );
}

function ImageBackgroundRemover() {
  const { image, error, selectFile } = useDesignerImage();
  const engine = useLocalModel("portrait-cutout");
  const [status, setStatus] = useState("");
  const outputUrl = engine.resultUrl;

  function remove() {
    if (!image || engine.status !== "ready") return;
    setStatus("");
    engine.removeBackground(image.file);
  }

  function download() {
    if (!(engine.result instanceof Blob)) return;
    saveBlob(engine.result, "portrait-background-removed.png");
    setStatus("Transparent PNG downloaded.");
  }

  return (
    <DesignerSection
      title="Remove a portrait background locally"
      description="This tool uses MODNet portrait matting—not general object segmentation. Expect best results with a person clearly separated from the background."
    >
      <LocalModelPanel modelKey="portrait-cutout" engine={engine} />
      <Field label="Choose a JPEG, PNG, or WebP portrait">
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => {
            engine.clearResult();
            setStatus("");
            void selectFile(event.target.files?.[0]);
          }}
          className={fieldClass}
        />
      </Field>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      {image && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <h3 className="mb-2 text-sm font-semibold">Original</h3>
            <Image
              src={image.url}
              alt="Original portrait before background removal"
              width={800}
              height={600}
              unoptimized
              className="max-h-72 rounded-xl object-contain"
            />
          </div>
          {outputUrl && (
            <div>
              <h3 className="mb-2 text-sm font-semibold">Transparent result</h3>
              <Image
                src={outputUrl}
                alt="Portrait with locally removed background"
                width={800}
                height={600}
                unoptimized
                className="max-h-72 rounded-xl bg-[linear-gradient(45deg,#cbd5e1_25%,transparent_25%),linear-gradient(-45deg,#cbd5e1_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#cbd5e1_75%),linear-gradient(-45deg,transparent_75%,#cbd5e1_75%)] bg-[length:20px_20px] bg-[position:0_0,0_10px,10px_-10px,-10px_0px] object-contain"
              />
            </div>
          )}
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={!image || engine.status !== "ready"}
          onClick={remove}
          className="rounded-lg bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
        >
          {engine.status === "running"
            ? "Removing background…"
            : "Remove background"}
        </button>
        {outputUrl && (
          <button type="button" onClick={download} className={buttonClass}>
            Download transparent PNG
          </button>
        )}
      </div>
      {status && (
        <p role="status" className="text-sm">
          {status}
        </p>
      )}
    </DesignerSection>
  );
}

const designerTools: Record<string, () => React.ReactNode> = {
  "color-picker": ColorPicker,
  "color-palette-generator": PaletteGenerator,
  "css-gradient-generator": GradientGenerator,
  "font-pairing-tool": FontPairing,
  "css-box-shadow-generator": BoxShadowGenerator,
  "css-border-radius-generator": BorderRadiusGenerator,
  "css-button-generator": ButtonGenerator,
  "svg-viewer": SvgViewer,
  "image-color-extractor": ImageColorExtractor,
  "favicon-generator": FaviconGenerator,
  "qr-design-generator": QrDesignGenerator,
  "css-glassmorphism-generator": GlassmorphismGenerator,
  "css-neumorphism-generator": NeumorphismGenerator,
  "image-cropper": ImageCropper,
  "image-background-remover": ImageBackgroundRemover,
};

export function DesignerTool({ slug }: { slug: string }) {
  const Tool = designerTools[slug];
  if (!Tool) {
    return (
      <p
        role="alert"
        className="rounded-xl border border-red-200 p-4 text-sm text-red-700"
      >
        This designer tool is not available.
      </p>
    );
  }
  return <Tool />;
}
