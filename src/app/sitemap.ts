import type { MetadataRoute } from "next";
import { categories } from "@/config/categories";
import { tools } from "@/config/tools";
import { absoluteUrl } from "@/lib/seo";
import { sitemapStaticPaths } from "@/lib/seo-audit";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...sitemapStaticPaths.map((path) => ({
      url: absoluteUrl(path),
      changeFrequency: "weekly" as const,
      priority: path === "/" ? 1 : 0.7,
    })),
    ...categories
      .filter((category) =>
        tools.some((tool) => tool.isActive && tool.category === category.id),
      )
      .map((category) => ({
        url: absoluteUrl(`/tools/${category.slug}`),
        changeFrequency: "weekly" as const,
        priority: 0.8,
      })),
    ...tools.flatMap((tool) => {
      const category = categories.find((item) => item.id === tool.category);
      return tool.isActive && category && tool.isIndexable !== false
        ? [
            {
              url: absoluteUrl(`/tools/${category.slug}/${tool.slug}`),
              changeFrequency: "weekly" as const,
              priority: 0.8,
            },
          ]
        : [];
    }),
  ];
}
