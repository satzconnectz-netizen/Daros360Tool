"use client";

import Script from "next/script";
import { useCallback, useState, useSyncExternalStore } from "react";
import { GoogleAnalyticsPageTracker } from "./google-analytics-page-tracker";

const analyticsId = "G-FJW83YS86M";
const consentKey = "daros-analytics-consent";
type ConsentChoice = "granted" | "denied";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

function getStoredConsent(): ConsentChoice | null {
  try {
    const saved = localStorage.getItem(consentKey);
    return saved === "granted" || saved === "denied" ? saved : null;
  } catch {
    return null;
  }
}

export function GoogleAnalyticsConsent() {
  const [sessionChoice, setSessionChoice] = useState<ConsentChoice | null>(
    null,
  );
  const subscribe = useCallback((notify: () => void) => {
    const handleStorage = () => {
      setSessionChoice(null);
      notify();
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);
  const storedChoice = useSyncExternalStore(
    subscribe,
    getStoredConsent,
    () => null,
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const [storageMessage, setStorageMessage] = useState("");
  const [scriptError, setScriptError] = useState("");

  const choice = sessionChoice ?? storedChoice;

  function choose(nextChoice: ConsentChoice) {
    setSessionChoice(nextChoice);
    setSettingsOpen(false);
    setStorageMessage("");
    try {
      localStorage.setItem(consentKey, nextChoice);
    } catch {
      setStorageMessage(
        "Your browser could not save this choice. It applies for this tab only.",
      );
    }
  }

  const showSettings = choice === null || settingsOpen;
  const shouldLoadAnalytics = choice === "granted";

  return (
    <>
      {shouldLoadAnalytics && (
        <>
          <Script
            id="google-analytics-initialization"
            strategy="afterInteractive"
            onReady={() => setScriptLoaded(true)}
          >
            {`
              window.dataLayer = window.dataLayer || [];
              window.gtag = function () { window.dataLayer.push(arguments); };
              window.gtag('js', new Date());
              window.gtag('config', '${analyticsId}', { send_page_view: false });
            `}
          </Script>
          <Script
            id="google-analytics"
            src={`https://www.googletagmanager.com/gtag/js?id=${analyticsId}`}
            strategy="afterInteractive"
            onReady={() => setScriptLoaded(true)}
            onError={() =>
              setScriptError("Google Analytics could not be loaded.")
            }
          />
        </>
      )}
      {shouldLoadAnalytics && scriptLoaded && <GoogleAnalyticsPageTracker />}
      <aside
        aria-label="Analytics cookie preferences"
        className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] max-w-sm"
      >
        {showSettings ? (
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xl dark:border-slate-700 dark:bg-slate-900">
            <h2 className="font-semibold">Optional analytics</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
              Google Analytics loads only if you allow it. It measures page
              visits; tool inputs and files are not included. You can change
              your choice at any time.
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Read the{" "}
              <a className="underline" href="/cookie-policy">
                cookie policy
              </a>
              .
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => choose("granted")}
                className="rounded-lg bg-violet-700 px-3 py-2 text-sm font-semibold text-white"
              >
                Allow analytics
              </button>
              <button
                type="button"
                onClick={() => choose("denied")}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold dark:border-slate-700"
              >
                Reject analytics
              </button>
              {choice !== null && (
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm"
                >
                  Close
                </button>
              )}
            </div>
            {(storageMessage || scriptError) && (
              <p
                role="status"
                className="mt-3 text-xs text-amber-800 dark:text-amber-200"
              >
                {storageMessage || scriptError}
              </p>
            )}
          </section>
        ) : (
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="rounded-full border border-slate-300 bg-white px-3 py-2 text-xs font-medium shadow-md dark:border-slate-700 dark:bg-slate-900"
          >
            Cookie settings
          </button>
        )}
      </aside>
    </>
  );
}
