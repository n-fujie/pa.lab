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
  title: { default: "P/A Institute — Praxis / Agency", template: "%s — P/A Institute" },
  description: "P/A Institute — Praxis / Agency is an independent community for research, education, engineering, bodily practice and organizational experiment, exploring artificial intelligence, emerging technologies, human transformation, and the future of scientific inquiry: philosophical theories, computational systems, experimental methodologies, and critical investigations into the technological transformation of civilization.",
  keywords: ["artificial intelligence", "technology", "philosophy", "scientific method", "autonomous science", "neurotechnology", "computational research", "philosophy of science", "political economy of AI"],
  applicationName: "P/A Institute",
  openGraph: { siteName: "P/A Institute", type: "website", images: [{ url: "/video/xenoscience-reel.jpg", width: 1280, height: 738, alt: "P/A Institute — Praxis / Agency" }] },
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
