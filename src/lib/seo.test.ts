import { describe, expect, it } from "vitest";
import { generateMetadata as generateCategoryMetadata } from "@/app/tools/[category]/page";
import { generateMetadata as generateToolMetadata } from "@/app/tools/[category]/[slug]/page";
import sitemap from "@/app/sitemap";
import robots from "@/app/robots";
import { categories } from "@/config/categories";
import { tools } from "@/config/tools";
import { absoluteUrl, createPageMetadata } from "./seo";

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
      card: "summary",
      title: "Image tools",
      images: ["/branding/daros-360-logo.png"],
    });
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
      const metadata = await generateToolMetadata({
        params: Promise.resolve({ category: category.slug, slug: tool.slug }),
      });
      expect(metadata.title).toBe(tool.seoTitle);
      expect(metadata.description).toBe(tool.seoDescription);
      expect(metadata.alternates?.canonical).toBe(
        absoluteUrl(`/tools/${category.slug}/${tool.slug}`),
      );
      expect(metadata.openGraph?.url).toBe(
        absoluteUrl(`/tools/${category.slug}/${tool.slug}`),
      );
      expect(metadata.openGraph?.images).toEqual([
        {
          url: "/branding/daros-360-logo.png",
          width: 1045,
          height: 426,
          alt: "Daros 360 Tools — Every Tool. One Destination.",
        },
      ]);
    }
  });

  it("lists unique canonical pages in the sitemap and publishes it in robots", () => {
    const entries = sitemap();
    const urls = entries.map((entry) => entry.url);
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls).toContain(absoluteUrl("/"));
    expect(urls).toContain(absoluteUrl("/tools"));
    for (const tool of tools.filter((item) => item.isActive)) {
      const category = categories.find((item) => item.id === tool.category);
      if (!category) throw new Error(`Missing category for ${tool.slug}`);
      expect(urls).toContain(
        absoluteUrl(`/tools/${category.slug}/${tool.slug}`),
      );
    }
    expect(robots().sitemap).toBe(absoluteUrl("/sitemap.xml"));
  });
});
