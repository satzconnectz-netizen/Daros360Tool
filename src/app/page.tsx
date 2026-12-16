import Link from "next/link";
import { HomeSearch } from "@/components/home-search";
import { PersonalTools } from "@/components/personal-tools";
import { ToolCard } from "@/components/tool-card";
import { getPrimaryCategories, getToolCategoryIds } from "@/config/categories";
import { tools } from "@/config/tools";
import { createPageMetadata } from "@/lib/seo";

export const metadata = {
  ...createPageMetadata({
    title: "All Your Essential Tools in One Place",
    description:
      "Use free browser-based image, PDF, text, developer, designer, and local AI tools for everyday work. Process supported content on your device.",
    path: "/",
    keywords: [
      "free online tools",
      "browser tools",
      "image tools",
      "PDF tools",
      "text utilities",
    ],
  }),
  title: {
    absolute: "All Your Essential Tools in One Place | Daros 360 Tools",
  },
};

const categoryVisuals = {
  image: {
    icon: "image",
    color: "bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300",
    count: "Image editing",
  },
  pdf: {
    icon: "pdf",
    color:
      "bg-violet-50 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300",
    count: "Document tools",
  },
  text: {
    icon: "text",
    color: "bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300",
    count: "Writing utilities",
  },
  developer: {
    icon: "code",
    color:
      "bg-violet-50 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300",
    count: "Dev essentials",
  },
  calculators: {
    icon: "calculator",
    color: "bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300",
    count: "Quick answers",
  },
  productivity: {
    icon: "spark",
    color:
      "bg-violet-50 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300",
    count: "Everyday helpers",
  },
  designer: {
    icon: "designer",
    color:
      "bg-fuchsia-50 text-fuchsia-700 dark:bg-fuchsia-950/70 dark:text-fuchsia-300",
    count: "Creative utilities",
  },
  ai: {
    icon: "ai",
    color: "bg-cyan-50 text-cyan-700 dark:bg-cyan-950/70 dark:text-cyan-300",
    count: "Local AI models",
  },
} as const;

function CategoryIcon({ name }: { name: string }) {
  const paths: Record<string, React.ReactNode> = {
    image: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="4" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <path d="m21 15-5-5L5 21" />
      </>
    ),
    pdf: (
      <>
        <path d="M7 3h7l5 5v13H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Z" />
        <path d="M14 3v6h6M8 15h8M8 18h6" />
      </>
    ),
    text: (
      <>
        <path d="M4 6h16M4 12h16M4 18h10" />
        <path d="M7 3v6m8 6v6" />
      </>
    ),
    code: (
      <>
        <path
          d="m8 8-4 4 4 4m8-8 4 4-4 4m-3-11-2 14"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    ),
    calculator: (
      <>
        <rect x="5" y="3" width="14" height="18" rx="2" />
        <path
          d="M8 7h8M8 12h1m3 0h1m3 0h.01M8 16h1m3 0h1m3 0h.01"
          strokeLinecap="round"
        />
      </>
    ),
    spark: (
      <>
        <path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-2-5.8L4 11l6-2.2L12 3Z" />
        <path d="m19 14 .9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9L19 14Z" />
      </>
    ),
    designer: (
      <>
        <path d="m12 3 2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4L12 3Z" />
        <path d="m19 3 .6 1.4L21 5l-1.4.6L19 7l-.6-1.4L17 5l1.4-.6L19 3Z" />
      </>
    ),
    ai: (
      <>
        <rect x="4" y="5" width="16" height="14" rx="3" />
        <path
          d="M8 11h.01M16 11h.01M9 15h6M2 9v6m20-6v6"
          strokeLinecap="round"
        />
      </>
    ),
  };
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      className="size-5"
    >
      {paths[name]}
    </svg>
  );
}

