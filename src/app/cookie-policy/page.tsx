import type { Metadata } from "next";
import { StructuredBreadcrumbs } from "@/components/seo-structured-data";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata({
  title: "Cookie Policy",
  description:
    "Learn how Daros 360 Tools uses browser storage and Google Analytics.",
  path: "/cookie-policy",
});

export default function CookiePage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <StructuredBreadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Cookie Policy", href: "/cookie-policy" },
        ]}
      />
      <h1 className="text-4xl font-bold">Cookie Policy</h1>
      <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
        Last updated: December 10, 2026
      </p>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Cookies and local storage</h2>
        <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
          Cookies are small values a site can store in your browser and send
          with later requests. Daros 360 Tools currently uses browser local
          storage, rather than cookies, for non-sensitive preferences: theme,
          favorites, recently used tools, and your analytics-consent choice.
          These values stay in the browser profile on your device and are not
          required to process tool inputs. Optional AI chat history is stored in
          IndexedDB and downloaded model files use browser cache storage.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Current third-party technologies</h2>
        <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
          Google Analytics 4 is loaded only after you allow optional analytics
          in the site&apos;s cookie settings. If you reject or have not chosen,
          the Google Analytics script is not loaded. When allowed, Google
          Analytics may use cookies or similar technologies and receive page
          paths, page titles, and browser or device information. Page views send
          the path without query-string values; tool inputs and files are not
          included in analytics events. Google processes this information under
          its own policies. The AdSense component remains disabled unless a
          placement is configured and its consent signal is granted. External
          partner sites reached through affiliate links may use their own
          cookies.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Managing your choices</h2>
        <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
          Use the Cookie settings control on any page to change your analytics
          choice. You can also clear or restrict local storage, IndexedDB, Cache
          Storage, and cookies through your browser&apos;s site settings.
          Clearing local storage removes saved preferences and the consent
          choice. Browser settings for third-party cookies or advertising
          controls are provided by your browser or the relevant service.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Policy updates and contact</h2>
        <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
          This policy will be updated if Daros 360 Tools&apos; use of cookies,
          local storage, analytics, or advertising changes. For questions, email{" "}
          <a
            href="mailto:daros360tools@gmail.com"
            className="font-semibold text-violet-700 underline dark:text-violet-300"
          >
            daros360tools@gmail.com
          </a>
          .
        </p>
      </section>
    </main>
  );
}
