"use client";

import { useState } from "react";
import type { LocalModelKey } from "@/config/local-ai-models";
import { localModels } from "@/config/local-ai-models";
import {
  clearLocalModelCache,
  type LocalModelStatus,
  useLocalModel,
} from "./local-model-hook";

export type LocalModelEngine = ReturnType<typeof useLocalModel>;

export function LocalModelPanel({
  modelKey,
  engine,
}: {
  modelKey: LocalModelKey;
  engine: LocalModelEngine;
}) {
  const model = localModels[modelKey];
  const [cacheMessage, setCacheMessage] = useState("");
  const [cacheError, setCacheError] = useState("");

  async function clearCache() {
    engine.cancel();
    setCacheMessage("");
    setCacheError("");
    try {
      const deleted = await clearLocalModelCache();
      setCacheMessage(
        deleted
          ? "Cached model files for this site were cleared."
          : "No cached model files were found for this site.",
      );
    } catch (caught) {
      setCacheError(
        caught instanceof Error
          ? caught.message
          : "Could not clear the model cache.",
      );
    }
  }

  return (
    <section
      className="rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950"
      aria-label="Local model information"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-semibold text-slate-900 dark:text-white">
            On-device model
          </h2>
          <p className="mt-1 break-all text-sm text-slate-600 dark:text-slate-300">
            {model.id}
          </p>
        </div>
        <a
          href={model.sourceUrl}
          target="_blank"
          rel="noreferrer"
          className="text-sm font-semibold text-violet-700 hover:underline dark:text-violet-300"
        >
          Model card
        </a>
      </div>
      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="font-medium text-slate-500">Model license</dt>
          <dd className="mt-1">
            <a
              href={model.licenseUrl}
              target="_blank"
              rel="noreferrer"
              className="text-violet-700 underline dark:text-violet-300"
            >
              {model.license}
            </a>
          </dd>
        </div>
        <div>
          <dt className="font-medium text-slate-500">Download size</dt>
          <dd className="mt-1">{model.approximateDownload}</dd>
        </div>
        <div>
          <dt className="font-medium text-slate-500">Supported use</dt>
          <dd className="mt-1">{model.language}</dd>
        </div>
        <div>
          <dt className="font-medium text-slate-500">Compatibility</dt>
          <dd className="mt-1">{engine.support.message}</dd>
        </div>
      </dl>
      {engine.support.memoryGb !== undefined &&
        engine.support.memoryGb < (modelKey === "code" ? 8 : 4) && (
          <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
            This device reports {engine.support.memoryGb} GB of memory. The
            selected model may be slow or run out of memory.
          </p>
        )}
      {!engine.support.persistentCache && (
        <p className="mt-3 text-sm text-amber-800 dark:text-amber-200">
          Persistent browser caching is unavailable. The model may need to be
          downloaded again after this page closes.
        </p>
      )}
      <p className="mt-4 text-sm leading-6 text-slate-600 dark:text-slate-300">
        {model.limitations} Model files are downloaded from the listed public
        repository only after you choose to load them. Your text and images are
        processed locally and are not uploaded.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {engine.status === "idle" ||
        engine.status === "canceled" ||
        engine.status === "error" ? (
          <button
            type="button"
            onClick={engine.loadModel}
            disabled={!engine.support.canRun}
            className="rounded-xl bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {engine.status === "error"
              ? "Retry model download"
              : "Load model locally"}
          </button>
        ) : null}
        {(engine.status === "loading" || engine.status === "running") && (
          <button
            type="button"
            onClick={engine.cancel}
            className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold dark:border-slate-700"
          >
            Cancel
          </button>
        )}
        {engine.status === "ready" && (
          <span className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
            Model ready in this tab
          </span>
        )}
        <button
          type="button"
          onClick={() => void clearCache()}
          disabled={engine.status === "loading" || engine.status === "running"}
          className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200"
        >
          Clear cached model files
        </button>
      </div>
      {(engine.status === "loading" || engine.progress !== null) && (
        <div className="mt-4">
          <div className="flex justify-between gap-3 text-xs text-slate-500">
            <span>{engine.progressFile || "Preparing model"}</span>
            {engine.progress !== null && (
              <span>{Math.round(engine.progress)}%</span>
            )}
          </div>
          <progress
            className="mt-2 h-2 w-full accent-violet-600"
            value={engine.progress ?? 0}
            max={100}
            aria-label="Model download progress"
          />
        </div>
      )}
      {engine.message && (
        <p
          role="status"
          className="mt-3 text-sm text-slate-600 dark:text-slate-300"
        >
          {engine.message}
        </p>
      )}
      {engine.error && (
        <p
          role="alert"
          className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800 dark:bg-red-950 dark:text-red-200"
        >
          {engine.error}
        </p>
      )}
      {cacheMessage && (
        <p
          role="status"
          className="mt-3 text-sm text-emerald-700 dark:text-emerald-300"
        >
          {cacheMessage}
        </p>
      )}
      {cacheError && (
        <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-300">
          {cacheError}
        </p>
      )}
    </section>
  );
}

export function modelIsReady(status: LocalModelStatus) {
  return status === "ready";
}
