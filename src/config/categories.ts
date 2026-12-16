export type ToolCategoryId =
  | "image"
  | "pdf"
  | "text"
  | "developer"
  | "calculators"
  | "productivity"
  | "designer"
  | "ai";

export type ToolCategory = {
  id: ToolCategoryId;
  name: string;
  slug: string;
  description: string;
  accent: string;
  includesCategories?: readonly ToolCategoryId[];
  searchTerms?: readonly string[];
};

export const categories: ToolCategory[] = [
  {
    id: "image",
    name: "Image & PDF",
    slug: "image",
    description:
      "Edit images and organize PDF documents directly in your browser.",
    accent: "from-blue-600 to-violet-600",
    includesCategories: ["pdf"],
    searchTerms: ["Image Tools", "PDF Tools"],
  },
  {
    id: "pdf",
    name: "PDF Tools",
    slug: "pdf",
    description: "Merge and organize PDF documents securely in your browser.",
    accent: "from-violet-600 to-blue-600",
  },
  {
    id: "text",
    name: "Text Tools",
    slug: "text",
    description: "Clean, count, format and transform text instantly.",
    accent: "from-blue-600 to-violet-600",
  },
  {
    id: "developer",
    name: "Developer Tools",
    slug: "developer",
    description:
      "Format data and encode, decode and generate developer values.",
    accent: "from-violet-600 to-blue-600",
  },
  {
    id: "calculators",
    name: "Calculators",
    slug: "calculators",
    description:
      "Calculate percentages, dates, unit conversions, health and finance values.",
    accent: "from-blue-600 to-violet-600",
  },
  {
    id: "productivity",
    name: "Productivity Tools",
    slug: "productivity",
    description: "Generate codes and useful values for everyday work.",
    accent: "from-violet-600 to-blue-600",
  },
  {
    id: "designer",
    name: "Designer Tools",
    slug: "designer",
    description:
      "Create color palettes, CSS effects, icons, and image assets in your browser.",
    accent: "from-fuchsia-600 to-violet-600",
  },
  {
    id: "ai",
    name: "AI Tools",
    slug: "ai",
    description:
      "Explore local AI writing, coding, translation, and image utilities with clear model and device requirements.",
    accent: "from-cyan-600 to-blue-600",
  },
];

export const categoryRegistry: ReadonlyMap<string, ToolCategory> = new Map(
  categories.map((category) => [category.id, category]),
);

export function getCategoryById(id: string) {
  return categoryRegistry.get(id);
}

export function getCategoryBySlug(slug: string) {
  return categories.find((category) => category.slug === slug);
}

export function getPrimaryCategories() {
  const includedCategories = new Set(
    categories.flatMap((category) => category.includesCategories ?? []),
  );
  return categories.filter((category) => !includedCategories.has(category.id));
}

export function getToolCategoryIds(id: ToolCategoryId) {
  const category = getCategoryById(id);
  return category
    ? [category.id, ...(category.includesCategories ?? [])]
    : [id];
}
