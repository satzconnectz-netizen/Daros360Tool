"use client";

import { useState } from "react";

export function ShareToolButton({
  toolName,
  description,
}: {
  toolName: string;
  description: string;
}) {
  const [message, setMessage] = useState("");

  async function copyLink(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Tool link copied.");
    } catch {
      setMessage(
        "Could not copy the link. Copy the page address from your browser.",
      );
    }
  }

  async function shareTool() {
    setMessage("");
    const url = `${window.location.origin}${window.location.pathname}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: toolName, text: description, url });
        setMessage("Tool shared.");
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError")
          return;
      }
    }
    await copyLink(url);
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={() => void shareTool()}
        className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 transition hover:border-violet-300 hover:bg-violet-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        aria-label={`Share ${toolName}`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <path d="m8.7 10.6 6.6-4.2m-6.6 7 6.6 4.2" />
        </svg>
        Share
      </button>
      {message && (
        <p className="text-xs text-slate-500 dark:text-slate-400" role="status">
          {message}
        </p>
      )}
    </div>
  );
}
