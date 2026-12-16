import Link from "next/link";
import { Logo } from "./logo";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 sm:py-14 md:grid-cols-[1.4fr_0.8fr_0.8fr_0.8fr]">
        <div className="max-w-sm">
          <div className="inline-flex rounded-xl bg-white px-2 py-1">
            <Logo className="h-auto w-[200px]" />
          </div>
          <p className="mt-4 text-sm font-semibold text-slate-700 dark:text-slate-200">
            Daros 360 Tools — Every Tool. One Destination.
          </p>
          <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
            Small tasks, meet simpler solutions. Useful online tools for work,
            study and everything in between.
          </p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            Private, browser-based tools
          </div>
        </div>
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Explore tools
          </h3>
          <div className="mt-4 grid gap-3 text-sm text-slate-500 dark:text-slate-400">
            <Link
              className="hover:text-violet-700 dark:hover:text-violet-300"
              href="/tools"
            >
              All tools
            </Link>
            <Link
              className="hover:text-violet-700 dark:hover:text-violet-300"
              href="/tools/image"
            >
              Image tools
            </Link>
            <Link
              className="hover:text-violet-700 dark:hover:text-violet-300"
              href="/tools/pdf"
            >
              PDF tools
            </Link>
            <Link
              className="hover:text-violet-700 dark:hover:text-violet-300"
              href="/tools/text"
            >
              Text tools
            </Link>
          </div>
        </div>
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            More categories
          </h3>
          <div className="mt-4 grid gap-3 text-sm text-slate-500 dark:text-slate-400">
            <Link
              className="hover:text-violet-700 dark:hover:text-violet-300"
              href="/tools/developer"
            >
              Developer tools
            </Link>
            <Link
              className="hover:text-violet-700 dark:hover:text-violet-300"
              href="/tools/calculators"
            >
              Calculators
            </Link>
            <Link
              className="hover:text-violet-700 dark:hover:text-violet-300"
              href="/tools/productivity"
            >
              Productivity
            </Link>
            <Link
              className="hover:text-violet-700 dark:hover:text-violet-300"
              href="/tools/designer"
            >
              Designer tools
            </Link>
            <Link
              className="hover:text-violet-700 dark:hover:text-violet-300"
              href="/tools/ai"
            >
              AI tools
            </Link>
            <Link
              className="hover:text-violet-700 dark:hover:text-violet-300"
              href="/pricing"
            >
              Pricing
            </Link>
          </div>
        </div>
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Daros 360 Tools
          </h3>
          <div className="mt-4 grid gap-3 text-sm text-slate-500 dark:text-slate-400">
            <Link
              className="hover:text-violet-700 dark:hover:text-violet-300"
              href="/about"
            >
              About us
            </Link>
            <Link
              className="hover:text-violet-700 dark:hover:text-violet-300"
              href="/contact"
            >
              Contact
            </Link>
            <Link
              className="hover:text-violet-700 dark:hover:text-violet-300"
              href="/privacy-policy"
            >
              Privacy policy
            </Link>
            <Link
              className="hover:text-violet-700 dark:hover:text-violet-300"
              href="/terms"
            >
              Terms of use
            </Link>
            <Link
              className="hover:text-violet-700 dark:hover:text-violet-300"
              href="/seo-documentation"
            >
              SEO documentation
            </Link>
            <Link
              className="hover:text-violet-700 dark:hover:text-violet-300"
              href="/seo-dashboard"
            >
              SEO dashboard
            </Link>
          </div>
        </div>
      </div>
      <div className="border-t border-slate-200 dark:border-slate-800">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 dark:text-slate-400">
          <span>© 2026 Daros 360 Tools. All rights reserved.</span>
          <span>Thoughtful tools for your everyday workflow.</span>
          <Link
            className="hover:text-violet-700 dark:hover:text-violet-300"
            href="/cookie-policy"
          >
            Cookie policy
          </Link>
        </div>
      </div>
    </footer>
  );
}
