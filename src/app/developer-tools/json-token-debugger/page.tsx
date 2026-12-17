import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ToolLayout } from "@/components/tool-layout";
import { ToolWorkspace } from "@/components/tool-workspace";
import { TrackToolUsage } from "@/components/track-tool-usage";
import { getToolBySlug } from "@/config/tools";
import { createPageMetadata } from "@/lib/seo";

const tool = getToolBySlug("json-token-debugger", "developer");
const title =
  "JSON Token Debugger – Base64 Encoder & Decoder | Daros 360 Tools";
const description =
  "Validate, pretty-print, minify, and encode JSON to Base64 or decode Base64 to JSON. Unicode and emoji supported; processing stays in your browser.";
const keywords = [
  "json token debugger",
  "json base64 encoder",
  "json base64 decoder",
  "base64 to json",
  "json validator",
  "json formatter",
  "json minifier",
];

export const metadata: Metadata = {
  ...createPageMetadata({
    title,
    description,
    path: "/developer-tools/json-token-debugger",
    keywords,
  }),
  title: { absolute: title },
};

export default function JsonTokenDebuggerPage() {
  if (!tool) notFound();
  return (
    <ToolLayout tool={tool}>
      <TrackToolUsage toolId={tool.id} />
      <ToolWorkspace tool={tool} />
    </ToolLayout>
  );
}
