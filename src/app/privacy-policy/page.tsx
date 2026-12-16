import type { Metadata } from "next";
import { StructuredBreadcrumbs } from "@/components/seo-structured-data";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata({
  title: "Privacy Policy",
  description:
    "Read how Daros 360 Tools handles browser-based file processing and locally stored, non-sensitive preferences.",
  path: "/privacy-policy",
});

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <StructuredBreadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Privacy Policy", href: "/privacy-policy" },
        ]}
      />
      <h1 className="text-4xl font-bold">Privacy Policy</h1>
      <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
        Last updated: December 9, 2026
      </p>

      <section className="mt-8">
        <h2 className="text-xl font-bold">What this policy covers</h2>
        <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
          This policy describes how the Daros 360 Tools website handles
          information when you browse the site and use its tools. Daros 360
          Tools does not require an account, and it does not operate a service
          that receives tool inputs for processing.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Files and text you process</h2>
        <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
          Supported image, PDF, text, and calculator operations run in your
          browser. The files and text you enter are used by the selected tool on
          your device and are not uploaded to Daros 360 Tools for processing.
          Your results remain in the browser until you copy, download, clear, or
          leave the page. Downloaded files are saved according to your browser
          settings.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Preferences stored on your device</h2>
        <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
          Daros 360 Tools stores a small set of non-sensitive interface
          preferences in your browser&apos;s local storage: your light or dark
          theme, favorite tools, and recently used tools. These preferences are
          not sent to Daros 360 Tools and remain on the device and browser
          profile where you set them. You can remove them using the site
          controls where available or by clearing Daros 360 Tools&apos; site
          data in your browser.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold">
          Optional local AI models and history
        </h2>
        <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
          If you choose to load a local AI tool, its disclosed model files are
          downloaded from the linked public model repository and cached in your
          browser. This download does not include your prompt or uploaded image.
          Supported AI inference runs in a browser worker on your device. The
          chat assistant stores its conversation in this browser&apos;s
          IndexedDB; clear it with the tool&apos;s conversation control. Use the
          model-cache control on a model page to remove cached model files, or
          clear Daros 360 Tools site data in your browser. Browser storage may
          be evicted by the browser or device.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Technical and hosting information</h2>
        <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
          When you request a page, the hosting or content-delivery provider
          serving Daros 360 Tools may process technical connection information
          such as an IP address, browser details, requested URL, and request
          time to deliver and protect the site. Any provider-side logs and their
          retention are governed by the hosting provider&apos;s practices.
          Google Analytics 4 loads only if you allow optional analytics in
          Cookie settings. If allowed, it measures page views and receives page
          paths without query-string values, page titles, and browser or device
          information. Tool inputs and uploaded files are not included in
          analytics events. Google processes analytics information under its own
          privacy policy.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Advertising and external links</h2>
        <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
          Advertising is not enabled by default. The reusable advertising
          component requires publisher and slot configuration and an explicit
          consent signal before it requests an advertising script. If ads or
          affiliate links are introduced, the advertising or partner provider
          may collect information under its own privacy policy when you interact
          with its content. External sites are responsible for their own privacy
          practices.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Your choices and questions</h2>
        <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
          You can use browser settings to clear local storage or restrict
          storage. Doing so may reset saved preferences. Daros 360 Tools is not
          designed to collect personal information from children. If you have a
          privacy question, contact{" "}
          <a
            href="mailto:daros360tools@gmail.com"
            className="font-semibold text-violet-700 underline dark:text-violet-300"
          >
            daros360tools@gmail.com
          </a>
          .
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Policy updates</h2>
        <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
          This policy may be updated when the site or its data practices change.
          The latest version and its update date will be posted on this page.
        </p>
      </section>
    </main>
  );
}
