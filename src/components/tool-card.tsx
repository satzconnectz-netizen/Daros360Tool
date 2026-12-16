import Link from "next/link";
import { getCategoryById } from "@/config/categories";
import type { ToolDefinition } from "@/config/tools";
import { FavoriteToggle } from "./favorite-toggle";

export function ToolCard({ tool }: { tool: ToolDefinition }) {
  const categoryName =
    getCategoryById(tool.category)?.name.replace(" Tools", "") ?? "Tool";
  return (
    <article className="relative min-w-0">
      <Link
        href={`/tools/${tool.category}/${tool.slug}`}
        className="group flex min-h-48 flex-col rounded-2xl border border-slate-200/90 bg-white p-5 pr-16 shadow-[0_2px_8px_-6px_rgba(15,23,42,0.18)] transition duration-200 hover:-translate-y-1 hover:border-violet-200 hover:shadow-[0_18px_40px_-24px_rgba(55,44,114,0.35)] focus-visible:outline-violet-600 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-violet-900"
      >
        <span className="grid size-11 place-items-center rounded-xl bg-violet-50 text-lg text-violet-700 transition group-hover:bg-violet-600 group-hover:text-white dark:bg-violet-950 dark:text-violet-300">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
          >
            {tool.category === "image" ? (
              <>
                <rect x="3" y="3" width="18" height="18" rx="4" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <path d="m21 15-5-5L5 21" />
              </>
            ) : tool.category === "pdf" ? (
              <>
                <path d="M7 3h7l5 5v13H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Z" />
                <path d="M14 3v6h6" />
              </>
            ) : tool.category === "developer" ? (
              <path
                d="m8 8-4 4 4 4m8-8 4 4-4 4m-3-11-2 14"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : tool.category === "calculators" ? (
              <>
                <rect x="5" y="3" width="14" height="18" rx="2" />
                <path
                  d="M8 7h8M8 12h1m3 0h1m3 0h.01M8 16h1m3 0h1m3 0h.01"
                  strokeLinecap="round"
                />
              </>
            ) : tool.category === "text" ? (
              <path d="M4 6h16M4 12h16M4 18h10" strokeLinecap="round" />
            ) : (
              <path d="m12 3 2 6 6 3-6 2-2 7-2-7-6-2 6-3 2-6Z" />
            )}
          </svg>
        </span>
        <div className="mt-4 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          <span>{categoryName}</span>
          <span className="size-1 rounded-full bg-slate-300" />
          <span>Free</span>
          {tool.isPopular && (
            <span className="ml-auto rounded-full bg-violet-50 px-2 py-1 text-[9px] text-violet-700 dark:bg-violet-950 dark:text-violet-300">
              Popular
            </span>
          )}
        </div>
        <h3 className="mt-1.5 font-semibold text-slate-950 dark:text-white">
          {tool.name}
        </h3>
        <p className="mt-1.5 flex-1 text-sm leading-6 text-slate-500 dark:text-slate-400">
          {tool.description}
        </p>
        <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-violet-700 opacity-0 transition group-hover:translate-x-1 group-hover:opacity-100 dark:text-violet-300">
          Open tool <span aria-hidden="true">→</span>
        </span>
      </Link>
      <div className="absolute right-4 top-4">
        <FavoriteToggle toolId={tool.id} toolName={tool.name} />
      </div>
    </article>
  );
}
