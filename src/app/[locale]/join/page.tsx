import Link from "next/link";
import { JoinForm, SessionId } from "@/components/JoinForm";
import { PageHeader, Section } from "@/components/ui";
import { community, SESSION_DOWNLOAD } from "@/data/community";
import { localeHref, locales, type Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/join", "Join P/A", "Apply to take part in P/A Institute — Praxis / Agency. No real name, degree, occupation or field is required.");
}

export default async function Join({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const l = (p: string) => localeHref(locale, p);
  return (
    <>
      <PageHeader eyebrow={community.name} title="Join P/A" lead={<p>{community.lead}</p>}>
        <p className="mt-4 max-w-[62ch]">You do not need a real name, a degree, a particular occupation or a particular field. Write in English or Japanese.</p>
      </PageHeader>

      <Section id="write" title="1. Write your message">
        <JoinForm />
      </Section>

      <Section id="send" title="2. Send it on Session">
        <p className="max-w-[72ch]">
          Session is a free, encrypted messenger. It does not ask for a phone number or an email address.{" "}
          <a href={SESSION_DOWNLOAD} rel="noopener noreferrer">Get Session ↗</a>
        </p>
        <div className="mt-6 grid gap-8 md:grid-cols-[1fr_12rem]">
          <div>
            <p className="mb-2 font-medium">Session ID of P/A</p>
            <SessionId />
            <ol className="mt-6 max-w-[62ch] list-decimal space-y-1 pl-6">
              <li>In Session, press the plus (+) button and choose New Message.</li>
              <li>Paste the Session ID above, or scan the code.</li>
              <li>Paste your message and send it.</li>
            </ol>
          </div>
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element -- static SVG code */}
            <img src="/images/join-session-qr.svg" alt="QR code of the Session ID of P/A" width={192} height={192} className="h-48 w-48" />
            <figcaption className="mt-2 text-xs text-muted">Scan in the Session app</figcaption>
          </figure>
        </div>
        <p className="mt-6 max-w-[72ch] text-sm text-muted">
          Your message arrives as a request and is read by P/A. Please do not send identity documents, passwords or research you want to keep secret.
        </p>
      </Section>

      <Section id="conditions" title="What taking part means">
        <ul className="list-dash prose-block">{community.conditions.map((c) => <li key={c}>{c}</li>)}</ul>
        <p className="mt-4 text-sm"><Link href={l("/community")}>What the community works on →</Link></p>
      </Section>

      <Section id="support" title="Support is separate">
        <p className="prose-block">{community.support}</p>
        <p className="mt-3 text-sm"><Link href={l("/support")}>Financial support for P/A Institute →</Link></p>
      </Section>
    </>
  );
}
