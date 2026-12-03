"use client";

import { useState } from "react";

export type PhilPapersFields = {
  title: string;
  authors: string;
  abstract: string | null;
  doiUrl: string | null;
  pdfUrl: string | null;
  publicationDate: string | null;
  landingPage: string;
};

const LABELS: Record<keyof PhilPapersFields, string> = {
  title: "Title",
  authors: "Authors",
  abstract: "Abstract",
  doiUrl: "DOI URL",
  pdfUrl: "PDF URL",
  publicationDate: "Publication date",
  landingPage: "Page URL",
};

/** One-tap copy of each field for entering the work on PhilPapers. Nothing is sent anywhere. */
export function PhilPapersCopy({ fields }: { fields: PhilPapersFields }) {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      setTimeout(() => setCopied((c) => (c === key ? null : c)), 1500);
    } catch {
      setCopied(null);
    }
  };
  const entries = (Object.keys(LABELS) as (keyof PhilPapersFields)[]).filter((k) => fields[k]);
  return (
    <details className="text-sm">
      <summary className="cursor-pointer">Copy for PhilPapers</summary>
      <dl className="mt-3 grid gap-y-2 sm:grid-cols-[160px_minmax(0,1fr)_auto] sm:gap-x-3">
        {entries.map((k) => (
          <div key={k} className="contents">
            <dt className="mono text-xs text-muted sm:pt-0.5">{LABELS[k]}</dt>
            <dd className="break-words line-clamp-3">{fields[k]}</dd>
            <dd className="mb-2 sm:mb-0">
              <button type="button" className="underline" onClick={() => copy(k, fields[k] as string)}>
                {copied === k ? "Copied" : "Copy"}
              </button>
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-xs text-muted">Values are copied as recorded here. Check them on PhilPapers before submitting.</p>
    </details>
  );
}
