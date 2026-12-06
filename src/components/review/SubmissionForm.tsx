"use client";

import { useState, type FormEvent } from "react";
import { consents, manuscriptTypes, reviewAreas, reviewOperations, reviewServices } from "@/data/review";

/**
 * Research submission form.
 *
 * While no private, access-controlled file store is verified (reviewOperations.submission.uploadEnabled = false),
 * the form uploads nothing and stores nothing: it checks the entries in the browser and prepares an email to
 * P/A Institute in the submitter's own mail client. The manuscript is sent only after P/A replies, in a channel
 * agreed with the author. Consents are independent, never pre-selected, and publication permissions are optional.
 */
const ORCID = /^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/;
const DOI = /^10\.\d{4,9}\/\S+$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function SubmissionForm({ to }: { to: string }) {
  const [errors, setErrors] = useState<string[]>([]);
  const [prepared, setPrepared] = useState<{ subject: string; body: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const { uploadEnabled, maxFileMB, acceptedTypes } = reviewOperations.submission;
  const offered = reviewServices.filter((s) => s.available);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "").trim();
    const errs: string[] = [];
    if (!v("name")) errs.push("Author Name is required.");
    if (!EMAIL.test(v("email"))) errs.push("Enter a valid Email Address.");
    if (v("orcid") && !ORCID.test(v("orcid").replace(/^https?:\/\/orcid\.org\//, ""))) errs.push("ORCID should look like 0000-0002-1825-0097.");
    if (!v("title")) errs.push("Research Title is required.");
    if (v("abstract").length < 50) errs.push("Abstract should be at least 50 characters.");
    if (v("abstract").length > 5000) errs.push("Abstract should be at most 5,000 characters.");
    if (!v("keywords")) errs.push("Keywords are required.");
    if (!v("field")) errs.push("Choose a Research Field.");
    if (!v("type")) errs.push("Choose a Manuscript Type.");
    if (!v("service")) errs.push("Choose a Requested Review Service.");
    if (v("url") && !/^https?:\/\/\S+$/.test(v("url"))) errs.push("Existing Publication URL should start with http:// or https://.");
    if (v("doi") && !DOI.test(v("doi").replace(/^https?:\/\/(dx\.)?doi\.org\//, ""))) errs.push("DOI should look like 10.1234/abcd.");
    if (f.get("confidential") !== "yes") errs.push("A review can only start with the Confidential Research Assessment request ticked.");
    if (v("website_hp")) errs.push("Submission rejected.");
    setErrors(errs);
    if (errs.length) {
      setPrepared(null);
      return;
    }
    const consentLines = consents.map((c) => `- ${c.label}: ${f.get(c.id) === "yes" ? "YES" : "no"}`);
    const body = [
      "P/A Research Review — submission",
      "",
      `Author Name: ${v("name")}`,
      `Email Address: ${v("email")}`,
      `Affiliation: ${v("affiliation") || "—"}`,
      `ORCID: ${v("orcid") || "—"}`,
      "",
      `Research Title: ${v("title")}`,
      `Research Field: ${v("field")}`,
      `Manuscript Type: ${v("type")}`,
      `Keywords: ${v("keywords")}`,
      `Existing Publication URL: ${v("url") || "—"}`,
      `DOI: ${v("doi") || "—"}`,
      `Research Code and Supplementary Data: ${v("code") || "—"}`,
      `Requested Review Service: ${v("service")}`,
      "",
      "Abstract:",
      v("abstract"),
      "",
      "Additional Information:",
      v("info") || "—",
      "",
      "Consents (each independent; publication permissions are not required for review):",
      ...consentLines,
      "",
      "Copyright remains with the author. Any permission above is non-exclusive and limited to the use named.",
      "No manuscript is attached. P/A Institute does not ask for unpublished manuscripts or confidential material until a secure way to receive them exists.",
    ].join("\n");
    setPrepared({ subject: `P/A Research Review submission: ${v("title")}`.slice(0, 180), body });
    setCopied(false);
  }

  const input = "mt-1 w-full border border-border bg-surface px-3 py-2 text-base focus:border-foreground";
  const label = "block text-sm font-medium";
  const opt = <span className="font-normal text-muted"> (optional)</span>;

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-[72ch] space-y-5" aria-describedby="form-note">
      <p id="form-note" role="note" className="border-l-2 border-brown bg-surface px-4 py-3 text-sm">
        {uploadEnabled
          ? `Upload a PDF or DOCX manuscript of up to ${maxFileMB} MB.`
          : "Manuscript upload is not enabled: no private, access-controlled file store has been set up. This form uploads nothing and this site stores nothing. It checks your entries and shows you the email it has prepared; nothing is sent until you send it from your own mail client. Do not include unpublished text, confidential research material, or personal information beyond your name and email. Until a secure way to receive files exists, P/A Institute will not ask for unpublished manuscripts: reviews are limited to work that is already public (give its URL) or to the abstract."}
      </p>

      <fieldset className="grid gap-5 sm:grid-cols-2">
        <legend className="eyebrow label-plus mb-3">Author</legend>
        <label className={label}>Author Name<input name="name" required autoComplete="name" className={input} /></label>
        <label className={label}>Email Address<input name="email" type="email" required autoComplete="email" className={input} /></label>
        <label className={label}>Affiliation{opt}<input name="affiliation" autoComplete="organization" className={input} /></label>
        <label className={label}>ORCID{opt}<input name="orcid" inputMode="text" placeholder="0000-0000-0000-0000" className={input} /></label>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="eyebrow label-plus mb-3">Research</legend>
        <label className={label}>Research Title<input name="title" required className={input} /></label>
        <label className={label}>Abstract<textarea name="abstract" required rows={7} maxLength={5000} className={input} /></label>
        <label className={label}>Keywords<input name="keywords" required placeholder="Separate with commas" className={input} /></label>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className={label}>Research Field
            <select name="field" required defaultValue="" className={input}>
              <option value="" disabled>Choose…</option>
              {reviewAreas.map((a) => <option key={a}>{a}</option>)}
            </select>
          </label>
          <label className={label}>Manuscript Type
            <select name="type" required defaultValue="" className={input}>
              <option value="" disabled>Choose…</option>
              {manuscriptTypes.map((a) => <option key={a}>{a}</option>)}
            </select>
          </label>
        </div>
        <label className={label}>PDF or DOCX Manuscript
          <input name="manuscript" type="file" accept={acceptedTypes.join(",")} disabled={!uploadEnabled} aria-describedby="form-note" className={`${input} disabled:opacity-50`} />
          {!uploadEnabled && <span className="mt-1 block text-xs text-muted">Not enabled — see the note above.</span>}
        </label>
        <label className={label}>Research Code and Supplementary Data{opt}<input name="code" placeholder="Repository or data URL" className={input} /></label>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className={label}>Existing Publication URL{opt}<input name="url" type="url" className={input} /></label>
          <label className={label}>DOI{opt}<input name="doi" placeholder="10.xxxx/…" className={input} /></label>
        </div>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="eyebrow label-plus mb-3">Review</legend>
        <label className={label}>Requested Review Service
          <select name="service" required defaultValue="" className={input}>
            <option value="" disabled>Choose…</option>
            {offered.map((s) => <option key={s.id}>{s.name}</option>)}
          </select>
        </label>
        <label className={label}>Additional Information{opt}<textarea name="info" rows={4} className={input} /></label>
        {/* Not shown to people; filled only by bots. */}
        <label className="hidden" aria-hidden="true">Website<input name="website_hp" tabIndex={-1} autoComplete="off" /></label>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="eyebrow label-plus mb-3">Consents</legend>
        <p className="text-sm text-muted">Each consent is separate and none is pre-selected. Only the first is needed to start a review; the publication permissions are entirely optional and do not affect the assessment. Copyright remains with you; any permission is non-exclusive and limited to the use named.</p>
        {consents.map((c) => (
          <label key={c.id} className="flex items-start gap-3 text-sm">
            <input type="checkbox" name={c.id} value="yes" className="mt-1 h-4 w-4 shrink-0" />
            <span><span className="font-medium">{c.label}</span>{c.requiredForReview ? " (needed to start a review)" : " (optional)"}<span className="block text-muted">{c.detail}</span></span>
          </label>
        ))}
      </fieldset>

      {errors.length > 0 && (
        <div role="alert" className="border-l-2 border-red bg-surface px-4 py-3 text-sm">
          <p className="font-medium text-red">Please correct the following:</p>
          <ul className="list-dash mt-1">{errors.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      )}

      <p>
        <button type="submit" className="border border-foreground px-5 py-2 text-sm hover:bg-foreground hover:text-background">Prepare submission email</button>
        <span className="ml-3 text-xs text-muted">Shows the email for you to check. Sends nothing.</span>
      </p>

      {prepared && (
        <div role="status" className="brackets space-y-3 p-5">
          <p className="text-sm font-medium">Check the email before sending. Nothing has been sent.</p>
          <p className="text-xs text-muted">To: <span className="mono">{to}</span> · Subject: {prepared.subject}</p>
          <pre aria-label="Prepared email" tabIndex={0} className="max-h-80 overflow-auto whitespace-pre-wrap border border-border bg-background p-3 text-xs">{prepared.body}</pre>
          <p className="text-xs text-muted">To change anything, edit the form above and press “Prepare submission email” again.</p>
          <p className="flex flex-wrap gap-3">
            <a
              href={`mailto:${to}?subject=${encodeURIComponent(prepared.subject)}&body=${encodeURIComponent(prepared.body)}`}
              className="inline-block border border-foreground px-4 py-2 text-sm text-foreground no-underline hover:bg-foreground hover:text-background"
            >
              Open in your email app
            </a>
            <button
              type="button"
              className="border border-border px-4 py-2 text-sm"
              onClick={async () => {
                await navigator.clipboard.writeText(`To: ${to}\nSubject: ${prepared.subject}\n\n${prepared.body}`);
                setCopied(true);
              }}
            >
              {copied ? "Copied" : "Copy the text"}
            </button>
          </p>
          <p className="text-xs text-muted">If your email app does not open, copy the text and send it to <span className="mono">{to}</span>.</p>
        </div>
      )}
    </form>
  );
}
