"use client";

import Script from "next/script";
import { useRef, useState } from "react";

const defaultPublisherId = "ca-pub-4263739365396567";

declare global {
  interface Window {
    adsbygoogle?: Record<string, unknown>[];
  }
}

type AdSlotProps = {
  consentGranted: boolean;
  publisherId?: string;
  slotId?: string;
  format?: "auto" | "fluid";
};

export function AdSlot({
  consentGranted,
  publisherId = process.env.NEXT_PUBLIC_ADSENSE_PUBLISHER_ID ??
    defaultPublisherId,
  slotId = process.env.NEXT_PUBLIC_ADSENSE_SLOT_ID,
  format = "auto",
}: AdSlotProps) {
  const [error, setError] = useState("");
  const initialized = useRef(false);

  if (!consentGranted || !publisherId || !slotId) return null;
  if (!/^ca-pub-\d+$/.test(publisherId)) {
    return (
      <p role="alert" className="text-sm text-rose-700">
        The AdSense publisher ID is invalid.
      </p>
    );
  }
  if (!/^\d+$/.test(slotId)) {
    return (
      <p role="alert" className="text-sm text-rose-700">
        The AdSense slot ID is invalid.
      </p>
    );
  }

  function initializeAd() {
    if (initialized.current) return;
    try {
      const queue = window.adsbygoogle ?? [];
      window.adsbygoogle = queue;
      queue.push({});
      initialized.current = true;
    } catch {
      setError("Sponsored content could not be displayed.");
    }
  }

  return (
    <aside
      aria-label="Advertisement"
      className="mx-auto my-8 min-h-24 w-full max-w-5xl overflow-hidden rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
    >
      <p className="mb-2 text-center text-xs font-medium uppercase tracking-wide text-slate-500">
        Advertisement
      </p>
      {error ? (
        <p role="status" className="text-center text-sm text-slate-500">
          {error}
        </p>
      ) : (
        <ins
          className="adsbygoogle block min-h-16 w-full"
          style={{ display: "block" }}
          data-ad-client={publisherId}
          data-ad-slot={slotId}
          data-ad-format={format}
          data-full-width-responsive="true"
        />
      )}
      <Script
        id={`adsense-loader-${publisherId}`}
        src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(publisherId)}`}
        strategy="lazyOnload"
        crossOrigin="anonymous"
        onReady={initializeAd}
        onError={() => setError("Sponsored content could not be loaded.")}
      />
    </aside>
  );
}
