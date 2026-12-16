"use client";

import JsBarcode from "jsbarcode";
import Image from "next/image";
import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { MarkdownPreview } from "@/components/markdown-preview";
import { getColorFormats, parseMarkdown } from "@/lib/developer";
import {
  compareTextLines,
  createPassword,
  validateBarcodeValue,
  type BarcodeFormat,
  type PasswordOptions,
} from "@/lib/productivity";
import { textStats } from "@/lib/text";

const fieldClass =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-200 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:ring-violet-900";
const buttonClass =
  "rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButtonClass =
  "rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800";
const textLimit = 100_000;

function downloadText(content: string, filename: string, type = "text/plain") {
  const url = URL.createObjectURL(
    new Blob([content], { type: `${type};charset=utf-8` }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Message({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="text-sm text-rose-700 dark:text-rose-300">
      {children}
    </p>
  );
}

function ToolHeading({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="mb-5">
      <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
        {title}
      </h2>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        {description}
      </p>
    </div>
  );
}

export function ProductivityTool({ slug }: { slug: string }) {
  const [feedback, setFeedback] = useState("");
  const [qrText, setQrText] = useState("https://daros360tools.com");
  const [qrImage, setQrImage] = useState("");
  const [qrError, setQrError] = useState("");
  const [barcodeText, setBarcodeText] = useState("DAROS-360-TOOLS-2026");
  const [barcodeFormat, setBarcodeFormat] = useState<BarcodeFormat>("CODE128");
  const [barcodeError, setBarcodeError] = useState("");
  const barcodeCanvas = useRef<HTMLCanvasElement>(null);
  const [passwordLength, setPasswordLength] = useState(16);
  const [passwordOptions, setPasswordOptions] = useState<PasswordOptions>({
    upper: true,
    lower: true,
    numbers: true,
    symbols: true,
  });
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [colorValue, setColorValue] = useState("#7c3aed");
  const [gradientStart, setGradientStart] = useState("#7c3aed");
  const [gradientEnd, setGradientEnd] = useState("#ec4899");
  const [gradientAngle, setGradientAngle] = useState(135);
  const [counterText, setCounterText] = useState("");
  const [originalText, setOriginalText] = useState("");
  const [revisedText, setRevisedText] = useState("");
  const [markdown, setMarkdown] = useState(
    "## A simple Markdown editor\n\nWrite on the left, preview on the right.\n\n- Edit instantly\n- Download as a Markdown file",
  );

  useEffect(() => {
    const validation = validateBarcodeValue(barcodeText, barcodeFormat);
    const canvas = barcodeCanvas.current;
    if (validation || !canvas) return;
    const frame = window.requestAnimationFrame(() => {
      try {
        JsBarcode(canvas, barcodeText.trim(), {
          format: barcodeFormat,
          width: 2,
          height: 110,
          displayValue: true,
          margin: 12,
          lineColor: "#111827",
          background: "#ffffff",
        });
      } catch (error) {
        setBarcodeError(
          error instanceof Error
            ? error.message
            : "The barcode could not be generated.",
        );
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [barcodeFormat, barcodeText]);

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setFeedback("Copied to clipboard.");
    } catch {
      setFeedback(
        "Clipboard access is unavailable. Check your browser permissions.",
      );
    }
  }

  function generateQr() {
    const value = qrText.trim();
    if (!value) {
      setQrError("Enter text or a URL to create a QR code.");
      setQrImage("");
      return;
    }
    if (value.length > 2048) {
      setQrError("QR code content must be 2,048 characters or fewer.");
      setQrImage("");
      return;
    }
    void QRCode.toDataURL(value, {
      width: 512,
      margin: 2,
      errorCorrectionLevel: "M",
    })
      .then((image) => {
        setQrImage(image);
        setQrError("");
      })
      .catch((error: unknown) => {
        setQrImage("");
        setQrError(
          error instanceof Error
            ? error.message
            : "The QR code could not be generated.",
        );
      });
  }

  const colorFormats = (() => {
    try {
      return getColorFormats(colorValue);
    } catch {
      return null;
    }
  })();
  const startFormats = (() => {
    try {
      return getColorFormats(gradientStart);
    } catch {
      return null;
    }
  })();
  const endFormats = (() => {
    try {
      return getColorFormats(gradientEnd);
    } catch {
      return null;
    }
  })();
  const gradientCss =
    startFormats && endFormats
      ? `linear-gradient(${gradientAngle}deg, ${startFormats.hex}, ${endFormats.hex})`
      : "";
  const stats = textStats(counterText);
  let diff: ReturnType<typeof compareTextLines> = [];
  let diffError = "";
  try {
    diff = compareTextLines(originalText, revisedText);
  } catch (error) {
    diffError =
      error instanceof Error
        ? error.message
        : "The text could not be compared.";
  }
  let markdownBlocks = null;
  let markdownError = "";
  if (markdown.length <= textLimit) {
    try {
      markdownBlocks = parseMarkdown(markdown);
    } catch (error) {
      markdownError =
        error instanceof Error
          ? error.message
          : "The Markdown could not be previewed.";
    }
  }

  if (slug === "qr-code-generator") {
    return (
      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <ToolHeading
            title="QR Code Generator"
            description="Create a shareable QR code from text or a URL, right in your browser."
          />
          <label htmlFor="qr-text" className="mb-2 block text-sm font-semibold">
            Text or URL
          </label>
          <textarea
            id="qr-text"
            maxLength={2049}
            value={qrText}
            onChange={(event) => {
              setQrText(event.target.value);
              setQrError("");
            }}
            className={`${fieldClass} min-h-40 resize-y`}
          />
          <p className="mt-2 text-xs text-slate-500">
            {qrText.length.toLocaleString()} / 2,048 characters
          </p>
          <button
            type="button"
            onClick={generateQr}
            className={`${buttonClass} mt-4`}
          >
            Generate QR code
          </button>
          {qrError && (
            <div className="mt-3">
              <Message>{qrError}</Message>
            </div>
          )}
        </div>
        <div className="grid min-h-72 place-items-center rounded-xl border border-dashed border-slate-300 p-5 dark:border-slate-700">
          {qrImage ? (
            <div className="text-center">
              <Image
                src={qrImage}
                alt="Generated QR code"
                width={208}
                height={208}
                unoptimized
                className="mx-auto size-52"
              />
              <a
                href={qrImage}
                download="daros-360-tools-qr-code.png"
                className={`${secondaryButtonClass} mt-4 inline-block`}
              >
                Download PNG
              </a>
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              Your QR code preview appears here.
            </p>
          )}
        </div>
      </div>
    );
  }

  if (slug === "barcode-generator") {
    const validation = validateBarcodeValue(barcodeText, barcodeFormat);
    return (
      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <ToolHeading
            title="Barcode Generator"
            description="Generate Code 128 or validated EAN-13 barcodes and download them as PNG."
          />
          <label
            htmlFor="barcode-format"
            className="mb-2 block text-sm font-semibold"
          >
            Barcode format
          </label>
          <select
            id="barcode-format"
            value={barcodeFormat}
            onChange={(event) => {
              setBarcodeFormat(event.target.value as BarcodeFormat);
              setBarcodeError("");
            }}
            className={fieldClass}
          >
            <option value="CODE128">Code 128</option>
            <option value="EAN13">EAN-13</option>
          </select>
          <label
            htmlFor="barcode-value"
            className="mb-2 mt-4 block text-sm font-semibold"
          >
            Value
          </label>
          <input
            id="barcode-value"
            value={barcodeText}
            maxLength={80}
            onChange={(event) => {
              setBarcodeText(event.target.value);
              setBarcodeError("");
            }}
            className={fieldClass}
            placeholder={
              barcodeFormat === "EAN13" ? "5901234123457" : "Your reference"
            }
          />
          {validation && (
            <div className="mt-3">
              <Message>{validation}</Message>
            </div>
          )}
          {barcodeError && (
            <div className="mt-3">
              <Message>{barcodeError}</Message>
            </div>
          )}
        </div>
        <div className="grid min-h-72 content-center justify-items-center rounded-xl border border-dashed border-slate-300 p-5 dark:border-slate-700">
          {validation || barcodeError ? (
            <p className="text-sm text-slate-500">
              A valid barcode preview will appear here.
            </p>
          ) : (
            <>
              <canvas
                ref={barcodeCanvas}
                aria-label="Generated barcode preview"
                className="max-w-full"
              />
              <button
                type="button"
                onClick={() => {
                  if (barcodeCanvas.current) {
                    const link = document.createElement("a");
                    link.href = barcodeCanvas.current.toDataURL("image/png");
                    link.download = "daros-360-tools-barcode.png";
                    link.hidden = true;
                    document.body.append(link);
                    link.click();
                    link.remove();
                  }
                }}
                className={`${secondaryButtonClass} mt-4`}
              >
                Download PNG
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  if (slug === "password-generator") {
    return (
      <div className="max-w-2xl">
        <ToolHeading
          title="Password Generator"
          description="Create a strong random password locally with your preferred character sets."
        />
        <label
          htmlFor="password-length"
          className="block text-sm font-semibold"
        >
          Length: {passwordLength}
        </label>
        <input
          id="password-length"
          type="range"
          min="8"
          max="64"
          value={passwordLength}
          onChange={(event) => setPasswordLength(Number(event.target.value))}
          className="mt-2 w-full accent-violet-600"
        />
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(
            [
              ["upper", "Uppercase"],
              ["lower", "Lowercase"],
              ["numbers", "Numbers"],
              ["symbols", "Symbols"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={passwordOptions[key]}
                onChange={(event) =>
                  setPasswordOptions((current) => ({
                    ...current,
                    [key]: event.target.checked,
                  }))
                }
                className="accent-violet-600"
              />
              {label}
            </label>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            try {
              setPassword(createPassword(passwordLength, passwordOptions));
              setPasswordError("");
            } catch (error) {
              setPassword("");
              setPasswordError(
                error instanceof Error
                  ? error.message
                  : "The password could not be generated.",
              );
            }
          }}
          className={`${buttonClass} mt-5`}
        >
          Generate password
        </button>
        {passwordError && (
          <div className="mt-3">
            <Message>{passwordError}</Message>
          </div>
        )}
        {password && (
          <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-950">
            <code className="min-w-0 flex-1 break-all font-semibold">
              {password}
            </code>
            <button
              type="button"
              onClick={() => void copy(password)}
              className="text-sm font-semibold text-violet-700 dark:text-violet-300"
            >
              Copy
            </button>
          </div>
        )}
        {feedback && (
          <p role="status" className="mt-3 text-sm text-slate-500">
            {feedback}
          </p>
        )}
      </div>
    );
  }

  if (slug === "color-picker") {
    return (
      <div className="max-w-2xl">
        <ToolHeading
          title="Color Picker"
          description="Choose a color visually or enter HEX, RGB, or HSL to see all formats."
        />
        <div className="flex flex-wrap items-center gap-4">
          <input
            aria-label="Choose a color"
            type="color"
            value={colorFormats?.hex ?? "#7c3aed"}
            onChange={(event) => setColorValue(event.target.value)}
            className="size-16 cursor-pointer rounded-lg border-0 bg-transparent p-0"
          />
          <label className="min-w-56 flex-1">
            <span className="mb-2 block text-sm font-semibold">
              Color value
            </span>
            <input
              aria-label="Color value"
              value={colorValue}
              onChange={(event) => setColorValue(event.target.value)}
              className={fieldClass}
              placeholder="#7c3aed or rgb(124, 58, 237)"
            />
          </label>
        </div>
        {colorFormats ? (
          <div className="mt-5 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
            <div
              className="mb-4 h-20 rounded-lg"
              style={{ backgroundColor: colorFormats.hex }}
            />
            <div className="grid gap-3 sm:grid-cols-3">
              {Object.entries(colorFormats).map(([format, value]) => (
                <button
                  type="button"
                  key={format}
                  onClick={() => void copy(value)}
                  className={`${secondaryButtonClass} text-left`}
                >
                  <span className="block text-xs uppercase text-slate-500">
                    {format}
                  </span>
                  <code className="mt-1 block break-all">{value}</code>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-3">
            <Message>Enter a valid HEX, RGB, or HSL color value.</Message>
          </div>
        )}
        {feedback && (
          <p role="status" className="mt-3 text-sm text-slate-500">
            {feedback}
          </p>
        )}
      </div>
    );
  }

  if (slug === "gradient-generator") {
    return (
      <div className="max-w-3xl">
        <ToolHeading
          title="Gradient Generator"
          description="Build a CSS linear gradient, preview it, and copy or download the CSS."
        />
        <div className="grid gap-4 sm:grid-cols-2">
          {(
            [
              {
                label: "Start color",
                value: gradientStart,
                setter: setGradientStart,
              },
              {
                label: "End color",
                value: gradientEnd,
                setter: setGradientEnd,
              },
            ] as const
          ).map(({ label, value, setter }) => (
            <label key={label} className="text-sm font-semibold">
              {label}
              <input
                type="text"
                value={value}
                onChange={(event) => {
                  setter(event.target.value);
                }}
                className={`${fieldClass} mt-2`}
              />
            </label>
          ))}
          <label className="text-sm font-semibold sm:col-span-2">
            Angle: {gradientAngle}°
            <input
              type="range"
              min="0"
              max="360"
              value={gradientAngle}
              onChange={(event) => setGradientAngle(Number(event.target.value))}
              className="mt-2 w-full accent-violet-600"
            />
          </label>
        </div>
        {gradientCss ? (
          <>
            <div
              aria-label="Gradient preview"
              className="mt-5 h-40 rounded-xl border border-slate-200 dark:border-slate-700"
              style={{ background: gradientCss }}
            />
            <pre className="mt-4 overflow-auto rounded-xl bg-slate-950 p-4 text-sm text-slate-100">
              <code>{`background: ${gradientCss};`}</code>
            </pre>
            <div className="mt-3 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => void copy(`background: ${gradientCss};`)}
                className={buttonClass}
              >
                Copy CSS
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadText(
                    `background: ${gradientCss};\n`,
                    "daros-360-tools-gradient.css",
                    "text/css",
                  )
                }
                className={secondaryButtonClass}
              >
                Download CSS
              </button>
            </div>
          </>
        ) : (
          <div className="mt-3">
            <Message>Enter valid HEX, RGB, or HSL colors.</Message>
          </div>
        )}
        {feedback && (
          <p role="status" className="mt-3 text-sm text-slate-500">
            {feedback}
          </p>
        )}
      </div>
    );
  }

  if (slug === "word-character-counter") {
    return (
      <div>
        <ToolHeading
          title="Word and Character Counter"
          description="Track words, characters, sentences, paragraphs, and lines as you type."
        />
        <textarea
          aria-label="Text to count"
          value={counterText}
          maxLength={textLimit}
          onChange={(event) => setCounterText(event.target.value)}
          className={`${fieldClass} min-h-64 resize-y`}
          placeholder="Paste or type your text here..."
        />
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {Object.entries({
            Words: stats.words,
            Characters: stats.characters,
            "Without spaces": stats.charactersWithoutSpaces,
            Sentences: stats.sentences,
            Paragraphs: stats.paragraphs,
            Lines: stats.lines,
          }).map(([label, value]) => (
            <div
              key={label}
              className="rounded-xl bg-slate-50 p-4 dark:bg-slate-950"
            >
              <p className="text-xs text-slate-500">{label}</p>
              <p className="mt-1 text-xl font-bold">{value.toLocaleString()}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void copy(counterText)}
            className={secondaryButtonClass}
          >
            Copy text
          </button>
          <button
            type="button"
            onClick={() => setCounterText("")}
            className={secondaryButtonClass}
          >
            Clear
          </button>
        </div>
        {feedback && (
          <p role="status" className="mt-3 text-sm text-slate-500">
            {feedback}
          </p>
        )}
      </div>
    );
  }

  if (slug === "text-comparison-tool") {
    const diffText = diff
      .map(
        (line) =>
          `${line.type === "added" ? "+" : line.type === "removed" ? "-" : " "}${line.text}`,
      )
      .join("\n");
    return (
      <div>
        <ToolHeading
          title="Text Comparison Tool"
          description="Compare two texts line by line. Added lines are green; removed lines are red."
        />
        <div className="grid gap-4 lg:grid-cols-2">
          <label className="text-sm font-semibold">
            Original text
            <textarea
              value={originalText}
              onChange={(event) => {
                setOriginalText(event.target.value);
              }}
              maxLength={textLimit}
              className={`${fieldClass} mt-2 min-h-48 resize-y`}
              placeholder="Paste the original text..."
            />
          </label>
          <label className="text-sm font-semibold">
            Revised text
            <textarea
              value={revisedText}
              onChange={(event) => {
                setRevisedText(event.target.value);
              }}
              maxLength={textLimit}
              className={`${fieldClass} mt-2 min-h-48 resize-y`}
              placeholder="Paste the revised text..."
            />
          </label>
        </div>
        {diffError && (
          <div className="mt-3">
            <Message>{diffError}</Message>
          </div>
        )}
        <div
          aria-label="Text comparison results"
          className="mt-5 max-h-96 overflow-auto rounded-xl border border-slate-200 p-4 font-mono text-sm dark:border-slate-700"
        >
          {diff.length ? (
            diff.map((line, index) => (
              <div
                key={`${index}-${line.type}`}
                className={`whitespace-pre-wrap px-2 py-0.5 ${
                  line.type === "added"
                    ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
                    : line.type === "removed"
                      ? "bg-rose-50 text-rose-800 dark:bg-rose-950 dark:text-rose-200"
                      : "text-slate-700 dark:text-slate-200"
                }`}
              >
                <span className="mr-2 select-none">
                  {line.type === "added"
                    ? "+"
                    : line.type === "removed"
                      ? "−"
                      : " "}
                </span>
                {line.text || "\u00a0"}
              </div>
            ))
          ) : (
            <p className="text-slate-500">
              Enter text in either field to see a comparison.
            </p>
          )}
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void copy(diffText)}
            className={secondaryButtonClass}
          >
            Copy comparison
          </button>
          <button
            type="button"
            onClick={() =>
              downloadText(diffText, "daros-360-tools-text-diff.txt")
            }
            className={secondaryButtonClass}
          >
            Download comparison
          </button>
          <button
            type="button"
            onClick={() => {
              setOriginalText("");
              setRevisedText("");
            }}
            className={secondaryButtonClass}
          >
            Clear
          </button>
        </div>
        {feedback && (
          <p role="status" className="mt-3 text-sm text-slate-500">
            {feedback}
          </p>
        )}
      </div>
    );
  }

  if (slug === "markdown-editor") {
    const previewBlocks = markdown.length <= textLimit ? markdownBlocks : null;
    return (
      <div>
        <ToolHeading
          title="Markdown Editor"
          description="Write Markdown and preview it instantly. Download your source as a .md file."
        />
        <div className="grid gap-4 lg:grid-cols-2">
          <label className="text-sm font-semibold">
            Markdown
            <textarea
              aria-label="Markdown source"
              value={markdown}
              maxLength={textLimit + 1}
              onChange={(event) => {
                setMarkdown(event.target.value);
              }}
              className={`${fieldClass} mt-2 min-h-80 resize-y font-mono`}
              placeholder="# Start writing..."
            />
          </label>
          <div>
            <p className="mb-2 text-sm font-semibold">Live preview</p>
            <MarkdownPreview blocks={previewBlocks} />
          </div>
        </div>
        {markdown.length > textLimit && (
          <div className="mt-3">
            <Message>
              Markdown is limited to 100,000 characters for a responsive
              preview.
            </Message>
          </div>
        )}
        {markdownError && (
          <div className="mt-3">
            <Message>{markdownError}</Message>
          </div>
        )}
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void copy(markdown)}
            className={secondaryButtonClass}
          >
            Copy Markdown
          </button>
          <button
            type="button"
            onClick={() =>
              downloadText(
                markdown,
                "daros-360-tools-document.md",
                "text/markdown",
              )
            }
            className={buttonClass}
          >
            Download .md
          </button>
          <button
            type="button"
            onClick={() => {
              setMarkdown("");
            }}
            className={secondaryButtonClass}
          >
            Clear
          </button>
        </div>
        {feedback && (
          <p role="status" className="mt-3 text-sm text-slate-500">
            {feedback}
          </p>
        )}
      </div>
    );
  }

  return <Message>Unknown productivity tool: {slug}</Message>;
}
