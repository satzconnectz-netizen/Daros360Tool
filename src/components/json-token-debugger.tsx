"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  detectJsonTokenInputType,
  runJsonTokenAction,
  type JsonTokenAction,
  type JsonTokenInputType,
} from "@/lib/json-token-debugger";

const actionButtons: Array<{
  action: JsonTokenAction;
  label: string;
}> = [
  { action: "encode", label: "Encode JSON" },
  { action: "decode", label: "Decode Base64" },
  { action: "validate", label: "Validate JSON" },
  { action: "format", label: "Pretty Print" },
  { action: "minify", label: "Minify" },
];

function isJson(input: string): boolean {
  if (!input.trim()) return false;
  try {
    JSON.parse(input);
    return true;
  } catch {
    return false;
  }
}

function highlightJson(input: string): ReactNode[] {
  const tokenPattern =
    /("(?:\\.|[^"\\])*"(?=\s*:)|"(?:\\.|[^"\\])*"|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|\b(?:true|false|null)\b|[\{\}\[\],:])/g;
  const nodes: ReactNode[] = [];
  let cursor = 0;
  let match: RegExpExecArray | null;
  while ((match = tokenPattern.exec(input))) {
    if (match.index > cursor) nodes.push(input.slice(cursor, match.index));
    const token = match[0];
    const kind = token.startsWith('"')
      ? /^\s*:/.test(input.slice(tokenPattern.lastIndex))
        ? "text-violet-700 dark:text-violet-300"
        : "text-emerald-700 dark:text-emerald-300"
      : /^[0-9-]/.test(token)
        ? "text-blue-700 dark:text-blue-300"
        : /^(true|false|null)$/.test(token)
          ? "text-amber-700 dark:text-amber-300"
          : "text-slate-500 dark:text-slate-400";
    nodes.push(
      <span className={kind} key={`${match.index}-${token}`}>
        {token}
      </span>,
    );
    cursor = tokenPattern.lastIndex;
  }
  if (cursor < input.length) nodes.push(input.slice(cursor));
  return nodes;
}

function getTextMetrics(value: string) {
  return {
    characters: Array.from(value).length,
    bytes: new TextEncoder().encode(value).byteLength,
  };
}

function formatNumber(value: number) {
  return value.toLocaleString("en-US");
}

export function JsonTokenDebugger() {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [inputType, setInputType] = useState<JsonTokenInputType>("auto");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [copyError, setCopyError] = useState("");
  const [feedback, setFeedback] = useState("");
  const detectedType = useMemo(() => detectJsonTokenInputType(input), [input]);
  const inputMetrics = getTextMetrics(input);
  const outputMetrics = getTextMetrics(output);
  const canHighlightOutput = output.length <= 250_000 && isJson(output);

  function updateInput(value: string) {
    setInput(value);
    setOutput("");
    setError("");
    setStatus("");
    setCopyError("");
    setFeedback("");
  }

  function run(action: JsonTokenAction) {
    setError("");
    setStatus("");
    setCopyError("");
    setFeedback("");
    try {
      const result = runJsonTokenAction(input, inputType, action);
      setOutput(result.output);
      setStatus(result.status);
    } catch (caught) {
      setOutput("");
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not process this input.",
      );
    }
  }

  function clear() {
    setInput("");
    setOutput("");
    setError("");
    setStatus("");
    setCopyError("");
    setFeedback("");
  }

  function swap() {
    setInput(output);
    setOutput(input);
    setInputType("auto");
    setError("");
    setCopyError("");
    setFeedback("");
    setStatus("Input and output swapped; input format set to Auto-detect.");
  }

  async function copyOutput() {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
      setCopyError("");
      setFeedback("Output copied.");
    } catch {
      setFeedback("");
      setCopyError(
        "Clipboard access failed. Select the output and copy it manually.",
      );
    }
  }

  return (
    <section aria-label="JSON Token Debugger" className="space-y-5">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950 sm:flex-row sm:items-end sm:justify-between">
        <label className="block text-sm font-semibold">
          Input type
          <select
            aria-label="Input type"
            value={inputType}
            onChange={(event) => {
              setInputType(event.target.value as JsonTokenInputType);
              setError("");
              setStatus("");
            }}
            className="mt-2 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal dark:border-slate-700 dark:bg-slate-900 sm:min-w-52"
          >
            <option value="auto">Auto-detect</option>
            <option value="json">JSON</option>
            <option value="base64">Base64</option>
          </select>
        </label>
        <p role="status" className="text-sm text-slate-600 dark:text-slate-400">
          {detectedType === "empty"
            ? "Enter JSON or a Base64 token."
            : detectedType === "unknown"
              ? "Input format not detected."
              : `Detected ${detectedType === "json" ? "JSON" : "Base64 containing valid JSON"}.`}{" "}
          All processing stays in your browser.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="min-w-0">
          <div className="mb-2 flex items-center justify-between gap-2">
            <label htmlFor="json-token-input" className="font-semibold">
              Input
            </label>
            <span className="text-xs text-slate-500">
              {formatNumber(inputMetrics.characters)} characters ·{" "}
              {formatNumber(inputMetrics.bytes)} bytes
            </span>
          </div>
          <textarea
            id="json-token-input"
            aria-label="Input"
            spellCheck={false}
            value={input}
            onChange={(event) => updateInput(event.target.value)}
            placeholder={'{\n  "message": "Hello, 🌍"\n}'}
            className="min-h-72 w-full resize-y rounded-xl border border-slate-300 bg-white p-4 font-mono text-sm leading-6 text-slate-900 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        <div className="min-w-0">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="font-semibold">Output</h2>
            <span className="text-xs text-slate-500">
              {formatNumber(outputMetrics.characters)} characters ·{" "}
              {formatNumber(outputMetrics.bytes)} bytes
            </span>
          </div>
          <pre
            aria-label="Output"
            className="min-h-72 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-slate-300 bg-slate-50 p-4 font-mono text-sm leading-6 text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <code>
              {output ? (
                canHighlightOutput ? (
                  highlightJson(output)
                ) : (
                  output
                )
              ) : (
                <span className="text-slate-400">
                  Your result will appear here.
                </span>
              )}
            </code>
          </pre>
        </div>
      </div>

      {error || copyError ? (
        <p
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
        >
          {error || copyError}
        </p>
      ) : null}
      {status ? (
        <p
          role="status"
          className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
        >
          {status}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {actionButtons.map(({ action, label }) => (
          <button
            key={action}
            type="button"
            onClick={() => run(action)}
            className={
              action === "encode" || action === "decode"
                ? "rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                : "rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 dark:border-slate-700 dark:hover:bg-slate-800"
            }
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          onClick={copyOutput}
          disabled={!output}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          Copy output
        </button>
        <button
          type="button"
          onClick={swap}
          disabled={!input && !output}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          Swap input and output
        </button>
        <button
          type="button"
          onClick={clear}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          Clear input and output
        </button>
        {feedback ? (
          <span
            role="status"
            className="self-center text-sm text-emerald-700 dark:text-emerald-300"
          >
            {feedback}
          </span>
        ) : null}
      </div>
    </section>
  );
}
