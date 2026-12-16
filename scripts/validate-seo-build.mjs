import { access, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const appDirectory = path.join(root, ".next", "server", "app");
const publicDirectory = path.join(root, "public");
const reportPath = path.join(publicDirectory, "seo-build-report.json");
const schemaContext = "https://schema.org";

async function fileExists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function findHtmlFiles(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await findHtmlFiles(fullPath)));
    } else if (entry.isFile() && entry.name.endsWith(".html")) {
      files.push(fullPath);
    }
  }
  return files;
}

function decodeHtml(value) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/gi, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function attributes(tag) {
  const source = tag.replace(/^<[^\s/>]+/, "");
  const result = {};
  const pattern = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  for (const match of source.matchAll(pattern)) {
    result[match[1].toLowerCase()] = decodeHtml(
      match[2] ?? match[3] ?? match[4] ?? "",
    );
  }
  return result;
}

function findMeta(html, key, value) {
  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attrs = attributes(match[0]);
    if (attrs[key]?.toLowerCase() === value.toLowerCase()) {
      return attrs.content ?? "";
    }
  }
  return "";
}

function findCanonical(html) {
  for (const match of html.matchAll(/<link\b[^>]*>/gi)) {
    const attrs = attributes(match[0]);
    if (attrs.rel?.toLowerCase().split(/\s+/).includes("canonical")) {
      return attrs.href ?? "";
    }
  }
  return "";
}

function findTitle(html) {
  const match = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  return match ? decodeHtml(match[1].replace(/<[^>]*>/g, "").trim()) : "";
}

