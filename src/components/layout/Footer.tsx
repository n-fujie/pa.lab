import Link from "next/link";
import { getDictionary, type Locale, localeHref } from "@/lib/i18n/config";
import { site } from "@/lib/site";
import { identity } from "@/data/programmes";

export function Footer({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const l = (p: string) => localeHref(locale, p);
  return (
    <footer className="mt-24 border-t border-border">
      <div className="wrap grid gap-8 py-10 text-sm md:grid-cols-4">
        <div className="md:col-span-2">
          <p className="serif mb-1 text-lg">P/A Institute — {identity.expansion}</p>
          <p className="max-w-[48ch] text-muted">{locale === "ja" ? identity.taglineJa : identity.tagline}</p>
          <p className="mt-2 max-w-[48ch] text-muted">
            {locale === "ja" ? identity.founderRoleJa : identity.founderRole}: <span lang="en">{identity.person}</span>
          </p>
          <p className="mt-3 max-w-[48ch] text-xs text-muted">{t.footerNote}</p>
        </div>
        <nav aria-label={locale === "ja" ? "その他のページ" : "More pages"}>
          <p className="eyebrow mb-2">{locale === "ja" ? "その他のページ" : "More pages"}</p>
          <ul className="space-y-1">
            <li><Link href={l("/community")}>{t.nav.community}</Link></li>
            <li><Link href={l("/join")}>{t.nav.join}</Link></li>
            <li><Link href={l("/research-map")}>{t.nav.researchMap}</Link></li>
            <li><Link href={l("/experiments")}>{t.nav.experiments}</Link></li>
            <li><Link href={l("/essays")}>{t.nav.essays}</Link></li>
            <li><Link href={l("/projects")}>{t.nav.projects}</Link></li>
            <li><Link href={l("/laboratory")}>{t.nav.laboratory}</Link></li>
            <li><Link href={l("/methods")}>{t.nav.methods}</Link></li>
            <li><Link href={l("/research-history")}>{t.nav.history}</Link></li>
            <li><Link href={l("/institute")}>{t.nav.institute}</Link></li>
            <li><Link href={l("/contact")}>{t.nav.contact}</Link></li>
            <li><Link href={l("/review")}>{t.nav.review}</Link></li>
            <li><Link href={l("/review/submit")}>{t.nav.submit}</Link></li>
            <li><Link href={l("/systems")}>{t.nav.experimentalSystems}</Link></li>
            <li><Link href={l("/capital")}>{locale === "ja" ? "資本論" : "Capital, Volume I"}</Link></li>
            <li><Link href={l("/editorial")}>{t.nav.editorial}</Link></li>
            <li><Link href={l("/infrastructure")}>{locale === "ja" ? "研究基盤" : "Infrastructure"}</Link></li>
            <li><Link href={l("/support")}>{t.nav.support}</Link></li>
            <li><Link href={l("/policies")}>{t.nav.policies}</Link></li>
          </ul>
        </nav>
        <ul className="space-y-1">
          <li><a href={site.orcid} rel="noopener noreferrer">ORCID ↗</a></li>
          <li><a href={site.philpapers} rel="noopener noreferrer">PhilPapers ↗</a></li>
          <li><a href={site.github} rel="noopener noreferrer">GitHub ↗</a></li>
          <li><a href={site.personalUrl} rel="noopener">{t.personalSite} ↗</a></li>
          <li><a href="https://cscs.painstitute.io/" rel="noopener">CSCS ↗</a></li>
          <li><a href={site.archiveUrl} rel="noopener">{t.archive} ↗</a></li>
          {site.social.map((s) => (
            <li key={s.url}><a href={s.url} rel="noopener noreferrer">{s.label} ↗</a></li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
