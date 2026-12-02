"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { getDictionary, locales, type Locale } from "@/lib/i18n/config";

const items = [
  ["", "home"],
  ["research", "research"],
  ["publications", "publications"],
  ["books", "books"],
  ["experiments", "experiments"],
  ["systems", "systems"],
  ["essays", "essays"],
  ["about", "about"],
] as const;

export function Header({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const pathname = usePathname() || `/${locale}`;
  const rest = pathname.replace(/^\/(en|ja)(?=\/|$)/, "");
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background">
      <a href="#main" className="sr-only-focusable absolute left-2 top-2 z-50 bg-surface p-2">
        {t.skip}
      </a>
      <div className="wrap flex h-14 items-center justify-between gap-4">
        <Link href={`/${locale}`} className="flex items-center gap-3 text-foreground no-underline" aria-label="p/A — Philosophical AI, home">
          {/* eslint-disable-next-line @next/next/no-img-element -- small static logo; screen blend removes its black ground */}
          <img src="/images/pa-logo.png" alt="" width={400} height={168} className="h-5 w-auto mix-blend-screen" />
          <span className="text-sm tracking-wide">Philosophical AI</span>
        </Link>
        <nav aria-label="Primary" className="hidden lg:block">
          <ul className="flex items-center gap-5">
            {items.map(([href, key]) => {
              const active = href === "" ? rest === "" : rest === `/${href}` || rest.startsWith(`/${href}/`);
              return (
                <li key={href}>
                  <Link
                    href={href ? `/${locale}/${href}` : `/${locale}`}
                    aria-current={active ? "page" : undefined}
                    className={`text-[0.8rem] no-underline ${active ? "text-foreground underline" : "text-muted hover:text-foreground"}`}
                  >
                    {t.nav[key]}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="flex items-center gap-3">
          <nav aria-label={t.language}>
            <ul className="mono flex gap-2 text-xs">
              {locales.map((l) => (
                <li key={l}>
                  <Link
                    href={`/${l}${rest}`}
                    hrefLang={l}
                    lang={l}
                    aria-current={l === locale ? "true" : undefined}
                    className={l === locale ? "font-bold text-foreground no-underline" : "text-muted"}
                  >
                    {l.toUpperCase()}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <button
            type="button"
            className="mono border border-border px-2 py-1 text-xs lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Primary" className="border-t border-border bg-surface lg:hidden">
          <ul className="wrap py-3">
            {items.map(([href, key]) => (
              <li key={href}>
                <Link href={href ? `/${locale}/${href}` : `/${locale}`} className="block py-2 text-foreground" onClick={() => setOpen(false)}>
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
