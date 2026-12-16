import type { Metadata } from "next";
import { StructuredBreadcrumbs } from "@/components/seo-structured-data";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata({
  title: "SEO Metadata and Search Console Guide",
  description:
    "Learn how Daros 360 Tools manages page metadata, sitemap generation, structured data, validation, and Google Search Console setup.",
  path: "/seo-documentation",
});

export default function SeoDocumentationPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <StructuredBreadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "SEO documentation", href: "/seo-documentation" },
        ]}
      />
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
        SEO implementation guide
      </h1>
      <p className="mt-4 leading-7 text-slate-600 dark:text-slate-300">
        Tool-page SEO is derived from the static registry and shared Next.js
        metadata helpers. Search Console verification and search-performance
        monitoring still require access to the site owner&apos;s Google account.
      </p>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Managing metadata for a tool</h2>
        <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
          Add an accurate, distinct <code>seoTitle</code>,{" "}
          <code>seoDescription</code>, and relevant <code>keywords</code> to the
          tool definition in <code>src/config/tools.ts</code> or{" "}
          <code>src/config/extended-tools.ts</code>. The dynamic tool route uses
          the category and slug to build the page URL. The shared helper adds
          its canonical, Open Graph, and Twitter metadata. Keep descriptions
          specific to behavior the tool actually implements; do not make
          unsupported privacy, performance, or output claims.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Sitemap and crawler directives</h2>
        <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
          Next.js generates{" "}
          <a className="underline" href="/sitemap.xml">
            sitemap.xml
          </a>{" "}
          from the public static pages, active categories, and indexable tool
          registry entries. Tool entries marked <code>isIndexable: false</code>{" "}
          retain their route but receive a noindex directive and are excluded
          from the sitemap.{" "}
          <a className="underline" href="/robots.txt">
            robots.txt
          </a>{" "}
          points crawlers to the sitemap. The generated registry report is
          available at{" "}
          <a className="underline" href="/seo-report.json">
            /seo-report.json
          </a>
          . The production build also validates prerendered HTML and creates{" "}
          <a className="underline" href="/seo-build-report.json">
            /seo-build-report.json
          </a>
          . Critical metadata, heading, alt-attribute, link, sitemap, robots, or
          structured-data errors fail the build.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Structured data validation</h2>
        <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
          The site emits Organization and WebSite JSON-LD, tool
          SoftwareApplication data for indexable tool pages, collection data for
          categories, and BreadcrumbList data for visible breadcrumbs. FAQ
          content is visible on each tool page. Structured data does not
          guarantee enhanced search results. Before release, inspect
          representative production URLs with Google&apos;s Rich Results Test
          and Schema Markup Validator, and fix critical errors without adding
          fabricated prices, reviews, or ratings.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Connect Google Search Console</h2>
        <ol className="mt-3 list-decimal space-y-3 pl-5 leading-7 text-slate-600 dark:text-slate-300">
          <li>
            Add the verified HTTPS property{" "}
            <code>https://daros360tools.com</code> or choose a domain property
            in Search Console.
          </li>
          <li>
            Configure the hosting provider to redirect HTTP requests to HTTPS.
            The app emits an HSTS response header, which browsers honor after a
            secure visit; it is not a substitute for the hosting redirect.
          </li>
          <li>
            For HTML-tag verification, set the build environment variable{" "}
            <code>NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION</code> to the token
            supplied by Search Console, then deploy and confirm the meta tag is
            present in the page head. Alternatively, add the provided TXT record
            to the domain&apos;s DNS and complete verification there.
          </li>
          <li>
            In Search Console, submit{" "}
            <code>https://daros360tools.com/sitemap.xml</code>. Submission is a
            request to discover URLs, not a guarantee of crawling or indexing.
          </li>
          <li>
            Use URL Inspection to check individual canonical and indexing
            status. Recheck after deployment; this site does not claim that
            verification or indexing has already completed.
          </li>
        </ol>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Monitor Core Web Vitals</h2>
        <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
          Use PageSpeed Insights and the Search Console Core Web Vitals report
          on deployed mobile and desktop pages. Review Largest Contentful Paint,
          Interaction to Next Paint, and Cumulative Layout Shift with real field
          data where available. Tool workspaces are dynamically imported, and
          local AI model downloads begin only after a user action. Run
          Lighthouse on representative category, tool, and homepage routes after
          changes; lab scores are not a substitute for field data.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Content and indexing checks</h2>
        <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
          The{" "}
          <a className="underline" href="/seo-dashboard">
            SEO dashboard
          </a>{" "}
          reports registry checks and per-page prerendered HTML diagnostics.
          Review useful instructions, a meaningful FAQ, working related links,
          and descriptive alternative text for informative images. Build checks
          cannot determine whether Google has indexed a page, whether copy is
          useful to visitors, how the page renders at every viewport, or how it
          ranks.
        </p>
      </section>
    </main>
  );
}
