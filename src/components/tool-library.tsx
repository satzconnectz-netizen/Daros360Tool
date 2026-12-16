"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  categories,
  getPrimaryCategories,
  getToolCategoryIds,
  type ToolCategoryId,
} from "@/config/categories";
import { activeTools, toolRegistry, type ToolDefinition } from "@/config/tools";
import {
  clearRecentlyUsed,
  setFavorites,
  useToolPreferenceIds,
} from "@/lib/local-preferences";
import { searchTools } from "@/lib/tool-search";
import { ToolCard } from "./tool-card";

type ToolFilter = "all" | "favorites" | "recently-used" | ToolCategoryId;

export function ToolLibrary({
  initialCategory,
}: {
  initialCategory?: ToolCategoryId;
}) {
  const [filter, setFilter] = useState<ToolFilter>(initialCategory ?? "all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"recommended" | "name">("recommended");
  const favorites = useToolPreferenceIds("favorites");
  const recentlyUsed = useToolPreferenceIds("recently-used");

  const visibleTools = useMemo(() => {
    let candidates = activeTools;
    if (filter === "favorites") {
      candidates = activeTools.filter((tool) => favorites.includes(tool.id));
    } else if (filter === "recently-used") {
      candidates = recentlyUsed
        .map((id) => toolRegistry.get(id))
        .filter((tool): tool is ToolDefinition => tool?.isActive === true);
    } else if (filter !== "all") {
      const categoryIds = getToolCategoryIds(filter);
      candidates = activeTools.filter((tool) =>
        categoryIds.includes(tool.category),
      );
    }

    const matches = searchTools(query, candidates);
    if (filter === "recently-used") return matches;
    return [...matches].sort((a, b) =>
      sort === "name"
        ? a.name.localeCompare(b.name)
        : Number(b.isPopular) - Number(a.isPopular) ||
          a.name.localeCompare(b.name),
    );
  }, [favorites, filter, query, recentlyUsed, sort]);

  const primaryCategories = getPrimaryCategories();
  const nestedCategory = categories.find(({ id }) => id === initialCategory);
  const visibleCategories =
    nestedCategory &&
    !primaryCategories.some(({ id }) => id === initialCategory)
      ? [...primaryCategories, nestedCategory]
      : primaryCategories;
  const filterOptions: {
    id: ToolFilter;
    label: string;
    count?: number;
    href?: string;
  }[] = [
    {
      id: "all",
      label: "All tools",
      count: activeTools.length,
      href: "/tools",
    },
    ...visibleCategories.map((category) => ({
      id: category.id,
      label: category.name,
      count: activeTools.filter((tool) =>
        getToolCategoryIds(category.id).includes(tool.category),
      ).length,
      href: `/tools/${category.slug}`,
    })),
    { id: "favorites", label: "Favorites", count: favorites.length },
    {
      id: "recently-used",
      label: "Recently used",
      count: recentlyUsed.length,
    },
  ];

  return (
    <div>
      <div className="mt-8 flex flex-col gap-4 lg:flex-row">
        <label className="relative block min-w-0 flex-1">
          <span className="sr-only">Search tools</span>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-slate-400"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <circle cx="10.8" cy="10.8" r="6.8" />
            <path d="m16 16 4.4 4.4" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by tool, task or category..."
            className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-12 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-100 dark:border-slate-700 dark:bg-slate-900 dark:focus:ring-violet-950"
          />
        </label>
        <label className="flex h-12 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
          <span>Sort by</span>
          <select
            value={sort}
            onChange={(event) =>
              setSort(event.target.value === "name" ? "name" : "recommended")
            }
            className="h-full bg-transparent font-semibold text-slate-800 outline-none dark:text-slate-100"
            aria-label="Sort tools"
          >
            <option value="recommended">Recommended</option>
            <option value="name">Name A–Z</option>
          </select>
        </label>
      </div>

      <div
        className="mt-5 flex w-full flex-wrap justify-start gap-3 overflow-visible pb-2"
        role="group"
        aria-label="Filter tools by category or preference"
      >
        {filterOptions.map((option) => {
          const className = `inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
            filter === option.id
              ? "border-blue-600 bg-blue-600 text-white"
              : "border-slate-200 bg-white text-slate-600 hover:border-violet-300 hover:text-violet-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-violet-300"
          }`;
          const contents = (
            <>
              {option.label}
              {option.count !== undefined && (
                <span
                  className={`text-[10px] ${
                    filter === option.id ? "text-violet-100" : "text-slate-400"
                  }`}
                >
                  {option.count}
                </span>
              )}
            </>
          );

          return option.href ? (
            <Link
              key={option.id}
              href={option.href}
              prefetch
              aria-current={filter === option.id ? "page" : undefined}
              onClick={() => {
                if (
                  initialCategory === option.id ||
                  (option.id === "all" && !initialCategory)
                ) {
                  setFilter(option.id);
                }
              }}
              className={className}
            >
              {contents}
            </Link>
          ) : (
            <button
              key={option.id}
              type="button"
              aria-pressed={filter === option.id}
              onClick={() => setFilter(option.id)}
              className={className}
            >
              {contents}
            </button>
          );
        })}
      </div>

      <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
        <p
          className="text-sm text-slate-500 dark:text-slate-400"
          aria-live="polite"
        >
          {visibleTools.length} {visibleTools.length === 1 ? "tool" : "tools"}
          {query.trim() ? ` matching “${query.trim()}”` : ""}
        </p>
        {filter === "favorites" && favorites.length > 0 && (
          <button
            type="button"
            onClick={() => setFavorites([])}
            className="text-xs font-semibold text-slate-500 hover:text-red-600"
          >
            Clear favorites
          </button>
        )}
        {filter === "recently-used" && recentlyUsed.length > 0 && (
          <button
            type="button"
            onClick={clearRecentlyUsed}
            className="text-xs font-semibold text-slate-500 hover:text-red-600"
          >
            Clear history
          </button>
        )}
      </div>

      {visibleTools.length ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visibleTools.map((tool) => (
            <ToolCard key={tool.id} tool={tool} />
          ))}
        </div>
      ) : (
        <div className="mt-4 rounded-2xl border border-dashed border-slate-300 px-5 py-14 text-center dark:border-slate-700">
          <p className="font-semibold text-slate-800 dark:text-white">
            {filter === "favorites"
              ? "No favorite tools yet"
              : filter === "recently-used"
                ? "No recently used tools yet"
                : "No matching tools"}
          </p>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            {filter === "favorites"
              ? "Save a tool with the heart button and it will appear here."
              : filter === "recently-used"
                ? "Tools you open will be listed here for quick access."
                : "Try a different search or category."}
          </p>
          {(filter === "favorites" || filter === "recently-used") && (
            <button
              type="button"
              onClick={() => setFilter("all")}
              className="mt-4 text-sm font-semibold text-violet-700 hover:underline dark:text-violet-300"
            >
              Browse all tools
            </button>
          )}
        </div>
      )}
    </div>
  );
}
