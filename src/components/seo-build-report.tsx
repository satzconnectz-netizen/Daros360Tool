"use client";

import { useEffect, useState } from "react";

type PageAudit = {
  path: string;
  indexable: boolean;
  title: string;
  description: string;
  canonical: string;
  robots: string;
  h1Count: number;
  imagesMissingAlt: number;
  structuredDataCount: number;
  structuredDataValid: boolean;
  inSitemap: boolean;
};

type SeoBuildReport = {
  generatedAt: string;
  generatedFrom: string;
  runtimeChecks?: {
    scope: string;
    sitemapPagesChecked: number;
    sitemapPagesWithUnexpectedStatus: number;
    endpointStatuses: Record<string, number>;
    notFoundStatus: number;
    redirectsDetected: number;
    failures: string[];
  };
  technicalChecks: {
    htmlPagesScanned: number;
    pagesMissingTitle: number;
    pagesMissingDescription: number;
    duplicateTitles: number;
    duplicateDescriptions: number;
    pagesMissingCanonicals: number;
    pagesWithInvalidCanonicals: number;
    duplicateCanonicals: number;
    pagesMissingOpenGraph: number;
    pagesMissingTwitter: number;
    pagesMissingRobots: number;
    pagesWithInvalidH1Count: number;
    imagesMissingAltText: number;
    pagesMissingStructuredData: number;
    pagesWithInvalidStructuredData: number;
    pagesMissingViewport: number;
    brokenInternalLinks: number;
    missingSitemapPages: number;
    noindexPagesInSitemap: number;
    duplicateSitemapUrls: number;
    invalidSitemapUrls: number;
    sitemapUrlCount: number;
    robotsValid: boolean;
  };
  criticalErrors: string[];
  limitations: string[];
  brokenInternalLinkDetails: { source: string; target: string }[];
  pages: PageAudit[];
};

function isSeoBuildReport(value: unknown): value is SeoBuildReport {
  if (!value || typeof value !== "object") return false;
  const report = value as Partial<SeoBuildReport>;
  return (
    typeof report.generatedAt === "string" &&
    typeof report.technicalChecks === "object" &&
    report.technicalChecks !== null &&
    Array.isArray(report.criticalErrors) &&
    Array.isArray(report.pages)
  );
}

