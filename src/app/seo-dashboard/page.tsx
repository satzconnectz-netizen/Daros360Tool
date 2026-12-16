import type { Metadata } from "next";
import Link from "next/link";
import { SeoBuildReportPanel } from "@/components/seo-build-report";
import { getSeoAuditReport } from "@/lib/seo-audit";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata({
  title: "SEO Registry Audit Dashboard",
  description:
    "Review registry-derived technical SEO checks for Daros 360 Tools. This dashboard does not report Google rankings or traffic.",
  path: "/seo-dashboard",
  robots: { index: false, follow: true },
});

export default function SeoDashboardPage() {
  const report = getSeoAuditReport();
  const checks = report.technicalChecks;
  const metrics = [
    ["Active tool pages", checks.totalActiveToolPages],
    ["Indexable tool pages", checks.indexableToolPages],
    ["Pages with SEO titles", checks.pagesWithTitles],
    ["Pages missing descriptions", checks.pagesMissingDescriptions],
    ["Duplicate SEO titles", checks.duplicateTitles],
    ["Duplicate descriptions", checks.duplicateDescriptions],
    ["Missing canonical URLs", checks.missingCanonicalUrls],
    ["Invalid canonical URLs", checks.invalidCanonicalUrls],
    ["Missing Open Graph sets", checks.pagesMissingOpenGraph],
    ["Missing Twitter card sets", checks.pagesMissingTwitter],
    ["Missing robots directives", checks.pagesMissingRobots],
    ["Missing tool structured data", checks.pagesMissingStructuredData],
    ["Intentional noindex pages", checks.noindexPages],
    ["Sitemap URL count", checks.sitemapPageCount],
    ["Registry metadata coverage", `${checks.seoCompletenessPercent}%`],
  ];

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <header className="max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-wide text-violet-700 dark:text-violet-300">
          Local technical checks
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
          SEO audit dashboard
        </h1>
        <p className="mt-4 leading-7 text-slate-600 dark:text-slate-300">
          This report evaluates tool-registry metadata and shared page
          configuration. It is not a crawl of deployed HTML and does not show
          Google indexing, rankings, or visitor traffic.
        </p>
      </header>

      <section className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {metrics.map(([label, value]) => (
          <div
            key={label}
            className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-2 text-2xl font-bold">{value}</p>
          </div>
        ))}
      </section>

      <SeoBuildReportPanel />

      <section className="mt-10 rounded-2xl border border-slate-200 p-5 dark:border-slate-800">
        <h2 className="text-xl font-bold">What these numbers mean</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-600 dark:text-slate-300">
          <li>
            Canonical, Open Graph, and structured-data coverage is derived from
            the shared metadata helpers and tool registry.
          </li>
          <li>
            The coverage percentage is the coverage of seven registry metadata
            checks for indexable tool pages; it is not a quality score or
            ranking prediction.
          </li>
          <li>
            The production HTML audit checks prerendered image alt attributes.
            User-generated previews and client-only states are not present in
            build output.
          </li>
          <li>
            Search performance and indexing require Search Console data; this
            dashboard does not invent or estimate them.
          </li>
        </ul>
        <p className="mt-4 text-sm">
          The registry report is available at{" "}
          <a
            className="font-semibold text-violet-700 underline dark:text-violet-300"
            href="/seo-report.json"
          >
            /seo-report.json
          </a>{" "}
          and the generated HTML audit at{" "}
          <a
            className="font-semibold text-violet-700 underline dark:text-violet-300"
            href="/seo-build-report.json"
          >
            /seo-build-report.json
          </a>
          . See the{" "}
          <Link
            className="font-semibold text-violet-700 underline dark:text-violet-300"
            href="/seo-documentation"
          >
            SEO implementation guide
          </Link>{" "}
          for Search Console setup and validation steps.
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-bold">Individual tool-page checks</h2>
        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
            <thead className="bg-slate-50 dark:bg-slate-900">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Tool page
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Indexing
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Metadata
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Content notes
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {report.toolPages.map((tool) => (
                <tr key={tool.id} className="align-top">
                  <th scope="row" className="px-4 py-3 font-medium">
                    <Link
                      href={tool.path}
                      className="text-violet-700 underline dark:text-violet-300"
                    >
                      {tool.name}
                    </Link>
                    <span className="mt-1 block max-w-xs break-all text-xs font-normal text-slate-500">
                      {tool.path}
                    </span>
                  </th>
                  <td className="px-4 py-3">
                    {tool.indexable ? "Indexable" : "Noindex"}
                  </td>
                  <td className="px-4 py-3">
                    <ul className="space-y-1">
                      <li>Title: {tool.title ? "present" : "missing"}</li>
                      <li>
                        Description: {tool.description ? "present" : "missing"}
                      </li>
                      <li>
                        Canonical: {tool.canonical ? "configured" : "missing"}
                      </li>
                      <li>
                        Open Graph: {tool.openGraph ? "configured" : "missing"}
                      </li>
                      <li>
                        Structured data:{" "}
                        {tool.structuredData ? "configured" : "not applicable"}
                      </li>
                    </ul>
                  </td>
                  <td className="max-w-md px-4 py-3">
                    {tool.recommendations.length ? (
                      <ul className="list-disc space-y-1 pl-4">
                        {tool.recommendations.map((recommendation) => (
                          <li key={recommendation}>{recommendation}</li>
                        ))}
                      </ul>
                    ) : (
                      "No registry-level recommendation."
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
