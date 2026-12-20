"use client";

import dynamic from "next/dynamic";
import { useState, type ReactNode } from "react";
import { MarkdownPreview } from "@/components/markdown-preview";
import { Logo } from "@/components/logo";
import { JsonTokenDebugger } from "@/components/json-token-debugger";
import type { ToolDefinition } from "@/config/tools";
import {
  calculateAge,
  calculateBmi,
  calculateDateDifference,
  calculateDiscount,
  calculateGst,
  calculateLoanEmi,
  calculatePercentageChange,
  calculatePercentOf,
  calculateWhatPercent,
  convertUnit,
  unitDefinitions,
  type UnitCategory,
} from "@/lib/calculators";
import {
  parseMarkdown,
  runDeveloperTool,
  type MarkdownBlock,
  type JsonFormatMode,
} from "@/lib/developer";
import {
  convertCase,
  formatText,
  removeDuplicateLines,
  removeExtraSpaces,
  reverseText,
  sortLines,
  textStats,
  type CaseStyle,
  type TextFormatMode,
} from "@/lib/text";

const MAX_TEXT_LENGTH = 100_000;
const countFormatter = new Intl.NumberFormat("en-US");
const textTools = new Set([
  "word-counter",
  "character-counter",
  "case-converter",
  "remove-duplicate-lines",
  "remove-extra-spaces",
  "text-formatter",
  "reverse-text",
  "sort-lines",
]);
const developerTools = new Set([
  "json-validator",
  "base64-encoder",
  "base64-decoder",
  "url-encoder",
  "url-decoder",
  "uuid-generator",
  "html-formatter",
  "xml-formatter",
  "timestamp-converter",
  "color-converter",
  "markdown-previewer",
]);

const JsonViewer = dynamic(
  () =>
    import("@/components/json-viewer/json-viewer").then(
      (module) => module.JsonViewer,
    ),
  { loading: () => <ToolLoading label="JSON viewer" /> },
);

function ToolLoading({ label }: { label: string }) {
  return (
    <div
      role="status"
      className="flex min-h-60 flex-col items-center justify-center gap-3 rounded-xl bg-slate-50 text-sm text-slate-500 dark:bg-slate-950 dark:text-slate-400"
    >
      <Logo variant="mark" className="size-10" />
      <span>Loading {label} tools · Daros 360 Tools</span>
    </div>
  );
}

const ImageTool = dynamic(
  () => import("@/components/image-tool").then((module) => module.ImageTool),
  { loading: () => <ToolLoading label="image" /> },
);
const PdfTool = dynamic(
  () => import("@/components/pdf-tool").then((module) => module.PdfTool),
  { loading: () => <ToolLoading label="PDF" /> },
);
const ProductivityTool = dynamic(
  () =>
    import("@/components/productivity-tools").then(
      (module) => module.ProductivityTool,
    ),
  { loading: () => <ToolLoading label="productivity" /> },
);
const DesignerTool = dynamic(
  () =>
    import("@/components/designer-tools").then((module) => module.DesignerTool),
  { loading: () => <ToolLoading label="designer" /> },
);
const AiTool = dynamic(
  () => import("@/components/ai-tools").then((module) => module.AiTool),
  { loading: () => <ToolLoading label="local AI" /> },
);
const PromptGraphicGenerator = dynamic(
  () =>
    import("@/components/prompt-graphic-generator").then(
      (module) => module.PromptGraphicGenerator,
    ),
  { loading: () => <ToolLoading label="graphic" /> },
);

async function copyText(value: string) {
  await navigator.clipboard.writeText(value);
}

function getCaseStyle(value: string): CaseStyle {
  switch (value) {
    case "lowercase":
    case "title":
    case "sentence":
    case "camel":
    case "snake":
      return value;
    default:
      return "uppercase";
  }
}

function getReverseMode(value: string): "characters" | "lines" {
  return value === "lines" ? "lines" : "characters";
}

function getFormatMode(value: string): TextFormatMode {
  return value === "join" || value === "wrap" ? value : "clean";
}

