import Link from "next/link";
import { PageHeader, Section } from "@/components/ui";
import { community as c } from "@/data/community";
import { HAUPT_URL, hyperagency } from "@/data/hyperagency";
import { localeHref, locales, type Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/community", "Praxis / Agency: the P/A community", c.lead);
}

export default async function Community({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const l = (p: string) => localeHref(locale, p);
  const join = <Link href={l("/join")} className="inline-block border border-foreground bg-foreground px-6 py-3 text-background no-underline hover:opacity-85">Join P/A</Link>;
  return (
    <>
      <PageHeader eyebrow="P/A Institute" title="Praxis / Agency" lead={<p>{c.lead}</p>}>
        <p className="mt-6">{join}</p>
      </PageHeader>

      <Section id="about" title="What P/A is becoming">
        <div className="prose-block space-y-3">{c.intro.map((p) => <p key={p}>{p}</p>)}</div>
      </Section>

      <Section id="directions" title="Research directions">
        <ul className="grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {c.directions.map((d) => (
            <li key={d.title} className="bg-background p-6">
              <h3 className="serif text-xl leading-snug">{d.title}</h3>
              <p className="mt-2 text-sm text-muted">{d.text}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="foundation" title="From practice to long-term research">
        <div className="grid gap-8 md:grid-cols-2">
          <div>
            <h3 className="serif text-xl"><a href={HAUPT_URL} rel="noopener" className="text-foreground">Haupt Operation ↗</a></h3>
            <p className="mt-2">The basis of the community&apos;s teaching and organization: forming, transplanting and opening up educational operational shapes.</p>
            <p className="mt-2 text-sm text-muted">Naoto Fujie, 2026. Published on Substack; the full text is for free subscribers.</p>
          </div>
          <div>
            <h3 className="serif text-xl"><Link href={l(`/research/programmes/${hyperagency.id}`)} className="text-foreground">Rodenian Hyperagency</Link></h3>
            <p className="mt-2">The long-term research direction that practice leads to: maximizing the capacity for self-revision.</p>
            <p className="mt-2 text-sm text-muted">{hyperagency.status.en}</p>
          </div>
        </div>
      </Section>

      <Section id="programmes" title="Nine initial programmes" note={c.programmesNote}>
        <ol className="border-t border-border">
          {c.programmes.map((p) => (
            <li key={p.n} className="grid gap-1 border-b border-border py-5 md:grid-cols-[3rem_1fr]">
              <span className="mono text-xs text-muted md:pt-1.5">{p.n}</span>
              <div>
                <h3 className="serif text-xl">
                  {p.href === null ? p.title : p.href.startsWith("http") ? <a href={p.href} rel="noopener" className="text-foreground">{p.title} ↗</a> : <Link href={l(p.href)} className="text-foreground">{p.title}</Link>}
                </h3>
                <p className="mt-1 max-w-[76ch] text-sm">{p.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-xs text-muted">Programme descriptions: Naoto Fujie, <a href={HAUPT_URL} rel="noopener">Haupt Operation</a> (2026), section 34.</p>
      </Section>

      <Section id="conditions" title="Taking part">
        <ul className="list-dash prose-block">{c.conditions.map((x) => <li key={x}>{x}</li>)}</ul>
        <p className="mt-6">{join}</p>
      </Section>

      <Section id="support" title="Support is separate">
        <p className="prose-block">{c.support}</p>
        <p className="mt-3 text-sm"><Link href={l("/support")}>Financial support for P/A Institute →</Link></p>
      </Section>
    </>
  );
}
