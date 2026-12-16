import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  CollectionStructuredData,
  StructuredBreadcrumbs,
} from "@/components/seo-structured-data";
import { getCategoryBySlug, categories } from "@/config/categories";
import { ToolLibrary } from "@/components/tool-library";
import { createPageMetadata } from "@/lib/seo";

export function generateStaticParams() {
  return categories.map((category) => ({ category: category.slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const item = getCategoryBySlug(category);
  if (!item) notFound();
  return createPageMetadata({
    title: `${item.name} Online`,
    description: `${item.description} Explore free ${item.name.toLocaleLowerCase()} from Daros 360 Tools, processed directly in your browser.`,
    path: `/tools/${item.slug}`,
    keywords: [item.name, "free online tools", "browser-based tools"],
  });
}
export default async function CategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const item = getCategoryBySlug(category);
  if (!item) notFound();
  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <StructuredBreadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "All Tools", href: "/tools" },
          { label: item.name, href: `/tools/${item.slug}` },
        ]}
      />
      <CollectionStructuredData
        name={item.name}
        description={item.description}
        path={`/tools/${item.slug}`}
      />
      <h1 className="text-3xl font-bold">{item.name}</h1>
      <p className="mt-3 text-slate-600 dark:text-slate-300">
        {item.description}
      </p>
      <ToolLibrary key={item.id} initialCategory={item.id} />
    </main>
  );
}
