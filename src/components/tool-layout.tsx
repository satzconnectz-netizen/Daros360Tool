import Link from "next/link";
import type { ToolDefinition } from "@/config/tools";
import { getToolById, getToolPath } from "@/config/tools";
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
  designer: {
    steps: [
      "Choose the visual input or design settings requested by this tool.",
      "Adjust the controls and inspect the on-page preview as you work.",
      "Copy the generated code or download the finished local asset.",
    ],
    faqQuestion: "Are generated designs uploaded?",
    faqAnswer:
      "No. Design controls and supported image operations run in your browser. The background remover downloads its disclosed open model only after you choose to run it; your image stays on your device.",
  },
  ai: {
    steps: [
      "Review the model, license, download size, and browser requirements shown in the tool.",
      "Choose the explicit load or run action to download a model if needed; model downloads do not send your prompt.",
      "Review the locally generated result and verify it before using it elsewhere.",
    ],
    faqQuestion: "Does this AI tool send my content to a server?",
    faqAnswer:
      "No. Supported models run in a browser worker on your device. Model files are downloaded from the listed public model repository only when you choose to load them; prompts and files are not uploaded.",
  },
};

const toolSpecificGuides: Partial<
  Record<string, { steps: string[]; faqQuestion: string; faqAnswer: string }>
