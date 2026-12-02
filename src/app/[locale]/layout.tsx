import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import "../globals.css";
import { Header } from "@/components/navigation/Header";
import { Footer } from "@/components/layout/Footer";
import { isLocale, locales } from "@/lib/i18n/config";
import { site } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: "P/A Institute — Independent Research in Philosophy, Science, and Technology", template: "%s — P/A Institute" },
  description: "P/A Institute investigates the emergence, transformation, retention, and extinction of operational shapes across physical, biological, computational, technological, institutional, and historical configurations.",
  applicationName: "P/A Institute",
  openGraph: { siteName: "P/A Institute", type: "website", images: [{ url: "/images/hero-brain-plate.webp", width: 2000, height: 668, alt: "Engraved plate of a sagittal section of the human brain with neuron figures" }] },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#e8dccb", width: "device-width", initialScale: 1 };

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <html lang={locale}>
      <body className="min-h-screen antialiased">
        <Header locale={locale} />
        <main id="main" className="wrap" tabIndex={-1}>
          {children}
        </main>
        <Footer locale={locale} />
      </body>
    </html>
  );
}
