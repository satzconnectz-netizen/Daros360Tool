import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";

export const metadata: Metadata = {
  title: "Page Not Found",
  description: "The page you are looking for could not be found.",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <main className="flex min-h-[65vh] flex-col items-center justify-center px-5 py-16 text-center">
      <Logo className="h-12 w-auto" />
      <p className="mt-8 text-sm font-bold tracking-[0.16em] text-blue-600">
        404
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
        We couldn&apos;t find that page
      </h1>
      <p className="mt-3 max-w-md text-slate-600 dark:text-slate-300">
        The page or tool may have moved. Explore Daros 360 Tools or return to
        the homepage.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link
          href="/tools"
          className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          Explore all tools
        </Link>
        <Link
          href="/"
          className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-violet-500 hover:text-violet-700 dark:border-slate-700 dark:text-slate-200"
        >
          Go to homepage
        </Link>
      </div>
    </main>
  );
}