> = {
  "json-token-debugger": {
    steps: [
      "Choose Auto-detect, JSON, or Base64 and paste your input into the editor.",
      "Encode or decode JSON/Base64, or validate, pretty-print, or minify JSON.",
      "Copy the result, swap the input and output, or clear both panels.",
    ],
    faqQuestion: "Is my JSON or token sent to a server?",
    faqAnswer:
      "No. Encoding, decoding, and JSON validation use browser-native APIs and run locally on your device.",
  },
  "designer-color-picker": {
    steps: [
      "Choose a color with the picker or enter a 3- or 6-digit HEX value.",
      "Review the converted RGB and HSL values beside the color preview.",
      "Copy the format you need; invalid HEX input is reported rather than converted.",
    ],
    faqQuestion: "Which color formats can I copy?",
    faqAnswer:
      "The picker converts between HEX, RGB, and HSL. It does not create print color profiles or guarantee contrast accessibility.",
  },
  "color-palette-generator": {
    steps: [
      "Choose a base HEX color and select a color-theory relationship.",
      "Generate the complementary, analogous, triadic, monochromatic, or random palette.",
      "Copy individual HEX colors or download the palette as a text file.",
    ],
    faqQuestion: "Are generated palettes accessibility tested?",
    faqAnswer:
      "No. The palette generator creates color relationships, not contrast certification. Check foreground and background pairs with an accessibility contrast checker.",
  },
  "css-gradient-generator": {
    steps: [
      "Select a linear, radial, or conic gradient.",
      "Choose the two color stops and, where applicable, set the angle.",
      "Inspect the preview and copy the CSS background declaration.",
    ],
    faqQuestion: "Can I use the CSS in any browser?",
    faqAnswer:
      "These are standard CSS gradient functions supported by current browsers. Check your project’s browser support targets before shipping.",
  },
  "font-pairing-tool": {
    steps: [
      "Choose system font stacks for the heading and body.",
      "Adjust the sample text, font sizes, and weights to compare the pairing.",
      "Copy the generated CSS declarations into your stylesheet.",
    ],
    faqQuestion: "Does this tool download fonts?",
    faqAnswer:
      "No. The preview uses system font stacks and does not request remote font files.",
  },
  "css-box-shadow-generator": {
    steps: [
      "Adjust horizontal and vertical offsets, blur, and spread.",
      "Set the shadow color and opacity while viewing the live sample.",
      "Copy the box-shadow declaration for your stylesheet.",
    ],
    faqQuestion: "What do negative offsets do?",
    faqAnswer:
      "Negative horizontal or vertical offsets place the shadow to the left or above the preview element.",
  },
  "css-border-radius-generator": {
    steps: [
      "Keep corners linked for a uniform radius, or unlink them for separate values.",
      "Set each corner radius using its slider.",
      "Copy the four-value border-radius declaration.",
    ],
    faqQuestion: "Can a corner radius use a percentage?",
    faqAnswer:
      "This generator outputs pixel values. Edit the resulting CSS if your design requires percentage or elliptical radii.",
  },
  "css-button-generator": {
    steps: [
      "Choose button background, text, and border colors.",
      "Set the radius and optional shadow, then hover or focus the preview.",
      "Copy the HTML button and CSS rules into your project.",
    ],
    faqQuestion: "Is the generated button a complete component?",
    faqAnswer:
      "It provides basic markup and visual styles only. Add application behavior, focus handling, and project-specific accessibility checks as needed.",
  },
  "svg-viewer": {
    steps: [
      "Select an SVG file no larger than 5 MB.",
      "Inspect the sanitized preview, zoom, and background options.",
      "Copy or download the sanitized SVG; active and external content is stripped.",
    ],
    faqQuestion: "Why does my SVG look different after sanitizing?",
    faqAnswer:
      "Elements or attributes outside the viewer’s allowlist are removed to prevent active content and external resource loading.",
  },
  "image-color-extractor": {
    steps: [
      "Choose a JPEG, PNG, or WebP image within the displayed size limits.",
      "Extract a palette from a small downsampled image sample.",
      "Copy individual HEX colors or download the resulting text palette.",
    ],
    faqQuestion: "Are the extracted colors exact pixel samples?",
    faqAnswer:
      "The tool groups nearby colors from a downsampled sample and averages each group. Results are representative, not a full-resolution color census.",
  },
  "favicon-generator": {
    steps: [
      "Choose a JPEG, PNG, or WebP source image.",
      "Review the icon previews and create the common square PNG sizes.",
      "Download the ZIP containing icons and HTML link markup.",
    ],
    faqQuestion: "What files are included in the download?",
    faqAnswer:
      "The ZIP contains 16, 32, 48, 180, 192, and 512 pixel PNGs plus a small HTML file with corresponding link tags.",
  },
  "qr-design-generator": {
    steps: [
      "Choose text, URL, email, or contact-card data and enter the requested values.",
      "Set foreground and background colors, then choose an output size.",
      "Generate and scan the code with another device before publishing or printing it.",
    ],
    faqQuestion: "Can I verify that a QR code scans?",
    faqAnswer:
      "The page generates PNG and SVG files but cannot test every camera or print condition. Scan the exported code on a second device and confirm the decoded content.",
  },
  "css-glassmorphism-generator": {
    steps: [
      "Tune background transparency and backdrop blur.",
      "Adjust border opacity and shadow against the patterned preview.",
      "Copy the CSS and check readability over the backgrounds used in your design.",
    ],
    faqQuestion: "Will backdrop blur always be visible?",
    faqAnswer:
      "Blur depends on content behind the element and browser support for backdrop-filter. The preview uses a patterned background to demonstrate the effect.",
  },
  "css-neumorphism-generator": {
    steps: [
      "Choose a surface color and rounded or circular shape.",
      "Set shadow distance and blur, then toggle the inset treatment.",
      "Copy the paired-shadow CSS and test its contrast in your interface.",
    ],
    faqQuestion: "Is neumorphic styling accessible by default?",
    faqAnswer:
      "No. Soft shadows can make controls hard to distinguish. Check contrast, focus indicators, and control boundaries in the finished interface.",
  },
  "designer-image-cropper": {
    steps: [
      "Choose a JPEG, PNG, or WebP file below the local processing limits.",
      "Set an aspect ratio, center zoom, and rotation in 90-degree increments.",
      "Crop and download the centered result as a PNG.",
    ],
    faqQuestion: "Can I reposition the crop area?",
    faqAnswer:
      "This lightweight cropper centers the crop and lets you adjust its zoom, ratio, and rotation. It does not provide freehand drag positioning.",
  },
  "image-background-remover": {
    steps: [
      "Review MODNet’s portrait-only scope, model license, size, and device compatibility.",
      "Load the model explicitly, then select a portrait and run local matting.",
      "Inspect the transparent preview and download the PNG if the edges are acceptable.",
    ],
    faqQuestion: "Does background removal work on products or animals?",
    faqAnswer:
      "The configured MODNet model is intended for portrait matting. It is not a general object-selection model and may produce poor results for products, animals, or complex scenes.",
  },
  "ai-chat-assistant": {
    steps: [
      "Review the compact model’s license, approximate download, and device requirements.",
      "Load the model, then send a prompt when it is ready.",
      "Copy or clear the conversation; chat history is stored locally in IndexedDB.",
    ],
    faqQuestion: "Where is conversation history stored?",
    faqAnswer:
      "The chat history is stored in this browser’s IndexedDB and can be cleared with the conversation control. Prompts are not sent to an AI service.",
  },
  "ai-text-generator": {
    steps: [
      "Load the disclosed English language model on your device.",
      "Enter a topic and optional writing style, then request a draft.",
      "Review factual details and edit the output before using it.",
    ],
    faqQuestion: "Does the generator verify facts?",
    faqAnswer:
      "No. The compact model generates text locally but does not browse sources or verify its claims.",
  },
  "ai-email-writer": {
    steps: [
      "Load the local writing model and choose a tone.",
      "Enter notes without adding information that should not appear in the draft.",
      "Generate an email draft and verify recipients, dates, and commitments.",
    ],
    faqQuestion: "Will it send the email?",
    faqAnswer:
      "No. It generates text only. Review and send any message yourself using your email application.",
  },
  "ai-paragraph-rewriter": {
    steps: [
      "Load the local language model.",
      "Paste a short English paragraph and choose a rewriting style.",
      "Compare the draft with your original to confirm that its meaning is preserved.",
    ],
    faqQuestion: "Can rewriting change the meaning?",
    faqAnswer:
      "Yes. Language models can omit or alter details. Check names, numbers, and qualifications against the original.",
  },
  "ai-grammar-checker": {
    steps: [
      "Load the local language model and enter a short English passage.",
      "Request a correction and review the suggested changes.",
      "Keep or edit each change according to your intended meaning.",
    ],
    faqQuestion: "Is this a deterministic grammar checker?",
    faqAnswer:
      "No. It asks a generative language model for suggestions, so it may miss errors or suggest incorrect edits.",
  },
  "ai-text-summarizer": {
    steps: [
      "Load the local English writing model.",
      "Paste a passage within the displayed text limit and choose a summary format.",
      "Compare key points with the source to check that important context remains.",
    ],
    faqQuestion: "Can a summary include errors?",
    faqAnswer:
      "Yes. The model may omit context or introduce inaccuracies. Confirm the summary against the source before relying on it.",
  },
  "ai-blog-generator": {
    steps: [
      "Load the local language model and enter an article topic.",
      "Optionally provide keywords as context, not as instructions to repeat them unnaturally.",
      "Review the outline and introduction, then research and edit before publishing.",
    ],
    faqQuestion: "Does the draft include verified sources?",
    faqAnswer:
      "No. The tool does not browse or cite sources. Verify claims independently and add reliable references where appropriate.",
  },
  "ai-social-caption-generator": {
    steps: [
      "Load the local writing model and describe the post.",
      "Optionally name the intended social platform.",
      "Review the short caption drafts for accuracy and platform rules.",
    ],
    faqQuestion: "Are these captions based on current trends?",
    faqAnswer:
      "No. The model runs offline after download and does not read platform feeds or live trend data.",
  },
  "ai-hashtag-generator": {
    steps: [
      "Load the local writing model and enter a topic.",
      "Ask for broad and specific hashtag suggestions.",
      "Check relevance and platform limits before using any suggestion.",
    ],
    faqQuestion: "Does it show live hashtag popularity?",
    faqAnswer:
      "No. Suggestions are generated from the prompt only and are not popularity, reach, or trend measurements.",
  },
  "ai-code-assistant": {
    steps: [
      "Review the larger code-model download and memory requirements.",
      "Load the model and ask for an explanation or short code example.",
      "Inspect and test the result in a safe environment before use.",
    ],
    faqQuestion: "Is generated code guaranteed to work safely?",
    faqAnswer:
      "No. The model does not execute or verify code. Review it for correctness, security, and side effects before running it.",
  },
  "ai-sql-generator": {
    steps: [
      "Load the code model and select the target SQL dialect.",
      "Describe the query and relevant table or column names without including sensitive records.",
      "Review the draft and test it read-only against an authorized test database.",
    ],
    faqQuestion: "Does the SQL generator connect to a database?",
    faqAnswer:
      "No. It generates a text draft locally and neither connects to nor executes database queries.",
  },
  "ai-regex-generator": {
    steps: [
      "Load the code model and describe the pattern you need.",
      "Provide representative sample text for the browser’s local JavaScript test.",
      "Inspect the pattern and matches, then test edge cases in your target application.",
    ],
    faqQuestion:
      "Does the pattern tester use the same regex engine everywhere?",
    faqAnswer:
      "The page tests with the browser’s JavaScript RegExp implementation. Other programming languages may use different regex syntax or behavior.",
  },
  "ai-image-generator": {
    steps: [
      "Enter a short prompt or headline, then choose a graphic category, visual style, and aspect ratio.",
      "For financial samples, add fictional details and generate; a permanent SAMPLE / DEMO watermark is baked into the PNG.",
      "Preview and download the locally rendered PNG. This is a template renderer, not an AI model.",
    ],
    faqQuestion: "Does this tool use an AI image model?",
    faqAnswer:
      "No. It renders text and geometric template graphics locally in your browser. It does not interpret prompts as AI image content or send them to a service. Financial mockups are fictional and permanently watermarked.",
  },
  "ai-translation-tool": {
    steps: [
      "Choose English-to-French or French-to-English.",
      "Load the model for that direction and enter text in the matching source language.",
      "Review the translation for names, context, and technical terminology.",
    ],
    faqQuestion: "Which language pairs are supported?",
    faqAnswer:
      "The current on-device models support English-to-French and French-to-English only.",
  },
  "ai-resume-builder": {
    steps: [
      "Fill the structured fields with accurate contact, experience, education, and skills information.",
      "Review the resume preview for omissions and formatting.",
      "Use the browser print dialog and choose Save as PDF when ready.",
    ],
    faqQuestion: "Does this builder invent resume experience?",
    faqAnswer:
      "No. It formats only the information you enter and does not claim to generate or verify AI content.",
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
  const guide = toolSpecificGuides[tool.id] ?? toolGuides[tool.category];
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
            href: getToolPath(tool),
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
              return (
                <li key={related.id}>
                  <Link
                    href={getToolPath(related)}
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
