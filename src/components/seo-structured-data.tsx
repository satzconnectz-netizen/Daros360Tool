import Link from "next/link";
import { categories } from "@/config/categories";
import type { ToolDefinition } from "@/config/tools";
import { absoluteUrl, siteName, siteUrl } from "@/lib/seo";

type BreadcrumbItem = {
  label: string;
  href: string;
};

function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}

export function SiteStructuredData() {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Organization",
            "@id": `${siteUrl}/#organization`,
            name: siteName,
            url: siteUrl,
            description:
              "Free, browser-based online tools for work, study, and everyday tasks.",
          },
          {
            "@type": "WebSite",
            "@id": `${siteUrl}/#website`,
            name: siteName,
            url: siteUrl,
            publisher: { "@id": `${siteUrl}/#organization` },
            inLanguage: "en",
          },
        ],
      }}
    />
  );
}

export function StructuredBreadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  return (
    <>
      <nav className="mb-5 text-sm text-slate-500" aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-2">
          {items.map((item, index) => {
            const current = index === items.length - 1;
            return (
              <li key={item.href} className="flex items-center gap-2">
                {current ? (
                  <span aria-current="page">{item.label}</span>
                ) : (
                  <Link
                    href={item.href}
                    className="transition hover:text-violet-700 dark:hover:text-violet-300"
                  >
                    {item.label}
                  </Link>
                )}
                {!current && <span aria-hidden="true">/</span>}
              </li>
            );
          })}
        </ol>
      </nav>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: items.map((item, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: item.label,
            item: absoluteUrl(item.href),
          })),
        }}
      />
    </>
  );
}

export function CollectionStructuredData({
  name,
  description,
  path,
}: {
  name: string;
  description: string;
  path: string;
}) {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name,
        description,
        url: absoluteUrl(path),
        isPartOf: { "@id": `${siteUrl}/#website` },
        inLanguage: "en",
      }}
    />
  );
}

export function ToolStructuredData({ tool }: { tool: ToolDefinition }) {
  if (tool.isIndexable === false) return null;
  const category = categories.find((item) => item.id === tool.category);
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        name: tool.name,
        description: tool.seoDescription,
        url: absoluteUrl(
          `/tools/${category?.slug ?? tool.category}/${tool.slug}`,
        ),
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Any",
        isAccessibleForFree: true,
        offers: {
          "@type": "Offer",
          price: 0,
          priceCurrency: "USD",
        },
        inLanguage: "en",
      }}
    />
  );
}
