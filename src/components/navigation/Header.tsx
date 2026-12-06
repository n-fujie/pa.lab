"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { getDictionary, locales, type Locale, localeHref, localePrefix } from "@/lib/i18n/config";

const items = [
  ["research", "research", []],
  ["publications", "publications", []],
  ["books", "books", []],
  ["systems", "experimentalSystems", ["experiments", "laboratory"]],
  ["review", "review", []],
  ["review/submit", "submit", []],
  ["editorial", "editorial", []],
  ["about", "about", []],
] as const;

export function Header({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const pathname = usePathname() || localeHref(locale);
  const rest = pathname.replace(/^\/(en|ja)(?=\/|$)/, "");
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-md">
      <a href="#main" className="sr-only-focusable absolute left-2 top-2 z-50 bg-surface p-2">
        {t.skip}
      </a>
      <div className="wrap flex h-14 items-center justify-between gap-6">
        <Link href={localeHref(locale)} className="flex shrink-0 items-center gap-3 text-foreground no-underline" aria-label="P/A Institute, home">
          {/* eslint-disable-next-line @next/next/no-img-element -- small static logo with a transparent ground */}
          <img src="/images/pa-logo.png" alt="" width={569} height={289} className="h-6 w-auto" />
          <span className="serif text-base tracking-wide">Institute</span>
        </Link>
        <div className="flex items-center gap-3">
          <nav aria-label={t.language}>
            <ul className="mono flex gap-2 text-xs">
              {locales.map((l) => (
                <li key={l}>
                  <Link
                    href={localeHref(l, rest)}
                    hrefLang={l}
                    lang={l}
                    aria-current={l === locale ? "true" : undefined}
                    className={`inline-flex min-h-11 min-w-8 items-center justify-center ${l === locale ? "font-bold text-foreground no-underline" : "text-muted"}`}
                  >
                    {l.toUpperCase()}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <button
            type="button"
            className="mono min-h-11 border border-border px-3 text-xs xl:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </div>
      <nav aria-label="Primary" className="hidden border-t border-border xl:block">
        <ul className="wrap flex h-10 items-center gap-6 whitespace-nowrap">
          {items.map(([href, key, also]) => {
            const hit = (h: string) => rest === `/${h}` || rest.startsWith(`/${h}/`);
            // The most specific item wins: /review/submit marks "Submit Your Research", not "Research Review".
            const active = [href, ...also].some(hit) && !items.some(([h2]) => h2 !== href && h2.startsWith(`${href}/`) && hit(h2));
            return (
              <li key={href}>
                <Link
                  href={`${localePrefix(locale)}/${href}`}
                  aria-current={active ? "page" : undefined}
                  className={`nav-mono no-underline before:mr-1.5 before:text-blue before:content-['+'] ${active ? "text-foreground" : "text-muted hover:text-foreground"}`}
                >
                  {t.nav[key]}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {open && (
        <nav id="mobile-nav" aria-label="Primary" className="border-t border-border bg-surface xl:hidden">
          <ul className="wrap py-3">
            {items.map(([href, key]) => (
              <li key={href}>
                <Link href={`${localePrefix(locale)}/${href}`} className="block py-3 text-foreground" onClick={() => setOpen(false)}>
                  {t.nav[key]}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