function SectionHeading({
  eyebrow,
  title,
  description,
  href,
  linkText,
}: {
  eyebrow: string;
  title: string;
  description: string;
  href?: string;
  linkText?: string;
}) {
  return (
    <div className="flex min-w-0 flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-600 dark:text-violet-400">
          {eyebrow}
        </p>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-[30px] dark:text-white">
          {title}
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">
          {description}
        </p>
      </div>
      {href && linkText && (
        <Link
          href={href}
          className="inline-flex items-center gap-2 text-sm font-semibold text-violet-700 transition hover:gap-3 dark:text-violet-300"
        >
          {linkText}
          <span aria-hidden="true">→</span>
        </Link>
      )}
    </div>
  );
}

export default function Home() {
  const popular = tools
    .filter((tool) => tool.isActive && tool.isPopular)
    .slice(0, 8);
  const recent = tools
    .filter((tool) => tool.isActive)
    .slice(-4)
    .reverse();

  return (
    <main>
      <section className="relative isolate overflow-hidden bg-slate-50 dark:bg-slate-950">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        >
          <div className="absolute -left-36 top-12 size-[28rem] rounded-full bg-violet-200/30 blur-3xl dark:bg-violet-800/10" />
          <div className="absolute -right-36 -top-32 size-[34rem] rounded-full bg-blue-200/35 blur-3xl dark:bg-indigo-800/10" />
          <div className="absolute inset-0 opacity-[0.16] [background-image:radial-gradient(#94a3b8_0.7px,transparent_0.7px)] [background-size:22px_22px] dark:opacity-[0.08]" />
        </div>
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 pb-16 pt-16 sm:px-6 sm:pb-20 sm:pt-20 lg:grid-cols-[1.08fr_0.92fr] lg:gap-10 lg:pb-24 lg:pt-24">
          <div className="relative z-10 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-200/80 bg-white/80 px-3 py-1.5 text-xs font-semibold text-violet-800 shadow-sm dark:border-violet-900 dark:bg-slate-900/80 dark:text-violet-200">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              Every Tool. One Destination.
            </div>
            <h1 className="mx-auto mt-6 max-w-2xl text-[2.7rem] leading-[1.08] font-bold tracking-[-0.055em] text-slate-950 sm:text-6xl lg:mx-0 dark:text-white">
              All Your Essential Tools{" "}
              <span className="mt-1 block bg-gradient-to-r from-violet-700 via-indigo-600 to-blue-600 bg-clip-text text-transparent dark:from-violet-300 dark:via-indigo-300 dark:to-blue-300">
                in One Place
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8 lg:mx-0 dark:text-slate-300">
              Explore free image, PDF, text, developer, designer, and local AI
              tools for everyday work. Process supported content in your
              browser.
            </p>
            <div className="mt-8">
              <HomeSearch />
            </div>
            <div className="mt-5 flex flex-wrap justify-center gap-3 lg:justify-start">
              <Link
                href="/tools"
                className="inline-flex min-h-12 items-center justify-center rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                Explore All Tools
              </Link>
              <Link
                href="#popular-tools"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-violet-200 bg-white px-5 text-sm font-semibold text-violet-700 transition hover:bg-violet-50 dark:border-violet-900 dark:bg-slate-900 dark:text-violet-300 dark:hover:bg-violet-950/40"
              >
                Discover Popular Tools
              </Link>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-xs text-slate-500 lg:justify-start dark:text-slate-400">
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                Popular:
              </span>
              {[
                ["Image compressor", "/tools/image/image-compressor"],
                ["Word counter", "/tools/text/word-counter"],
                ["JSON formatter", "/tools/developer/json-formatter"],
              ].map(([term, href]) => (
                <Link
                  key={term}
                  href={href}
                  className="rounded-full border border-slate-200/80 bg-white/70 px-2.5 py-1 transition hover:border-violet-300 hover:text-violet-700 dark:border-slate-700 dark:bg-slate-900/70 dark:hover:text-violet-300"
                >
                  {term}
                </Link>
              ))}
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[500px] lg:mr-0">
            <div className="absolute -right-4 -top-6 size-24 rounded-full border border-violet-200/70 dark:border-violet-900/70" />
            <div className="absolute -bottom-5 -left-5 size-20 rounded-full bg-blue-200/40 blur-xl dark:bg-blue-900/30" />
            <div className="relative rounded-[30px] border border-white/80 bg-white/75 p-3 shadow-[0_32px_90px_-45px_rgba(54,48,105,0.42)] backdrop-blur-xl dark:border-slate-700/80 dark:bg-slate-900/80">
              <div className="rounded-[23px] border border-slate-100 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-950">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-violet-600 dark:text-violet-400">
                      Your workspace
                    </p>
                    <h2 className="mt-1 text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                      One place. Every little task.
                    </h2>
                  </div>
                  <div className="grid size-10 place-items-center rounded-2xl bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                    <CategoryIcon name="spark" />
                  </div>
                </div>
                <div className="mt-6 grid grid-cols-2 gap-3">
                  {[
                    {
                      title: "Image tools",
                      detail: "Compress & convert",
                      icon: "image",
                      color:
                        "bg-violet-50 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300",
                      href: "/tools/image",
                    },
                    {
                      title: "PDF tools",
                      detail: "Merge & organize",
                      icon: "pdf",
                      color:
                        "bg-violet-50 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300",
                      href: "/tools/pdf",
                    },
                    {
                      title: "Text tools",
                      detail: "Write & transform",
                      icon: "text",
                      color:
                        "bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300",
                      href: "/tools/text",
                    },
                    {
                      title: "Developer",
                      detail: "Format & encode",
                      icon: "code",
                      color:
                        "bg-violet-50 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300",
                      href: "/tools/developer",
                    },
                  ].map((item) => (
                    <Link
                      key={item.title}
                      href={item.href}
                      className="group rounded-2xl border border-slate-100 p-4 transition hover:-translate-y-0.5 hover:border-violet-200 hover:shadow-md dark:border-slate-800 dark:hover:border-violet-900"
                    >
                      <span
                        className={`grid size-10 place-items-center rounded-xl ${item.color}`}
                      >
                        <CategoryIcon name={item.icon} />
                      </span>
                      <span className="mt-4 block text-sm font-semibold text-slate-900 dark:text-white">
                        {item.title}
                      </span>
                      <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">
                        {item.detail}
                      </span>
                    </Link>
                  ))}
                </div>
                <div className="mt-4 flex items-center gap-3 rounded-2xl bg-slate-50 p-4 dark:bg-slate-900">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 20 20"
                      className="size-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                    >
                      <path d="M10 2.5 3.5 5v4.7c0 3.6 2.7 6.4 6.5 7.8 3.8-1.4 6.5-4.2 6.5-7.8V5L10 2.5Z" />
                      <path
                        d="m7.3 10 1.8 1.8 3.7-3.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  <p className="text-xs leading-5 text-slate-600 dark:text-slate-300">
                    <strong className="text-slate-800 dark:text-white">
                      Private by design.
                    </strong>{" "}
                    Your files stay on your device while you work.
                  </p>
                  <span className="ml-auto hidden rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-emerald-700 sm:inline-flex dark:bg-slate-800 dark:text-emerald-300">
                    LOCAL
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-slate-100 bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-slate-100 px-4 py-5 sm:px-6 md:grid-cols-4 dark:divide-slate-800">
          {[
            ["No sign-up", "Start right away"],
            ["Browser-based", "Your files stay yours"],
            [
              `${tools.filter((tool) => tool.isActive).length} useful tools`,
              "For work and everyday",
            ],
            ["Always accessible", "Desktop, tablet & mobile"],
          ].map(([title, detail]) => (
            <div
              key={title}
              className="px-3 py-2 text-center first:pl-0 last:pr-0 sm:px-6"
            >
              <p className="text-sm font-bold text-slate-900 sm:text-base dark:text-white">
                {title}
              </p>
              <p className="mt-1 text-[11px] text-slate-500 sm:text-xs dark:text-slate-400">
                {detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
        <SectionHeading
          eyebrow="Find your flow"
          title="Tools for whatever's next"
          description="A thoughtfully organized toolkit for the tasks you do every day."
          href="/tools"
          linkText="Browse all tools"
        />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {getPrimaryCategories().map((category) => {
            const visual = categoryVisuals[category.id];
            const categoryIds = getToolCategoryIds(category.id);
            const count = tools.filter(
              (tool) => categoryIds.includes(tool.category) && tool.isActive,
            ).length;
            return (
              <Link
                key={category.id}
                href={`/tools/${category.slug}`}
                prefetch
                className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 transition duration-200 hover:-translate-y-1 hover:border-violet-200 hover:shadow-[0_16px_40px_-24px_rgba(42,35,90,0.3)] sm:p-6 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-violet-900"
              >
                <div className="flex items-start justify-between">
                  <span
                    className={`grid size-12 place-items-center rounded-2xl ${visual.color}`}
                  >
                    <CategoryIcon name={visual.icon} />
                  </span>
                  <span
                    aria-hidden="true"
                    className="text-lg text-slate-300 transition group-hover:translate-x-1 group-hover:text-violet-600 dark:text-slate-600"
                  >
                    ↗
                  </span>
                </div>
                <h3 className="mt-5 text-base font-bold text-slate-900 dark:text-white">
                  {category.name}
                </h3>
                <p className="mt-2 min-h-10 text-sm leading-5 text-slate-500 dark:text-slate-400">
                  {category.description}
                </p>
                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
                  <span className="text-xs font-medium text-slate-500">
                    {visual.count}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {count} tools
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section
        className="border-y border-slate-100 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/40"
        aria-labelledby="create-build-design-heading"
      >
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-16">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-600 dark:text-violet-400">
              New ways to work
            </p>
            <h2
              id="create-build-design-heading"
              className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white"
            >
              Design, build and create on your device
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
              Browse hands-on design utilities, run selected open models
              locally, or find a practical developer tool.
            </p>
          </div>
          <div className="mt-7 grid gap-4 md:grid-cols-3">
            {[
              {
                name: "Designer Tools",
                description:
                  "Build palettes, inspect SVGs, create CSS effects and prepare image assets.",
                href: "/tools/designer",
                icon: "designer",
              },
              {
                name: "AI Tools",
                description:
                  "Use browser-based models for text, code and limited English–French translation.",
                href: "/tools/ai",
                icon: "ai",
              },
              {
                name: "Developer Tools",
                description:
                  "Format data, encode values and inspect code-related formats.",
                href: "/tools/developer",
                icon: "code",
              },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                prefetch
                className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-violet-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-950 dark:hover:border-violet-900"
              >
                <span className="grid size-10 place-items-center rounded-xl bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                  <CategoryIcon name={item.icon} />
                </span>
                <h3 className="mt-4 font-semibold text-slate-900 dark:text-white">
                  {item.name}
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
                  {item.description}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section
        id="popular-tools"
        className="scroll-mt-24 border-y border-slate-100 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/40"
      >
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
          <SectionHeading
            eyebrow="Most loved"
            title="Popular tools"
            description="Get straight to the tools people reach for most."
            href="/tools"
            linkText="See every tool"
          />
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {popular.map((tool) => (
              <ToolCard key={tool.id} tool={tool} />
            ))}
          </div>
        </div>
      </section>

      <PersonalTools />

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="rounded-[28px] bg-slate-950 px-6 py-10 text-white sm:px-10 lg:px-12">
          <div className="grid gap-10 md:grid-cols-[0.9fr_1.1fr] md:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-300">
                Why Daros 360
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                Useful tools. No unnecessary friction.
              </h2>
              <p className="mt-4 max-w-md text-sm leading-6 text-slate-300">
                A simpler way to get small tasks done—without signing up,
                installing software, or handing over your files.
              </p>
              <Link
                href="/about"
                className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-white hover:text-violet-200"
              >
                Get to know Daros 360 <span aria-hidden="true">→</span>
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                {
                  title: "Privacy comes first",
                  text: "Browser-side processing keeps supported files on your device.",
                  mark: "01",
                },
                {
                  title: "Ready when you are",
                  text: "Open a tool and get started—no account or setup required.",
                  mark: "02",
                },
                {
                  title: "Made for every screen",
                  text: "A clear, responsive experience on phone, tablet and desktop.",
                  mark: "03",
                },
                {
                  title: "Simple, useful, free",
                  text: "Everyday utilities designed to do one job well.",
                  mark: "04",
                },
              ].map((item) => (
                <div
                  key={item.mark}
                  className="rounded-2xl border border-white/10 bg-white/[0.045] p-5"
                >
                  <span className="text-[11px] font-bold tracking-widest text-violet-300">
                    {item.mark}
                  </span>
                  <h3 className="mt-3 text-sm font-semibold">{item.title}</h3>
                  <p className="mt-2 text-xs leading-5 text-slate-400">
                    {item.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-slate-100 bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
          <div className="grid min-w-0 gap-10 lg:grid-cols-[0.7fr_1.3fr]">
            <SectionHeading
              eyebrow="Freshly added"
              title="New to Daros 360 Tools"
              description="A few more handy ways to make everyday work feel lighter."
              href="/tools"
              linkText="Explore the library"
            />
            <div className="grid min-w-0 gap-3 sm:grid-cols-2">
              {recent.map((tool) => (
                <Link
                  key={tool.id}
                  href={`/tools/${tool.category}/${tool.slug}`}
                  className="group flex min-w-0 items-center gap-4 rounded-2xl border border-slate-200 p-4 transition hover:border-violet-300 hover:bg-violet-50/40 dark:border-slate-800 dark:hover:border-violet-900 dark:hover:bg-violet-950/20"
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                    <CategoryIcon name={categoryVisuals[tool.category].icon} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <strong className="block truncate text-sm text-slate-900 dark:text-white">
                      {tool.name}
                    </strong>
                    <span className="mt-1 block truncate text-xs text-slate-500 dark:text-slate-400">
                      {tool.description}
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className="text-slate-300 transition group-hover:translate-x-1 group-hover:text-violet-600"
                  >
                    →
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="mx-auto max-w-3xl">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-600 dark:text-violet-400">
              Good to know
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-[30px] dark:text-white">
              A few quick answers
            </h2>
          </div>
          <div className="mt-8 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {[
              [
                "Do I need to create an account?",
                "No. Daros 360 Tools is designed for quick access without sign-up or login.",
              ],
              [
                "Are my files uploaded?",
                "Tools that support local processing work in your browser. Your files stay on your device and are not sent to Daros 360 Tools.",
              ],
              [
                "Can I use Daros 360 Tools on my phone?",
                "Yes. The site and its tools are designed to adapt to phones, tablets and desktop screens.",
              ],
            ].map(([question, answer]) => (
              <details key={question} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-slate-900 marker:hidden dark:text-white">
                  {question}
                  <span
                    aria-hidden="true"
                    className="grid size-7 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-500 transition group-open:rotate-45 dark:bg-slate-800"
                  >
                    +
                  </span>
                </summary>
                <p className="max-w-2xl pt-3 pr-10 text-sm leading-6 text-slate-500 dark:text-slate-400">
                  {answer}
                </p>
              </details>
            ))}
          </div>
          <p className="mt-5 text-center text-xs text-slate-500">
            Learn more in our{" "}
            <Link
              href="/privacy-policy"
              className="font-semibold text-violet-700 hover:underline dark:text-violet-300"
            >
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </section>
    </main>
  );
}
