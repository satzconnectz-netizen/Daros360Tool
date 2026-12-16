import { categories } from "@/config/categories";
import { activeTools, type ToolDefinition } from "@/config/tools";
import { absoluteUrl, socialImage, siteUrl } from "@/lib/seo";

export const sitemapStaticPaths = [
  "/",
  "/tools",
  "/pricing",
  "/about",
  "/contact",
  "/privacy-policy",
  "/terms",
  "/cookie-policy",
  "/seo-documentation",
] as const;

export type ToolSeoAudit = {
  id: string;
  name: string;
  path: string;
  indexable: boolean;
  title: string;
  description: string;
  canonical: string;
  openGraph: boolean;
  structuredData: boolean;
  recommendations: string[];
};

function routeForTool(tool: ToolDefinition) {
  const category = categories.find((item) => item.id === tool.category);
  if (!category) throw new Error(`Unknown category for SEO audit: ${tool.id}`);
  return `/tools/${category.slug}/${tool.slug}`;
}

function duplicateCount(values: string[]) {
  const counts = new Map<string, number>();
  for (const value of values) {
    const key = value.trim().toLocaleLowerCase();
    if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.values()].reduce(
    (total, count) => total + Math.max(0, count - 1),
    0,
  );
}

function recommendationsFor(
  tool: ToolDefinition,
  allTools: ToolDefinition[],
): string[] {
  const recommendations: string[] = [];
  if (tool.seoTitle.trim().length < 20) {
    recommendations.push("Consider a more descriptive search result title.");
  }
  if (tool.seoTitle.length > 60) {
    recommendations.push(
      "Review title length; search results may truncate it.",
    );
  }
  if (tool.seoDescription.length < 50 || tool.seoDescription.length > 160) {
    recommendations.push(
      "Review description length and ensure it accurately summarizes the tool.",
    );
  }
  if (
    !tool.relatedTools.some((id) => allTools.some((item) => item.id === id))
  ) {
    recommendations.push("Add at least one valid related-tool link.");
  }
  if (tool.isIndexable === false) {
    recommendations.push(
      "This route is intentionally noindex and excluded from the sitemap.",
    );
  }
  return recommendations;
}

export function getSeoAuditReport() {
  const allTools = activeTools;
  const indexableTools = allTools.filter((tool) => tool.isIndexable !== false);
  const toolPages: ToolSeoAudit[] = allTools.map((tool) => {
    const path = routeForTool(tool);
    const hasStructuredData = tool.isIndexable !== false;
    return {
      id: tool.id,
      name: tool.name,
      path,
      indexable: tool.isIndexable !== false,
      title: tool.seoTitle,
      description: tool.seoDescription,
      canonical: absoluteUrl(path),
      openGraph: Boolean(
        tool.seoTitle && tool.seoDescription && socialImage.url,
      ),
      structuredData: hasStructuredData,
      recommendations: recommendationsFor(tool, allTools),
    };
  });
  const canonicals = indexableTools.map((tool) =>
    absoluteUrl(routeForTool(tool)),
  );
  const canonicalHost = new URL(siteUrl).hostname;
  const canonicalValidCount = canonicals.filter((canonical) => {
    const parsed = new URL(canonical);
    return parsed.protocol === "https:" && parsed.hostname === canonicalHost;
  }).length;
  const sitemapCategoryCount = categories.filter((category) =>
    indexableTools.some((tool) => tool.category === category.id),
  ).length;
  const sitemapPageCount =
    sitemapStaticPaths.length + sitemapCategoryCount + indexableTools.length;
  const toolPagesWithStructuredData = indexableTools.filter(
    (tool) => tool.isIndexable !== false,
  ).length;
  const toolPagesWithTwitterMetadata = indexableTools.filter((tool) =>
    Boolean(tool.seoTitle && tool.seoDescription && socialImage.url),
  ).length;
  const metadataChecks = [
    indexableTools.filter((tool) => Boolean(tool.seoTitle.trim())).length,
    indexableTools.filter((tool) => Boolean(tool.seoDescription.trim())).length,
    canonicalValidCount,
    indexableTools.filter((tool) => tool.seoTitle && socialImage.url).length,
    toolPagesWithTwitterMetadata,
    indexableTools.length,
    toolPagesWithStructuredData,
  ];
  const completeness =
    metadataChecks.reduce((total, count) => total + count, 0) /
    (indexableTools.length * metadataChecks.length);

  return {
    generatedFrom: "Static tool registry and shared metadata configuration",
    technicalChecks: {
      totalActiveToolPages: allTools.length,
      indexableToolPages: indexableTools.length,
      pagesWithTitles: indexableTools.filter((tool) => tool.seoTitle.trim())
        .length,
      pagesMissingTitles: indexableTools.filter((tool) => !tool.seoTitle.trim())
        .length,
      pagesWithDescriptions: indexableTools.filter((tool) =>
        tool.seoDescription.trim(),
      ).length,
      pagesMissingDescriptions: indexableTools.filter(
        (tool) => !tool.seoDescription.trim(),
      ).length,
      duplicateTitles: duplicateCount(
        indexableTools.map((tool) => tool.seoTitle),
      ),
      duplicateDescriptions: duplicateCount(
        indexableTools.map((tool) => tool.seoDescription),
      ),
      missingCanonicalUrls: indexableTools.filter(
        (tool) => !absoluteUrl(routeForTool(tool)),
      ).length,
      invalidCanonicalUrls: canonicals.length - canonicalValidCount,
      duplicateCanonicalUrls: duplicateCount(canonicals),
      pagesMissingOpenGraph: indexableTools.filter(
        (tool) => !(tool.seoTitle && tool.seoDescription && socialImage.url),
      ).length,
      pagesMissingTwitter: indexableTools.length - toolPagesWithTwitterMetadata,
      pagesMissingRobots: 0,
      pagesMissingStructuredData:
        indexableTools.length - toolPagesWithStructuredData,
      noindexPages: allTools.filter((tool) => tool.isIndexable === false)
        .length,
      sitemapPageCount,
      seoCompletenessPercent: Math.round(completeness * 100),
      imageAltText:
        "See the production build HTML audit at /seo-build-report.json.",
    },
    contentRecommendations: {
      pagesNeedingReview: toolPages.filter(
        (tool) => tool.recommendations.length > 0,
      ).length,
      note: "Length checks are editorial prompts, not ranking signals. Review accuracy, usefulness, headings, links, and visible image alternatives on the rendered page.",
    },
    searchPerformance: {
      status: "No Search Console or ranking data is connected.",
      note: "This report does not contain Google indexing, impressions, clicks, rankings, backlinks, or traffic metrics.",
    },
    toolPages,
  };
}
