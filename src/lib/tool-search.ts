import { getCategoryById } from "@/config/categories";
import { activeTools, type ToolDefinition } from "@/config/tools";

export function searchTools(
  query: string,
  source: readonly ToolDefinition[] = activeTools,
) {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  if (!normalizedQuery) return [...source];

  return source.filter((tool) => {
    const category = getCategoryById(tool.category);
    const searchableText = [
      tool.name,
      tool.description,
      tool.category,
      category?.name,
      ...(category?.searchTerms ?? []),
      ...tool.keywords,
    ]
      .filter(Boolean)
      .join(" ")
      .toLocaleLowerCase();
    return searchableText.includes(normalizedQuery);
  });
}
