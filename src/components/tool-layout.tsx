import Link from "next/link";
import type { ToolDefinition } from "@/config/tools";
import { getToolById } from "@/config/tools";
import { categories } from "@/config/categories";
import {
  StructuredBreadcrumbs,
  ToolStructuredData,
} from "@/components/seo-structured-data";
import { ShareToolButton } from "@/components/share-tool-button";
import type { ToolCategoryId } from "@/config/categories";

const toolGuides: Record<
  ToolCategoryId,
  { steps: string[]; faqQuestion: string; faqAnswer: string }
> = {
  image: {
    steps: [
      "Choose an image using the upload control; accepted file types and limits are shown there.",
      "Adjust the available size, format, crop, or quality settings for this operation.",
      "Review the preview, then download the result if it meets your needs.",
    ],
    faqQuestion: "How do I choose output quality?",
    faqAnswer:
      "Use the quality or dimension controls shown by this tool and compare the preview with the source before downloading. Not every image format exposes the same settings.",
  },
  pdf: {
    steps: [
      "Select the PDF files requested by the tool and check the listed file limits.",
      "Set page selection, order, rotation, or numbering options when they are available.",
      "Run the operation, review the result, and download the finished document.",
    ],
    faqQuestion: "Can I use a password-protected PDF?",
    faqAnswer:
      "Encrypted PDFs are not supported by these browser tools. Use an unencrypted file that you are authorized to process.",
  },
  text: {
    steps: [
      "Paste or type text into the input field.",
      "Choose any available formatting, case, or line-processing options.",
      "Review the updated result and copy it for use in your document or editor.",
    ],
    faqQuestion: "Does the tool change my original text elsewhere?",
    faqAnswer:
      "No. The operation works on the text entered in this page and does not modify files or documents on your device.",
  },
  developer: {
    steps: [
      "Paste or type the value you want to inspect or transform.",
      "Select any available format or conversion options, then run the tool.",
      "Review validation messages and copy or download the output when available.",
    ],
    faqQuestion: "What if the input is invalid?",
    faqAnswer:
      "Check the tool's validation message and correct the indicated input before using the result. Invalid input should not be treated as successfully processed.",
  },
  calculators: {
    steps: [
      "Enter the values requested by the calculator.",
      "Choose the relevant units, dates, rate, or other options shown.",
      "Review the result and confirm your inputs before relying on the calculation.",
    ],
    faqQuestion: "Should I treat calculator results as professional advice?",
    faqAnswer:
      "No. Results are estimates based on the values entered and are for general information; confirm important financial, health, or legal decisions with a qualified professional.",
  },
  productivity: {
    steps: [
      "Enter the text or values requested by the tool.",
      "Set any available generation or display options.",
      "Generate and review the result, then copy or download it if the tool offers that action.",
    ],
    faqQuestion: "Can I use the generated result outside this page?",
    faqAnswer:
      "Yes. Use the copy or download control when available. Check the result in its destination app before publishing or printing.",
  },
};

export function ToolLayout({
  tool,
  children,
}: {
  tool: ToolDefinition;
  children: React.ReactNode;
}) {
  const category = categories.find((item) => item.id === tool.category);
  const relatedTools = tool.relatedTools
    .map((id) => getToolById(id))
    .filter((related): related is ToolDefinition => related?.isActive === true);
  const guide = toolGuides[tool.category];
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <StructuredBreadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "All Tools", href: "/tools" },
          {
            label: category?.name ?? "Tools",
            href: `/tools/${category?.slug ?? tool.category}`,
          },
          {
            label: tool.name,
            href: `/tools/${category?.slug ?? tool.category}/${tool.slug}`,
          },
        ]}
      />
      <ToolStructuredData tool={tool} />
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
            {tool.name}
          </h1>
          <p className="mt-3 max-w-3xl text-lg text-slate-600 dark:text-slate-300">
            {tool.description} Files and text are processed locally in your
            browser.
          </p>
        </div>
        <ShareToolButton toolName={tool.name} description={tool.description} />
      </div>
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        {children}
      </div>
      {relatedTools.length > 0 && (
        <section className="mt-10" aria-labelledby="related-tools-heading">
          <h2
            id="related-tools-heading"
            className="text-xl font-bold text-slate-950 dark:text-white"
          >
            Related tools
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {relatedTools.map((related) => {
              const relatedCategory = categories.find(
                (item) => item.id === related.category,
              );
              return (
                <li key={related.id}>
                  <Link
                    href={`/tools/${relatedCategory?.slug ?? related.category}/${related.slug}`}
                    className="block rounded-xl border border-slate-200 p-4 transition hover:border-violet-300 hover:bg-violet-50/50 dark:border-slate-700 dark:hover:border-violet-800 dark:hover:bg-violet-950/30"
                  >
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {related.name}
                    </span>
                    <span className="mt-1 block text-sm text-slate-500 dark:text-slate-400">
                      {related.description}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <section className="mt-10 grid gap-8 md:grid-cols-[2fr_1fr]">
        <article>
          <h2 className="text-xl font-bold">How to use {tool.name}</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 leading-7 text-slate-600 dark:text-slate-300">
            {guide.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </article>
        <aside>
          <h2 className="text-xl font-bold">Frequently asked questions</h2>
          <details className="mt-3 rounded-xl border border-slate-200 px-4 py-3 dark:border-slate-700">
            <summary className="cursor-pointer font-medium">
              What does {tool.name} do?
            </summary>
            <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
              {tool.description}
            </p>
          </details>
          <details className="mt-3 rounded-xl border border-slate-200 px-4 py-3 dark:border-slate-700">
            <summary className="cursor-pointer font-medium">
              {guide.faqQuestion}
            </summary>
            <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
              {guide.faqAnswer}
            </p>
          </details>
        </aside>
      </section>
    </main>
  );
}