function TextTool({ slug }: { slug: string }) {
  const [text, setText] = useState("");
  const [descending, setDescending] = useState(false);
  const [ignoreCase, setIgnoreCase] = useState(false);
  const [trimDuplicates, setTrimDuplicates] = useState(false);
  const [caseStyle, setCaseStyle] = useState<CaseStyle>("uppercase");
  const [reverseMode, setReverseMode] = useState<"characters" | "lines">(
    "characters",
  );
  const [formatMode, setFormatMode] = useState<TextFormatMode>("clean");
  const [wrapWidth, setWrapWidth] = useState("80");
  const [error, setError] = useState("");
  const [copyError, setCopyError] = useState("");
  const [feedback, setFeedback] = useState("");
  const isCounter = slug === "word-counter" || slug === "character-counter";
  const stats = isCounter ? textStats(text) : null;
  let output = text;
  let transformError = "";
  if (slug === "case-converter") output = convertCase(text, caseStyle);
  if (slug === "remove-duplicate-lines") {
    output = removeDuplicateLines(text, {
      ignoreCase,
      trimForComparison: trimDuplicates,
    });
  }
  if (slug === "remove-extra-spaces") output = removeExtraSpaces(text);
  if (slug === "reverse-text") output = reverseText(text, reverseMode);
  if (slug === "sort-lines")
    output = sortLines(text, { descending, ignoreCase });
  if (slug === "text-formatter") {
    try {
      output = formatText(text, formatMode, Number(wrapWidth));
    } catch (caught) {
      transformError =
        caught instanceof Error ? caught.message : "Choose a valid wrap width.";
      output = "";
    }
  }

  const statsSummary = stats
    ? [
        `Words: ${stats.words}`,
        `Characters: ${stats.characters}`,
        `Characters without whitespace: ${stats.charactersWithoutSpaces}`,
        `Sentences: ${stats.sentences}`,
        `Lines: ${stats.lines}`,
        `Paragraphs: ${stats.paragraphs}`,
      ].join("\n")
    : "";
  const copyValue = stats ? statsSummary : output;

  function updateText(value: string) {
    setFeedback("");
    setCopyError("");
    if (value.length > MAX_TEXT_LENGTH) {
      setError(
        `Input must be ${countFormatter.format(MAX_TEXT_LENGTH)} characters or fewer.`,
      );
      return;
    }
    setError("");
    setText(value);
  }

  function clearInput() {
    setText("");
    setError("");
    setCopyError("");
    setFeedback("");
  }

  function clearCopyFeedback() {
    setCopyError("");
    setFeedback("");
  }

  function reset() {
    clearInput();
    setDescending(false);
    setIgnoreCase(false);
    setTrimDuplicates(false);
    setCaseStyle("uppercase");
    setReverseMode("characters");
    setFormatMode("clean");
    setWrapWidth("80");
  }

  async function copyResult() {
    if (!text || transformError) return;
    try {
      await copyText(copyValue);
      setCopyError("");
      setFeedback(isCounter ? "Statistics copied." : "Result copied.");
    } catch {
      setFeedback("");
      setCopyError(
        "Clipboard access failed. Select the result and copy it manually.",
      );
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div>
        <label
          className="mb-2 block text-sm font-semibold"
          htmlFor="text-input"
        >
          Input
        </label>
        <textarea
          id="text-input"
          value={text}
          onChange={(event) => updateText(event.target.value)}
          className="min-h-72 w-full resize-y rounded-xl border border-slate-300 bg-white p-4 outline-none focus:border-violet-500 dark:border-slate-700 dark:bg-slate-950"
          placeholder="Enter or paste text..."
          aria-invalid={Boolean(error || transformError)}
          aria-describedby="text-input-help"
        />
        <p id="text-input-help" className="mt-2 text-xs text-slate-500">
          {countFormatter.format(text.length)} /{" "}
          {countFormatter.format(MAX_TEXT_LENGTH)} characters. Results update as
          you type.
        </p>

        {slug === "case-converter" && (
          <label className="mt-3 block text-sm font-semibold">
            Convert to
            <select
              value={caseStyle}
              onChange={(event) => {
                setCaseStyle(getCaseStyle(event.target.value));
                clearCopyFeedback();
              }}
              className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="uppercase">UPPERCASE</option>
              <option value="lowercase">lowercase</option>
              <option value="title">Title Case</option>
              <option value="sentence">Sentence case</option>
              <option value="camel">camelCase</option>
              <option value="snake">snake_case</option>
            </select>
          </label>
        )}

        {slug === "remove-duplicate-lines" && (
          <div className="mt-3 grid gap-2 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={ignoreCase}
                onChange={(event) => {
                  setIgnoreCase(event.target.checked);
                  clearCopyFeedback();
                }}
              />
              Ignore letter case
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={trimDuplicates}
                onChange={(event) => {
                  setTrimDuplicates(event.target.checked);
                  clearCopyFeedback();
                }}
              />
              Ignore surrounding whitespace
            </label>
          </div>
        )}

        {slug === "reverse-text" && (
          <label className="mt-3 block text-sm font-semibold">
            Reverse
            <select
              value={reverseMode}
              onChange={(event) => {
                setReverseMode(getReverseMode(event.target.value));
                clearCopyFeedback();
              }}
              className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="characters">Character order</option>
              <option value="lines">Line order</option>
            </select>
          </label>
        )}

        {slug === "sort-lines" && (
          <div className="mt-3 grid gap-2 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={descending}
                onChange={(event) => {
                  setDescending(event.target.checked);
                  clearCopyFeedback();
                }}
              />
              Sort descending
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={ignoreCase}
                onChange={(event) => {
                  setIgnoreCase(event.target.checked);
                  clearCopyFeedback();
                }}
              />
              Ignore letter case
            </label>
          </div>
        )}

        {slug === "text-formatter" && (
          <div className="mt-3 space-y-3">
            <label className="block text-sm font-semibold">
              Format
              <select
                value={formatMode}
                onChange={(event) => {
                  setFormatMode(getFormatMode(event.target.value));
                  clearCopyFeedback();
                }}
                className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="clean">Clean spacing and line breaks</option>
                <option value="join">Join wrapped lines by paragraph</option>
                <option value="wrap">Wrap paragraphs to a set width</option>
              </select>
            </label>
            {formatMode === "wrap" && (
              <label className="block text-sm font-semibold">
                Line width (20–200 characters)
                <input
                  type="number"
                  min="20"
                  max="200"
                  step="1"
                  value={wrapWidth}
                  onChange={(event) => {
                    setWrapWidth(event.target.value);
                    clearCopyFeedback();
                  }}
                  className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 dark:border-slate-700 dark:bg-slate-950"
                />
              </label>
            )}
          </div>
        )}

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={clearInput}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={reset}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            Reset
          </button>
        </div>
      </div>
      <div>
        <label className="mb-2 block text-sm font-semibold">
          {isCounter ? "Live statistics" : "Instant result"}
        </label>
        {stats ? (
          <div className="grid min-h-72 grid-cols-2 gap-3">
            {[
              ["Words", stats.words],
              ["Characters", stats.characters],
              ["Without whitespace", stats.charactersWithoutSpaces],
              ["Sentences", stats.sentences],
              ["Lines", stats.lines],
              ["Paragraphs", stats.paragraphs],
            ].map(([label, value]) => (
              <div
                key={String(label)}
                className="rounded-xl bg-slate-50 p-4 dark:bg-slate-950"
              >
                <span className="block text-xs text-slate-500">{label}</span>
                <strong className="mt-1 block text-2xl">{value}</strong>
              </div>
            ))}
          </div>
        ) : (
          <textarea
            aria-label="Result"
            readOnly
            value={output}
            placeholder={
              transformError ||
              (text
                ? "Your formatted text will appear here."
                : "Enter text to see a result.")
            }
            className="min-h-72 w-full rounded-xl border border-slate-300 bg-slate-50 p-4 font-mono text-sm outline-none dark:border-slate-700 dark:bg-slate-950"
          />
        )}
        {error || transformError || copyError ? (
          <p
            role="alert"
            className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
          >
            {error || transformError || copyError}
          </p>
        ) : null}
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void copyResult()}
            disabled={!text || Boolean(transformError)}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isCounter ? "Copy statistics" : "Copy result"}
          </button>
          {feedback && (
            <span role="status" className="text-sm text-emerald-700">
              {feedback}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function DeveloperTool({ slug }: { slug: string }) {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const [copyError, setCopyError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [jsonMode, setJsonMode] = useState<JsonFormatMode>("pretty");
  const [markdownPreview, setMarkdownPreview] = useState<
    MarkdownBlock[] | null
  >(null);
  const isUuidGenerator = slug === "uuid-generator";
  const isMarkdownPreviewer = slug === "markdown-previewer";
  const example = developerExamples[slug];
  const hasResult = isMarkdownPreviewer
    ? markdownPreview !== null
    : Boolean(output);

  function run(value = input) {
    setError("");
    setCopyError("");
    setFeedback("");
    try {
      if (input.length > MAX_TEXT_LENGTH) {
        throw new Error(
          `Input must be ${countFormatter.format(MAX_TEXT_LENGTH)} characters or fewer.`,
        );
      }
      if (isMarkdownPreviewer) {
        setMarkdownPreview(parseMarkdown(value));
        setOutput("");
      } else {
        setOutput(runDeveloperTool(slug, value, jsonMode));
        setMarkdownPreview(null);
      }
      setFeedback(developerSuccessMessage(slug));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Invalid input");
      setOutput("");
      setMarkdownPreview(null);
    }
  }

  function updateInput(value: string) {
    setError("");
    setCopyError("");
    setFeedback("");
    setOutput("");
    setMarkdownPreview(null);
    setInput(value);
  }

  function clear() {
    updateInput("");
  }

  function reset() {
    clear();
    setJsonMode("pretty");
  }

  function loadExample() {
    if (!example) return;
    updateInput(example);
    run(example);
  }

  async function copyResult() {
    const value = isMarkdownPreviewer ? input : output;
    if (!value) return;
    try {
      await copyText(value);
      setCopyError("");
      setFeedback(
        isMarkdownPreviewer ? "Markdown source copied." : "Result copied.",
      );
    } catch {
      setFeedback("");
      setCopyError(
        "Clipboard access failed. Select the result and copy it manually.",
      );
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div>
        <label
          className="mb-2 block text-sm font-semibold"
          htmlFor="developer-input"
        >
          {isUuidGenerator ? "UUID v4 generator" : "Input"}
        </label>
        {isUuidGenerator ? (
          <div className="grid min-h-72 place-items-center rounded-xl border border-dashed border-slate-300 p-6 text-center dark:border-slate-700">
            <p className="text-sm text-slate-500">
              Generate a random UUID v4 locally using browser cryptography.
              Example: 123e4567-e89b-42d3-a456-426614174000
            </p>
            <button
              type="button"
              onClick={() => run()}
              className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
            >
              Generate UUID
            </button>
          </div>
        ) : (
          <textarea
            id="developer-input"
            value={input}
            maxLength={MAX_TEXT_LENGTH}
            onChange={(event) => updateInput(event.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby="developer-input-help"
            className="min-h-72 w-full rounded-xl border border-slate-300 bg-white p-4 font-mono text-sm outline-none focus:border-violet-500 dark:border-slate-700 dark:bg-slate-950"
            placeholder={
              slug.includes("json") ? '{"key":"value"}' : "Enter a value..."
            }
          />
        )}
        {slug !== "uuid-generator" && (
          <p id="developer-input-help" className="mt-2 text-xs text-slate-500">
            {input.length.toLocaleString("en-US")} / 100,000 characters.
            Processing stays in your browser.
          </p>
        )}
        {["json-formatter", "json-validator"].includes(slug) && (
          <label className="mt-3 block text-sm font-semibold">
            JSON output
            <select
              value={jsonMode}
              onChange={(event) =>
                setJsonMode(
                  event.target.value === "compact" ? "compact" : "pretty",
                )
              }
              className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="pretty">Pretty printed</option>
              <option value="compact">Minified</option>
            </select>
          </label>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          {!isUuidGenerator && example && (
            <button
              type="button"
              onClick={loadExample}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              Load example
            </button>
          )}
          {!isUuidGenerator && (
            <button
              type="button"
              onClick={() => run()}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              {developerActionLabel(slug)}
            </button>
          )}
          <button
            type="button"
            onClick={clear}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={reset}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            Reset
          </button>
        </div>
      </div>
      <div>
        <label className="mb-2 block text-sm font-semibold">
          {isMarkdownPreviewer ? "Markdown preview" : "Formatted output"}
        </label>
        {isMarkdownPreviewer ? (
          <MarkdownPreview blocks={markdownPreview} />
        ) : (
          <textarea
            aria-label="Formatted output"
            readOnly
            value={output}
            placeholder="Your formatted result will appear here."
            className="min-h-72 w-full rounded-xl border border-slate-300 bg-slate-50 p-4 font-mono text-sm dark:border-slate-700 dark:bg-slate-950"
          />
        )}
        {error || copyError ? (
          <p
            role="alert"
            className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
          >
            {error || copyError}
          </p>
        ) : null}
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void copyResult()}
            disabled={!hasResult}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700"
          >
            {isMarkdownPreviewer ? "Copy Markdown" : "Copy result"}
          </button>
          {feedback && (
            <span role="status" className="text-sm text-emerald-700">
              {feedback}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

const developerExamples: Record<string, string> = {
  "json-formatter":
    '{"name":"Daros 360 Tools","tools":["json","xml"],"active":true}',
  "json-validator": '{"name":"Daros 360 Tools","active":true}',
  "base64-encoder": "Daros 360 Tools utilities",
  "base64-decoder": "VG9vbG9yYSB1dGlsaXRpZXM=",
  "url-encoder": "https://daros360tools.com/search?q=online tools",
  "url-decoder":
    "https%3A%2F%2Fdaros360tools.com%2Fsearch%3Fq%3Donline%2520tools",
  "html-formatter":
    "<main><h1>Daros 360 Tools</h1><p>Useful <strong>browser tools</strong>.</p></main>",
  "xml-formatter":
    '<catalog><tool id="1"><name>Daros 360 Tools</name><active>true</active></tool></catalog>',
  "timestamp-converter": "1735689600",
  "color-converter": "#3366cc",
  "markdown-previewer":
    "# Daros 360 Tools\n\nEvery **tool** in one place.\n\n- Private\n- Browser based\n\n`format(text)`",
};

function developerActionLabel(slug: string): string {
  if (slug === "json-validator") return "Validate JSON";
  if (slug === "markdown-previewer") return "Preview Markdown";
  if (slug.endsWith("-formatter")) return "Format";
  if (slug === "timestamp-converter" || slug === "color-converter")
    return "Convert";
  return "Process";
}

function developerSuccessMessage(slug: string): string {
  if (slug === "json-validator") return "Valid JSON syntax.";
  if (slug === "html-formatter") return "HTML tags are balanced.";
  if (slug === "xml-formatter") return "Valid XML syntax.";
  if (slug === "markdown-previewer") return "Markdown preview ready.";
  return "Result generated successfully.";
}

type CalculatorResult = { label: string; value: string };
type PercentageMode = "of" | "change" | "what-percent";
type GstMode = "add" | "remove";
type CalculatorSlug =
  | "percentage-calculator"
  | "age-calculator"
  | "date-difference-calculator"
  | "unit-converter"
  | "bmi-calculator"
  | "loan-emi-calculator"
  | "gst-calculator"
  | "discount-calculator";

const calculatorNumberFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 6,
});
const calculatorMoneyFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const unitSymbols: Record<string, string> = {
  mm: "mm",
  cm: "cm",
  m: "m",
  km: "km",
  in: "in",
  ft: "ft",
  yd: "yd",
  mi: "mi",
  mg: "mg",
  g: "g",
  kg: "kg",
  oz: "oz",
  lb: "lb",
  c: "°C",
  f: "°F",
  k: "K",
};

function CalculatorTool({ slug }: { slug: string }) {
  const calculatorSlug = slug as CalculatorSlug;
  const [fields, setFields] = useState<Record<string, string>>({});
  const [percentageMode, setPercentageMode] = useState<PercentageMode>("of");
  const [gstMode, setGstMode] = useState<GstMode>("add");
  const [unitCategory, setUnitCategory] = useState<UnitCategory>("length");
  const [fromUnit, setFromUnit] = useState("cm");
  const [toUnit, setToUnit] = useState("in");

  const requiredKeys = getCalculatorRequiredKeys(
    calculatorSlug,
    percentageMode,
  );
  const isReady = requiredKeys.every((key) => fields[key]?.trim());
  let results: CalculatorResult[] = [];
  let error = "";
  if (isReady) {
    try {
      results = getCalculatorResults({
        slug: calculatorSlug,
        fields,
        percentageMode,
        gstMode,
        unitCategory,
        fromUnit,
        toUnit,
      });
    } catch (caught) {
      error =
        caught instanceof Error ? caught.message : "Check the entered values.";
    }
  }

  function setField(key: string, value: string) {
    setFields((current) => ({ ...current, [key]: value }));
  }

  function reset() {
    setFields({});
    setPercentageMode("of");
    setGstMode("add");
    setUnitCategory("length");
    setFromUnit("cm");
    setToUnit("in");
  }

  function numberField(
    key: string,
    label: string,
    options: { min?: number; max?: number; step?: number | "any" } = {},
  ) {
    return (
      <label
        key={key}
        htmlFor={`calculator-${key}`}
        className="text-sm font-semibold"
      >
        {label}
        <input
          id={`calculator-${key}`}
          type="number"
          inputMode="decimal"
          min={options.min}
          max={options.max}
          step={options.step ?? "any"}
          value={fields[key] ?? ""}
          onChange={(event) => setField(key, event.target.value)}
          aria-invalid={Boolean(error)}
          className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-violet-500 dark:border-slate-700 dark:bg-slate-950"
        />
      </label>
    );
  }

  function dateField(key: string, label: string) {
    return (
      <label
        key={key}
        htmlFor={`calculator-${key}`}
        className="text-sm font-semibold"
      >
        {label}
        <input
          id={`calculator-${key}`}
          type="date"
          value={fields[key] ?? ""}
          onChange={(event) => setField(key, event.target.value)}
          aria-invalid={Boolean(error)}
          className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-violet-500 dark:border-slate-700 dark:bg-slate-950"
        />
      </label>
    );
  }

  function selectField(
    id: string,
    label: string,
    value: string,
    options: { value: string; label: string }[],
    onChange: (value: string) => void,
  ) {
    return (
      <label
        key={id}
        htmlFor={`calculator-${id}`}
        className="text-sm font-semibold"
      >
        {label}
        <select
          id={`calculator-${id}`}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-950"
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    );
  }

  const inputFields: ReactNode[] = [];
  if (calculatorSlug === "percentage-calculator") {
    inputFields.push(
      selectField(
        "percentage-mode",
        "Calculation",
        percentageMode,
        [
          { value: "of", label: "Find a percentage of a value" },
          { value: "change", label: "Find percentage change" },
          { value: "what-percent", label: "Find what percent one value is" },
        ],
        (value) => setPercentageMode(value as PercentageMode),
      ),
    );
    if (percentageMode === "of") {
      inputFields.push(
        numberField("percent", "Percentage (%)", { min: 0 }),
        numberField("amount", "Value", { min: 0 }),
      );
    } else if (percentageMode === "change") {
      inputFields.push(
        numberField("initial", "Initial value", { min: 0 }),
        numberField("final", "Final value", { min: 0 }),
      );
    } else {
      inputFields.push(
        numberField("part", "Part", { min: 0 }),
        numberField("total", "Total", { min: 0 }),
      );
    }
  } else if (calculatorSlug === "age-calculator") {
    inputFields.push(
      dateField("birthDate", "Date of birth"),
      dateField("asOfDate", "Calculate age on (optional; defaults to today)"),
    );
  } else if (calculatorSlug === "date-difference-calculator") {
    inputFields.push(
      dateField("startDate", "Start date"),
      dateField("endDate", "End date"),
    );
  } else if (calculatorSlug === "unit-converter") {
    const units = unitDefinitions[unitCategory].map((unit) => ({
      value: unit.id,
      label: unit.label,
    }));
    inputFields.push(
      selectField(
        "unit-category",
        "Measurement",
        unitCategory,
        [
          { value: "length", label: "Length" },
          { value: "mass", label: "Mass / weight" },
          { value: "temperature", label: "Temperature" },
        ],
        (value) => {
          const nextCategory = value as UnitCategory;
          const nextUnits = unitDefinitions[nextCategory];
          setUnitCategory(nextCategory);
          setFromUnit(nextUnits[0].id);
          setToUnit(nextUnits[1].id);
        },
      ),
      numberField("value", "Value", {
        min: unitCategory === "temperature" ? undefined : 0,
      }),
      selectField("from-unit", "From", fromUnit, units, setFromUnit),
      selectField("to-unit", "To", toUnit, units, setToUnit),
    );
  } else if (calculatorSlug === "bmi-calculator") {
    inputFields.push(
      numberField("heightCm", "Height (cm)", { min: 30, max: 300 }),
      numberField("weightKg", "Weight (kg)", { min: 1, max: 600 }),
    );
  } else if (calculatorSlug === "loan-emi-calculator") {
    inputFields.push(
      numberField("principal", "Loan amount", { min: 0.01 }),
      numberField("annualRate", "Annual interest rate (%)", {
        min: 0,
        max: 1000,
      }),
      numberField("tenureMonths", "Loan tenure (months)", {
        min: 1,
        max: 1200,
        step: 1,
      }),
    );
  } else if (calculatorSlug === "gst-calculator") {
    inputFields.push(
      selectField(
        "gst-mode",
        "Calculation",
        gstMode,
        [
          { value: "add", label: "Add GST to base amount" },
          { value: "remove", label: "Extract GST from inclusive total" },
        ],
        (value) => setGstMode(value as GstMode),
      ),
      numberField(
        "amount",
        gstMode === "add" ? "Base amount" : "Inclusive total",
        {
          min: 0.01,
        },
      ),
      numberField("gstRate", "GST rate (%)", { min: 0, max: 100 }),
    );
  } else if (calculatorSlug === "discount-calculator") {
    inputFields.push(
      numberField("price", "Original price", { min: 0.01 }),
      numberField("discountPercent", "Discount (%)", { min: 0, max: 100 }),
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {inputFields}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          Reset
        </button>
        <p className="text-sm text-slate-500">
          Results update automatically as valid values are entered.
        </p>
      </div>
      {error ? (
        <p
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
        >
          {error}
        </p>
      ) : null}
      <div aria-live="polite">
        {results.length ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {results.map((result) => (
              <div
                key={result.label}
                className="min-w-0 rounded-2xl border border-violet-100 bg-violet-50 p-5 dark:border-violet-900 dark:bg-violet-950/40"
              >
                <span className="block text-xs font-semibold uppercase tracking-wide text-violet-700 dark:text-violet-300">
                  {result.label}
                </span>
                <strong className="mt-2 block break-words text-xl sm:text-2xl">
                  {result.value}
                </strong>
              </div>
            ))}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-slate-300 p-5 text-sm text-slate-500 dark:border-slate-700">
            {error
              ? "Correct the values above to see your result."
              : "Enter values to calculate your result."}
          </p>
        )}
      </div>
      {calculatorSlug === "bmi-calculator" && (
        <p className="text-xs text-slate-500">
          BMI categories shown here use standard adult ranges and are not a
          medical diagnosis.
        </p>
      )}
    </div>
  );
}

function getCalculatorRequiredKeys(
  slug: CalculatorSlug,
  percentageMode: PercentageMode,
): string[] {
  if (slug === "percentage-calculator") {
    if (percentageMode === "of") return ["percent", "amount"];
    if (percentageMode === "change") return ["initial", "final"];
    return ["part", "total"];
  }
  const requiredBySlug: Partial<Record<CalculatorSlug, string[]>> = {
    "age-calculator": ["birthDate"],
    "date-difference-calculator": ["startDate", "endDate"],
    "unit-converter": ["value"],
    "bmi-calculator": ["heightCm", "weightKg"],
    "loan-emi-calculator": ["principal", "annualRate", "tenureMonths"],
    "gst-calculator": ["amount", "gstRate"],
    "discount-calculator": ["price", "discountPercent"],
  };
  return requiredBySlug[slug] ?? [];
}

function getCalculatorResults({
  slug,
  fields,
  percentageMode,
  gstMode,
  unitCategory,
  fromUnit,
  toUnit,
}: {
  slug: CalculatorSlug;
  fields: Record<string, string>;
  percentageMode: PercentageMode;
  gstMode: GstMode;
  unitCategory: UnitCategory;
  fromUnit: string;
  toUnit: string;
}): CalculatorResult[] {
  const number = (key: string, label: string) => {
    const value = fields[key]?.trim();
    if (!value) throw new Error(`${label} is required.`);
    const parsed = Number(value);
    if (!Number.isFinite(parsed))
      throw new Error(`${label} must be a valid number.`);
    return parsed;
  };
  const money = (value: number) => calculatorMoneyFormatter.format(value);
  const formatted = (value: number) => calculatorNumberFormatter.format(value);

  if (slug === "percentage-calculator") {
    if (percentageMode === "of") {
      return [
        {
          label: "Percentage of value",
          value: money(
            calculatePercentOf(
              number("percent", "Percentage"),
              number("amount", "Value"),
            ),
          ),
        },
      ];
    }
    if (percentageMode === "change") {
      const initial = number("initial", "Initial value");
      const final = number("final", "Final value");
      return [
        {
          label: "Change",
          value: money(final - initial),
        },
        {
          label: "Percentage change",
          value: `${formatted(calculatePercentageChange(initial, final))}%`,
        },
      ];
    }
    return [
      {
        label: "Percentage",
        value: `${formatted(
          calculateWhatPercent(
            number("part", "Part"),
            number("total", "Total"),
          ),
        )}%`,
      },
    ];
  }
  if (slug === "age-calculator") {
    const age = calculateAge(
      fields.birthDate,
      fields.asOfDate || getLocalDateInputValue(),
    );
    return [
      {
        label: "Age",
        value: formatDateDuration(age.years, age.months, age.days),
      },
      { label: "Total days lived", value: formatted(age.totalDays) },
    ];
  }
  if (slug === "date-difference-calculator") {
    const difference = calculateDateDifference(
      fields.startDate,
      fields.endDate,
    );
    const weeks = Math.floor(difference.totalDays / 7);
    const remainingDays = difference.totalDays % 7;
    return [
      {
        label: "Calendar difference",
        value: formatDateDuration(
          difference.years,
          difference.months,
          difference.days,
        ),
      },
      { label: "Total elapsed days", value: formatted(difference.totalDays) },
      {
        label: "Equivalent weeks",
        value: `${formatCount(weeks, "week")}, ${formatCount(remainingDays, "day")}`,
      },
      ...(difference.wasReversed
        ? [{ label: "Date order", value: "Dates were sorted automatically" }]
        : []),
    ];
  }
  if (slug === "unit-converter") {
    const converted = convertUnit(
      number("value", "Value"),
      fromUnit,
      toUnit,
      unitCategory,
    );
    return [
      {
        label: "Converted value",
        value: `${formatted(converted)} ${unitSymbols[toUnit]}`,
      },
    ];
  }
  if (slug === "bmi-calculator") {
    const bmi = calculateBmi(
      number("heightCm", "Height"),
      number("weightKg", "Weight"),
    );
    return [
      { label: "Body mass index", value: bmi.bmi.toFixed(1) },
      { label: "Adult category", value: bmi.category },
      {
        label: "Healthy weight range",
        value: `${money(bmi.healthyWeightMinKg)}–${money(bmi.healthyWeightMaxKg)} kg`,
      },
    ];
  }
  if (slug === "loan-emi-calculator") {
    const emi = calculateLoanEmi(
      number("principal", "Loan amount"),
      number("annualRate", "Annual interest rate"),
      number("tenureMonths", "Loan tenure"),
    );
    return [
      { label: "Monthly payment (EMI)", value: money(emi.monthlyPayment) },
      { label: "Total payment", value: money(emi.totalPayment) },
      { label: "Total interest", value: money(emi.totalInterest) },
    ];
  }
  if (slug === "gst-calculator") {
    const gst = calculateGst(
      number("amount", "Amount"),
      number("gstRate", "GST rate"),
      gstMode,
    );
    return [
      { label: "Base amount", value: money(gst.baseAmount) },
      { label: "GST amount", value: money(gst.gstAmount) },
      { label: "Total amount", value: money(gst.totalAmount) },
    ];
  }
  const discount = calculateDiscount(
    number("price", "Original price"),
    number("discountPercent", "Discount"),
  );
  return [
    { label: "You save", value: money(discount.discountAmount) },
    { label: "Price after discount", value: money(discount.finalPrice) },
  ];
}

function getLocalDateInputValue(): string {
  const now = new Date();
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}

function formatDateDuration(years: number, months: number, days: number) {
  return [
    formatCount(years, "year"),
    formatCount(months, "month"),
    formatCount(days, "day"),
  ].join(", ");
}

function formatCount(value: number, unit: string) {
  return `${value} ${unit}${value === 1 ? "" : "s"}`;
}

export function ToolWorkspace({ tool }: { tool: ToolDefinition }) {
  if (tool.slug === "json-token-debugger") return <JsonTokenDebugger />;
  if (tool.slug === "image-generator") return <PromptGraphicGenerator />;
  if (tool.category === "designer")
    return <DesignerTool key={tool.slug} slug={tool.slug} />;
  if (tool.category === "ai")
    return <AiTool key={tool.slug} slug={tool.slug} />;
  if (textTools.has(tool.slug))
    return <TextTool key={tool.slug} slug={tool.slug} />;
  if (tool.slug === "json-formatter") return <JsonViewer key={tool.slug} />;
  if (developerTools.has(tool.slug)) return <DeveloperTool slug={tool.slug} />;
  if (
    [
      "percentage-calculator",
      "age-calculator",
      "date-difference-calculator",
      "unit-converter",
      "bmi-calculator",
      "loan-emi-calculator",
      "gst-calculator",
      "discount-calculator",
    ].includes(tool.slug)
  )
    return <CalculatorTool key={tool.slug} slug={tool.slug} />;
  if (tool.category === "productivity")
    return <ProductivityTool key={tool.slug} slug={tool.slug} />;
  if (tool.category === "image") return <ImageTool slug={tool.slug} />;
  if (tool.category === "pdf") return <PdfTool slug={tool.slug} />;
  return <TextTool slug="case-converter" />;
}
