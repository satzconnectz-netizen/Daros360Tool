import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCategoryBySlug, categories } from "@/config/categories";
import { getToolBySlug, getToolPath, tools } from "@/config/tools";
import { ToolLayout } from "@/components/tool-layout";
import { ToolWorkspace } from "@/components/tool-workspace";
import { TrackToolUsage } from "@/components/track-tool-usage";
import { createPageMetadata } from "@/lib/seo";

export function generateStaticParams() {
  return tools.flatMap((tool) => {
    const category = categories.find((item) => item.id === tool.category);
    return tool.isActive && category && !tool.routePath
      ? [{ category: category.slug, slug: tool.slug }]
      : [];
  });
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string; slug: string }>;
}): Promise<Metadata> {
  const { category, slug } = await params;
  const categoryDefinition = getCategoryBySlug(category);
  const tool = categoryDefinition
    ? getToolBySlug(slug, categoryDefinition.id)
    : undefined;
  if (
    !categoryDefinition ||
    !tool ||
    !tool.isActive ||
    getToolPath(tool) !== `/tools/${categoryDefinition.slug}/${tool.slug}`
  ) {
    notFound();
  }
  return createPageMetadata({
    title: tool.seoTitle,
    description: tool.seoDescription,
    path: getToolPath(tool),
    keywords: tool.keywords,
    ...(tool.isIndexable === false
      ? { robots: { index: false, follow: true } }
      : {}),
  });
}
export default async function ToolPage({
  params,
}: {
  params: Promise<{ category: string; slug: string }>;
}) {
  const { category, slug } = await params;
  const categoryDefinition = categories.find((item) => item.slug === category);
  const tool = categoryDefinition
    ? getToolBySlug(slug, categoryDefinition.id)
    : undefined;
  if (
    !categoryDefinition ||
    !tool ||
    !tool.isActive ||
    getToolPath(tool) !== `/tools/${categoryDefinition.slug}/${tool.slug}`
  ) {
    notFound();
  }
  return (
    <ToolLayout tool={tool}>
      <TrackToolUsage toolId={tool.id} />
      <ToolWorkspace tool={tool} />
    </ToolLayout>
  );
}