export function SeoBuildReportPanel() {
  const [report, setReport] = useState<SeoBuildReport | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/seo-build-report.json", {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(
            "The production build report is unavailable. Run npm run build to generate it.",
          );
        }
        const data: unknown = await response.json();
        if (!isSeoBuildReport(data)) {
          throw new Error(
            "The generated SEO build report has an invalid shape.",
          );
        }
        setReport(data);
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          caught instanceof Error
            ? caught.message
            : "The generated SEO build report could not be loaded.",
        );
      });

    return () => controller.abort();
  }, []);

  const panelClass =
    "rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900";

  return (
    <section className="mt-10" aria-labelledby="rendered-seo-audit-heading">
      <div className="max-w-3xl">
        <h2
          id="rendered-seo-audit-heading"
          className="text-2xl font-bold tracking-tight"
        >
          Production HTML audit
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
          This build-time check examines prerendered pages, metadata, headings,
          image alt attributes, internal links, structured-data JSON, sitemap,
          robots.txt, and the responsive viewport declaration. It does not
          measure field Core Web Vitals or search rankings.
        </p>
      </div>

      {error && (
        <p role="status" className={`${panelClass} mt-4 text-sm`}>
          {error}
        </p>
      )}

      {!report && !error && (
        <p role="status" className={`${panelClass} mt-4 text-sm`}>
          Loading the latest production build report…
        </p>
      )}

      {report && (
        <>
          <p role="status" className="sr-only">
            Production HTML audit loaded with{" "}
            {report.technicalChecks.htmlPagesScanned} pages.
          </p>
          <div
            className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
            aria-label="Rendered HTML audit results"
          >
            {[
              ["HTML pages scanned", report.technicalChecks.htmlPagesScanned],
              [
                "Pages missing titles",
                report.technicalChecks.pagesMissingTitle,
              ],
              [
                "Pages missing descriptions",
                report.technicalChecks.pagesMissingDescription,
              ],
              [
                "Duplicate canonical URLs",
                report.technicalChecks.duplicateCanonicals,
              ],
              [
                "Pages missing canonical URLs",
                report.technicalChecks.pagesMissingCanonicals,
              ],
              [
                "Pages with invalid canonicals",
                report.technicalChecks.pagesWithInvalidCanonicals,
              ],
              [
                "Pages missing robots directives",
                report.technicalChecks.pagesMissingRobots,
              ],
              [
                "Pages missing exactly one H1",
                report.technicalChecks.pagesWithInvalidH1Count,
              ],
              [
                "Images missing alt attributes",
                report.technicalChecks.imagesMissingAltText,
              ],
              [
                "Broken internal links",
                report.technicalChecks.brokenInternalLinks,
              ],
              [
                "Pages missing from sitemap",
                report.technicalChecks.missingSitemapPages,
              ],
              [
                "Noindex pages in sitemap",
                report.technicalChecks.noindexPagesInSitemap,
              ],
              [
                "Duplicate sitemap URLs",
                report.technicalChecks.duplicateSitemapUrls,
              ],
              [
                "Invalid sitemap URLs",
                report.technicalChecks.invalidSitemapUrls,
              ],
              ["Sitemap URL count", report.technicalChecks.sitemapUrlCount],
              [
                "Pages missing structured data",
                report.technicalChecks.pagesMissingStructuredData,
              ],
              [
                "Invalid structured data",
                report.technicalChecks.pagesWithInvalidStructuredData,
              ],
              [
                "Pages missing viewport",
                report.technicalChecks.pagesMissingViewport,
              ],
              ["Duplicate titles", report.technicalChecks.duplicateTitles],
              [
                "Duplicate descriptions",
                report.technicalChecks.duplicateDescriptions,
              ],
              [
                "Missing Open Graph sets",
                report.technicalChecks.pagesMissingOpenGraph,
              ],
              [
                "Missing Twitter cards",
                report.technicalChecks.pagesMissingTwitter,
              ],
              [
                "robots.txt valid",
                report.technicalChecks.robotsValid ? "Yes" : "No",
              ],
            ].map(([label, value]) => (
              <div key={label} className={panelClass}>
                <p className="text-sm text-slate-500">{label}</p>
                <p className="mt-2 text-2xl font-bold">{value}</p>
              </div>
            ))}
          </div>

          <div
            className={`mt-4 rounded-xl border p-4 text-sm ${
              report.criticalErrors.length
                ? "border-red-300 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-100"
                : "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100"
            }`}
          >
            <p className="font-semibold">
              {report.criticalErrors.length
                ? "Critical build validation errors"
                : "No critical build validation errors"}
            </p>
            <p className="mt-1">
              Generated {new Date(report.generatedAt).toLocaleString()} from{" "}
              {report.generatedFrom}.
            </p>
            {report.criticalErrors.length > 0 && (
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {report.criticalErrors.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </div>

          {report.runtimeChecks && (
            <div className={`${panelClass} mt-3 text-sm`}>
              <p className="font-semibold">Local HTTP status smoke test</p>
              <p className="mt-1 text-slate-600 dark:text-slate-300">
                {report.runtimeChecks.scope}:{" "}
                {report.runtimeChecks.sitemapPagesChecked} sitemap pages
                checked, {report.runtimeChecks.sitemapPagesWithUnexpectedStatus}{" "}
                with unexpected status; the test 404 returned HTTP{" "}
                {report.runtimeChecks.notFoundStatus};{" "}
                {report.runtimeChecks.redirectsDetected} unexpected redirects.
                Hosting-level HTTP-to-HTTPS behavior still requires deployment
                verification.
              </p>
            </div>
          )}

          <details className={`${panelClass} mt-4`}>
            <summary className="cursor-pointer font-semibold">
              Per-page rendered checks (
              {
                report.pages.filter((page) => page.path.startsWith("/tools/"))
                  .length
              }{" "}
              tool and category routes)
            </summary>
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
                <thead>
                  <tr>
                    <th scope="col" className="px-3 py-2">
                      Route
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Title and description
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Canonical
                    </th>
                    <th scope="col" className="px-3 py-2">
                      H1
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Missing alt
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Structured data
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Sitemap
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {report.pages
                    .filter((page) => page.path.startsWith("/tools/"))
                    .map((page) => (
                      <tr key={page.path}>
                        <th scope="row" className="px-3 py-2 font-medium">
                          <a
                            href={page.path}
                            className="text-violet-700 underline dark:text-violet-300"
                          >
                            {page.path}
                          </a>
                        </th>
                        <td className="px-3 py-2">
                          {page.title ? "Title" : "Missing title"} /{" "}
                          {page.description
                            ? "Description"
                            : "Missing description"}
                        </td>
                        <td className="px-3 py-2">
                          {page.canonical ? "Present" : "Missing"}
                        </td>
                        <td className="px-3 py-2">{page.h1Count}</td>
                        <td className="px-3 py-2">{page.imagesMissingAlt}</td>
                        <td className="px-3 py-2">
                          {page.structuredDataCount
                            ? page.structuredDataValid
                              ? "Valid JSON"
                              : "Invalid JSON"
                            : "Not present"}
                        </td>
                        <td className="px-3 py-2">
                          {page.inSitemap
                            ? "Included"
                            : page.indexable
                              ? "Missing"
                              : "Excluded (noindex)"}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </details>

          <details className={`${panelClass} mt-3`}>
            <summary className="cursor-pointer font-semibold">
              Build-audit limitations
            </summary>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">
              {report.limitations.map((limitation) => (
                <li key={limitation}>{limitation}</li>
              ))}
            </ul>
          </details>
        </>
      )}
    </section>
  );
}