function parseStructuredData(html) {
  const blocks = [
    ...html.matchAll(
      /<script\b(?=[^>]*type=["']application\/ld\+json["'])[^>]*>([\s\S]*?)<\/script>/gi,
    ),
  ];
  if (blocks.length === 0) return { count: 0, valid: false };

  const valid = blocks.every(([, contents]) => {
    try {
      const value = JSON.parse(contents);
      if (!value || value["@context"] !== schemaContext) return false;
      const nodes = value["@graph"] ?? [value];
      return (
        Array.isArray(nodes) &&
        nodes.every(
          (node) =>
            node &&
            typeof node === "object" &&
            typeof node["@type"] === "string",
        )
      );
    } catch {
      return false;
    }
  });
  return { count: blocks.length, valid };
}

function normalizePath(value) {
  let decoded;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    decoded = value;
  }
  if (decoded.length > 1) decoded = decoded.replace(/\/+$/, "");
  return decoded || "/";
}

function addCountError(errors, count, label) {
  if (count > 0) errors.push(`${count} ${label}.`);
}

if (!(await fileExists(appDirectory))) {
  throw new Error("Next.js build output was not found at .next/server/app.");
}

const htmlFiles = await findHtmlFiles(appDirectory);
const pageFiles = htmlFiles.filter((filePath) => {
  const relativePath = path.relative(appDirectory, filePath);
  return !relativePath
    .split(path.sep)
    .some((segment) => segment.startsWith("_") || segment.includes("["));
});
if (pageFiles.length === 0) {
  throw new Error("No prerendered HTML pages were found to audit.");
}

const pages = await Promise.all(
  pageFiles.map(async (filePath) => {
    const relativePath = path
      .relative(appDirectory, filePath)
      .split(path.sep)
      .join("/");
    const route =
      relativePath === "index.html"
        ? "/"
        : normalizePath(`/${relativePath.slice(0, -".html".length)}`);
    const html = await readFile(filePath, "utf8");
    const title = findTitle(html);
    const description = findMeta(html, "name", "description");
    const canonical = findCanonical(html);
    const robots = findMeta(html, "name", "robots");
    const images = [...html.matchAll(/<img\b[^>]*>/gi)];
    const imagesMissingAlt = images.filter(
      ([tag]) => !Object.hasOwn(attributes(tag), "alt"),
    ).length;
    const jsonLd = parseStructuredData(html);

    return {
      path: route,
      indexable: !robots.toLowerCase().includes("noindex"),
      title,
      description,
      canonical,
      robots,
      openGraph: {
        title: findMeta(html, "property", "og:title"),
        description: findMeta(html, "property", "og:description"),
        image: findMeta(html, "property", "og:image"),
      },
      twitter: {
        card: findMeta(html, "name", "twitter:card"),
        title: findMeta(html, "name", "twitter:title"),
        description: findMeta(html, "name", "twitter:description"),
        image: findMeta(html, "name", "twitter:image"),
      },
      h1Count: [...html.matchAll(/<h1(?:\s|>)/gi)].length,
      imageCount: images.length,
      imagesMissingAlt,
      viewport: findMeta(html, "name", "viewport"),
      structuredData: jsonLd,
      html,
    };
  }),
);

const siteOrigin = new URL(
  pages.find((page) => page.path === "/")?.canonical ??
    "https://daros360tools.com",
).origin;
const routePaths = new Set(pages.map((page) => page.path));
const routeForSitemap = new Set([
  "/robots.txt",
  "/sitemap.xml",
  "/seo-report.json",
  "/seo-build-report.json",
]);
const sitemapFile = path.join(appDirectory, "sitemap.xml.body");
const robotsFile = path.join(appDirectory, "robots.txt.body");

if (!(await fileExists(sitemapFile)) || !(await fileExists(robotsFile))) {
  throw new Error("The generated sitemap.xml or robots.txt output is missing.");
}

const sitemapText = await readFile(sitemapFile, "utf8");
const robotsText = await readFile(robotsFile, "utf8");
const sitemapUrls = [...sitemapText.matchAll(/<loc>([\s\S]*?)<\/loc>/gi)].map(
  ([, url]) => decodeHtml(url.trim()),
);
const sitemapPaths = new Set();
const invalidSitemapUrls = [];
for (const url of sitemapUrls) {
  try {
    const parsed = new URL(url);
    if (parsed.origin !== siteOrigin || parsed.protocol !== "https:") {
      invalidSitemapUrls.push(url);
    }
    sitemapPaths.add(normalizePath(parsed.pathname));
  } catch {
    invalidSitemapUrls.push(url);
  }
}
const sitemapDuplicateUrls = sitemapUrls.length - new Set(sitemapUrls).size;
const sitemapUrlsWithoutHtml = [...sitemapPaths].filter(
  (sitemapPath) => !routePaths.has(sitemapPath),
);
const noindexPagesInSitemap = pages.filter(
  (page) => !page.indexable && sitemapPaths.has(page.path),
);
const pagesMissingSitemap = pages.filter(
  (page) => page.indexable && !sitemapPaths.has(page.path),
);
const robotsValid =
  /user-agent:\s*\*/i.test(robotsText) &&
  /allow:\s*\//i.test(robotsText) &&
  !/disallow:\s*\/\s*(?:\r?\n|$)/i.test(robotsText) &&
  robotsText.includes(`${siteOrigin}/sitemap.xml`);

const internalLinks = [];
for (const page of pages) {
  for (const [tag] of page.html.matchAll(/<a\b[^>]*>/gi)) {
    const href = attributes(tag).href;
    if (!href || href.startsWith("#")) continue;
    try {
      const url = new URL(href, `${siteOrigin}${page.path}`);
      if (url.origin !== siteOrigin) continue;
      const target = normalizePath(url.pathname);
      if (routePaths.has(target) || routeForSitemap.has(target)) continue;
      const publicTarget = path.resolve(publicDirectory, `.${target}`);
      const isPublicFile =
        publicTarget.startsWith(`${publicDirectory}${path.sep}`) &&
        existsSync(publicTarget);
      if (!isPublicFile) {
        internalLinks.push({ source: page.path, target });
      }
    } catch {
      internalLinks.push({ source: page.path, target: href });
    }
  }
}

const indexablePages = pages.filter((page) => page.indexable);
const canonicalUrls = indexablePages.map((page) => page.canonical);
const canonicalCounts = new Map();
for (const canonical of canonicalUrls) {
  const normalized = canonical.toLowerCase();
  canonicalCounts.set(normalized, (canonicalCounts.get(normalized) ?? 0) + 1);
}
const duplicateCanonicals = [...canonicalCounts.values()].reduce(
  (total, count) => total + Math.max(0, count - 1),
  0,
);
const duplicateTitles = new Set(
  indexablePages
    .map((page) => page.title.toLowerCase())
    .filter((title, index, values) => title && values.indexOf(title) !== index),
).size;
const duplicateDescriptions = new Set(
  indexablePages
    .map((page) => page.description.trim().toLowerCase())
    .filter(
      (description, index, values) =>
        description && values.indexOf(description) !== index,
    ),
).size;
const pagesMissingCanonicals = pages.filter((page) => !page.canonical);
const pagesWithInvalidCanonicals = pages.filter((page) => {
  if (!page.canonical) return false;
  try {
    const url = new URL(page.canonical);
    return url.protocol !== "https:" || url.origin !== siteOrigin;
  } catch {
    return true;
  }
});
const pagesMissingOpenGraph = pages.filter(
  (page) =>
    !page.openGraph.title ||
    !page.openGraph.description ||
    !page.openGraph.image,
);
const pagesMissingTwitter = pages.filter(
  (page) =>
    !page.twitter.card ||
    !page.twitter.title ||
    !page.twitter.description ||
    !page.twitter.image,
);
const pagesMissingRobots = pages.filter((page) => {
  const value = page.robots.toLowerCase();
  return !value.includes("index") && !value.includes("noindex");
});
const pagesMissingViewport = pages.filter(
  (page) => !/width\s*=\s*device-width/i.test(page.viewport),
);
const pagesMissingStructuredData = indexablePages.filter(
  (page) => page.structuredData.count === 0,
);
const pagesWithInvalidStructuredData = pages.filter(
  (page) => page.structuredData.count > 0 && !page.structuredData.valid,
);
const pagesWithInvalidH1Count = pages.filter((page) => page.h1Count !== 1);
const pagesMissingTitle = pages.filter((page) => !page.title);
const pagesMissingDescription = pages.filter((page) => !page.description);
const imagesMissingAltText = pages.reduce(
  (total, page) => total + page.imagesMissingAlt,
  0,
);

const errors = [];
addCountError(errors, pagesMissingTitle.length, "pages missing a title");
addCountError(
  errors,
  pagesMissingDescription.length,
  "pages missing a meta description",
);
addCountError(errors, duplicateTitles, "duplicate indexable page titles");
addCountError(
  errors,
  duplicateDescriptions,
  "duplicate indexable page descriptions",
);
addCountError(
  errors,
  pagesMissingCanonicals.length,
  "pages missing a canonical",
);
addCountError(
  errors,
  pagesWithInvalidCanonicals.length,
  "pages with an invalid canonical URL",
);
addCountError(errors, duplicateCanonicals, "duplicate canonical URLs");
addCountError(
  errors,
  pagesMissingOpenGraph.length,
  "pages missing Open Graph metadata",
);
addCountError(
  errors,
  pagesMissingTwitter.length,
  "pages missing Twitter card metadata",
);
addCountError(
  errors,
  pagesMissingRobots.length,
  "pages missing robots directives",
);
addCountError(
  errors,
  pagesWithInvalidH1Count.length,
  "pages without exactly one H1",
);
addCountError(errors, imagesMissingAltText, "images missing alt attributes");
addCountError(
  errors,
  pagesMissingStructuredData.length,
  "indexable pages missing structured data",
);
addCountError(
  errors,
  pagesWithInvalidStructuredData.length,
  "pages with invalid structured-data JSON or schema context",
);
addCountError(
  errors,
  pagesMissingViewport.length,
  "pages missing a mobile viewport",
);
addCountError(errors, internalLinks.length, "broken internal links");
addCountError(errors, invalidSitemapUrls.length, "invalid sitemap URLs");
addCountError(errors, sitemapDuplicateUrls, "duplicate sitemap URLs");
addCountError(
  errors,
  sitemapUrlsWithoutHtml.length,
  "sitemap URLs without prerendered pages",
);
addCountError(
  errors,
  noindexPagesInSitemap.length,
  "noindex pages included in sitemap",
);
addCountError(
  errors,
  pagesMissingSitemap.length,
  "indexable pages missing from sitemap",
);
if (!robotsValid)
  errors.push("robots.txt is missing required crawl or sitemap directives.");

const pageAudits = pages.map((page) => ({
  path: page.path,
  indexable: page.indexable,
  title: page.title,
  description: page.description,
  canonical: page.canonical,
  robots: page.robots,
  h1Count: page.h1Count,
  imageCount: page.imageCount,
  imagesMissingAlt: page.imagesMissingAlt,
  structuredDataCount: page.structuredData.count,
  structuredDataValid: page.structuredData.valid,
  inSitemap: sitemapPaths.has(page.path),
}));
const report = {
  generatedAt: new Date().toISOString(),
  generatedFrom:
    "Prerendered Next.js production HTML, sitemap.xml, and robots.txt",
  technicalChecks: {
    htmlPagesScanned: pages.length,
    indexableHtmlPages: indexablePages.length,
    pagesMissingTitle: pagesMissingTitle.length,
    pagesMissingDescription: pagesMissingDescription.length,
    duplicateTitles,
    duplicateDescriptions,
    pagesMissingCanonicals: pagesMissingCanonicals.length,
    pagesWithInvalidCanonicals: pagesWithInvalidCanonicals.length,
    duplicateCanonicals,
    pagesMissingOpenGraph: pagesMissingOpenGraph.length,
    pagesMissingTwitter: pagesMissingTwitter.length,
    pagesMissingRobots: pagesMissingRobots.length,
    pagesWithInvalidH1Count: pagesWithInvalidH1Count.length,
    imagesMissingAltText,
    pagesMissingStructuredData: pagesMissingStructuredData.length,
    pagesWithInvalidStructuredData: pagesWithInvalidStructuredData.length,
    pagesMissingViewport: pagesMissingViewport.length,
    brokenInternalLinks: internalLinks.length,
    missingSitemapPages: pagesMissingSitemap.length,
    noindexPagesInSitemap: noindexPagesInSitemap.length,
    duplicateSitemapUrls: sitemapDuplicateUrls,
    invalidSitemapUrls: invalidSitemapUrls.length,
    sitemapUrlsWithoutHtml: sitemapUrlsWithoutHtml.length,
    sitemapUrlCount: sitemapUrls.length,
    robotsValid,
    robotsText: robotsText.trim(),
  },
  criticalErrors: errors,
  limitations: [
    "The viewport check confirms the responsive viewport declaration; it does not measure rendered layout or Core Web Vitals.",
    "Structured-data checks validate JSON syntax and Schema.org contexts/types, not Google rich-result eligibility.",
    "Google indexing, ranking, impressions, clicks, and visitor analytics are not available in this local build report.",
    "Hosting redirects and deployed HTTP status codes must be checked after deployment.",
  ],
  brokenInternalLinkDetails: internalLinks.slice(0, 100),
  invalidSitemapUrlDetails: invalidSitemapUrls,
  sitemapUrlsWithoutHtmlDetails: sitemapUrlsWithoutHtml,
  pages: pageAudits,
};

await mkdir(publicDirectory, { recursive: true });
await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
console.log(
  `SEO build audit: ${pages.length} pages scanned, ${errors.length} critical error(s). Report: public/seo-build-report.json`,
);
if (errors.length > 0) {
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
}
