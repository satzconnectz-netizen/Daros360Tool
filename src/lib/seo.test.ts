import { describe, expect, it } from "vitest";
import { generateMetadata as generateCategoryMetadata } from "@/app/tools/[category]/page";
import { metadata as jsonTokenDebuggerMetadata } from "@/app/developer-tools/json-token-debugger/page";
import {
  generateMetadata as generateToolMetadata,
  generateStaticParams as generateToolStaticParams,
} from "@/app/tools/[category]/[slug]/page";
import sitemap from "@/app/sitemap";
import robots from "@/app/robots";
import { categories } from "@/config/categories";
import { getToolPath, tools } from "@/config/tools";
import { absoluteUrl, createPageMetadata } from "./seo";
import { getSeoAuditReport } from "./seo-audit";

describe("SEO metadata and crawl configuration", () => {
  it("creates page-specific canonical, Open Graph, and Twitter metadata", () => {
    const metadata = createPageMetadata({
      title: "Image tools",
      description: "Compress and convert images in your browser.",
      path: "/tools/image",
    });

    expect(metadata.alternates?.canonical).toBe(absoluteUrl("/tools/image"));
    expect(metadata.openGraph).toMatchObject({
      title: "Image tools",
      description: "Compress and convert images in your browser.",
      url: absoluteUrl("/tools/image"),
      images: [
        {
          url: "/branding/daros-360-logo.png",
          width: 1045,
          height: 426,
          alt: "Daros 360 Tools — Every Tool. One Destination.",
        },
      ],
    });
    expect(metadata.twitter).toMatchObject({
      card: "summary_large_image",
      title: "Image tools",
      images: ["/branding/daros-360-logo.png"],
    });
    expect(metadata.robots).toMatchObject({ index: true, follow: true });
  });

  it("generates canonical metadata for every active category and tool", async () => {
    for (const category of categories) {
      const metadata = await generateCategoryMetadata({
        params: Promise.resolve({ category: category.slug }),
      });
      expect(metadata.alternates?.canonical).toBe(
        absoluteUrl(`/tools/${category.slug}`),
      );
    }

    for (const tool of tools.filter((item) => item.isActive)) {
      const category = categories.find((item) => item.id === tool.category);
      if (!category) throw new Error(`Missing category for ${tool.slug}`);
      if (tool.routePath) continue;
      const metadata = await generateToolMetadata({
        params: Promise.resolve({ category: category.slug, slug: tool.slug }),
      });
      expect(metadata.title).toBe(tool.seoTitle);
      expect(metadata.description).toBe(tool.seoDescription);
      expect(metadata.alternates?.canonical).toBe(
        absoluteUrl(getToolPath(tool)),
      );
      expect(metadata.openGraph?.url).toBe(absoluteUrl(getToolPath(tool)));
      expect(metadata.openGraph?.images).toEqual([
        {
          url: "/branding/daros-360-logo.png",
          width: 1045,
          height: 426,
          alt: "Daros 360 Tools — Every Tool. One Destination.",
        },
      ]);
      if (tool.isIndexable === false) {
        expect(metadata.robots).toMatchObject({ index: false, follow: true });
      } else {
        expect(metadata.robots).toMatchObject({ index: true, follow: true });
      }
    }

    expect(jsonTokenDebuggerMetadata.title).toEqual({
      absolute:
        "JSON Token Debugger – Base64 Encoder & Decoder | Daros 360 Tools",
    });
    expect(jsonTokenDebuggerMetadata.alternates?.canonical).toBe(
      absoluteUrl("/developer-tools/json-token-debugger"),
    );
  });

  it("lists only indexable canonical pages and publishes sitemap in robots", () => {
    const entries = sitemap();
    const urls = entries.map((entry) => entry.url);
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls).toContain(absoluteUrl("/"));
    expect(urls).toContain(absoluteUrl("/tools"));
    for (const tool of tools.filter(
      (item) => item.isActive && item.isIndexable !== false,
    )) {
      const category = categories.find((item) => item.id === tool.category);
      if (!category) throw new Error(`Missing category for ${tool.slug}`);
      expect(urls).toContain(absoluteUrl(getToolPath(tool)));
    }
    expect(urls).not.toContain(absoluteUrl("/tools/ai/image-generator"));
    expect(urls).toContain(absoluteUrl("/seo-documentation"));
    expect(urls).not.toContain(absoluteUrl("/seo-dashboard"));
    expect(robots().sitemap).toBe(absoluteUrl("/sitemap.xml"));
  });

  it("does not prerender a duplicate category URL for tools with a custom route", () => {
    expect(generateToolStaticParams()).not.toContainEqual({
      category: "developer",
      slug: "json-token-debugger",
    });
  });

  it("reports registry checks without claiming external search performance", () => {
    const report = getSeoAuditReport();
    expect(report.technicalChecks.totalActiveToolPages).toBe(
      tools.filter((tool) => tool.isActive).length,
    );
    expect(report.technicalChecks.sitemapPageCount).toBe(sitemap().length);
    expect(report.searchPerformance.status).toContain("No Search Console");
    expect(
      report.toolPages.find((tool) => tool.id === "ai-image-generator"),
    ).toMatchObject({ indexable: false, structuredData: false });
  });
});
