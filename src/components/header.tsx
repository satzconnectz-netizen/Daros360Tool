"use client";

import Link from "next/link";
import { useState } from "react";
import { GlobalSearch } from "./global-search";
import { Logo } from "./logo";

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);

  function toggleTheme() {
    const enabled = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", enabled);
    try {
      localStorage.setItem("daros-360-tools-theme", enabled ? "dark" : "light");
    } catch {
      // Theme still works for the current page if storage is unavailable.
    }
  }

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/90">
      <div className="mx-auto flex h-24 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5"
          aria-label="Daros 360 Tools home"
        >
          <span className="rounded-xl bg-white p-1">
            <Logo className="hidden h-auto w-[198px] sm:block" variant="full" />
            <Logo className="size-12 sm:hidden" variant="mark" />
          </span>
        </Link>
        <nav
          className="ml-4 hidden items-center gap-4 text-[11px] font-medium text-slate-600 xl:flex dark:text-slate-300"
          aria-label="Main navigation"
        >
          <Link href="/tools" className="transition-colors hover:text-blue-600">
            All Tools
          </Link>
          <Link
            href="/tools/image"
            prefetch
            className="transition-colors hover:text-blue-600"
          >
            Image & PDF
          </Link>
          <Link
            href="/tools/text"
            prefetch
            className="transition-colors hover:text-blue-600"
          >
            Text
          </Link>
          <Link
            href="/tools/developer"
            prefetch
            className="transition-colors hover:text-blue-600"
          >
            Developer
          </Link>
          <Link
            href="/tools/designer"
            prefetch
            className="transition-colors hover:text-blue-600"
          >
            Designer
          </Link>
          <Link
            href="/tools/ai"
            prefetch
            className="transition-colors hover:text-blue-600"
          >
            AI Tools
          </Link>
          <Link
            href="/tools/calculators"
            prefetch
            className="transition-colors hover:text-blue-600"
          >
            Calculators
          </Link>
          <Link
            href="/tools/productivity"
            prefetch
            className="transition-colors hover:text-blue-600"
          >
            Productivity
          </Link>
          <Link href="/about" className="transition-colors hover:text-blue-600">
            About
          </Link>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <GlobalSearch />
          <button
            type="button"
            onClick={toggleTheme}
            className="grid size-10 shrink-0 place-items-center rounded-xl border border-slate-200 text-slate-600 transition hover:border-violet-200 hover:bg-violet-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-900"
            aria-label="Toggle light and dark themes"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-[18px] dark:hidden"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
            >
              <path
                d="M20.2 15.4A8.5 8.5 0 0 1 8.6 3.8 8.6 8.6 0 1 0 20.2 15.4Z"
                strokeLinejoin="round"
              />
            </svg>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="hidden size-[18px] dark:block"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
            >
              <circle cx="12" cy="12" r="4" />
              <path
                d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"
                strokeLinecap="round"
              />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            className="grid size-10 place-items-center rounded-xl border border-slate-200 text-slate-700 xl:hidden dark:border-slate-700 dark:text-slate-200"
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
          >
            {mobileOpen ? (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="m6 6 12 12M18 6 6 18" strokeLinecap="round" />
              </svg>
            ) : (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              </svg>
            )}
          </button>
        </div>
      </div>
      {mobileOpen && (
        <nav
          id="mobile-navigation"
          className="border-t border-slate-200 bg-white px-4 py-3 xl:hidden dark:border-slate-800 dark:bg-slate-950"
          aria-label="Mobile navigation"
        >
          {[
            ["All Tools", "/tools"],
            ["Image & PDF", "/tools/image"],
            ["Text Tools", "/tools/text"],
            ["Developer Tools", "/tools/developer"],
            ["Designer Tools", "/tools/designer"],
            ["AI Tools", "/tools/ai"],
            ["Calculator Tools", "/tools/calculators"],
            ["Productivity Tools", "/tools/productivity"],
            ["About Daros 360 Tools", "/about"],
          ].map(([label, href]) => (
            <Link
              key={href}
              href={href}
              prefetch={href.startsWith("/tools/")}
              onClick={() => setMobileOpen(false)}
              className="block rounded-lg px-3 py-3 text-sm font-medium text-slate-700 hover:bg-blue-50 dark:text-slate-200 dark:hover:bg-slate-900"
            >
              {label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
