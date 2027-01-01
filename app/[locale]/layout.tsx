import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { Sofia_Sans, Sofia_Sans_Condensed } from "next/font/google";
import { routing } from "@/i18n/routing";
import LenisProvider from "@/components/providers/LenisProvider";
import ThemeProvider from "@/components/providers/ThemeProvider";
import "../globals.css";

const text = Sofia_Sans({ subsets: ["latin"], variable: "--font-text", display: "swap" });
const display = Sofia_Sans_Condensed({ subsets: ["latin"], variable: "--font-display", display: "swap" });

const SITE_URL = "https://patrickendev.com";

const OG_LOCALE: Record<string, string> = {
  pt: "pt_BR",
  en: "en_US",
  es: "es_ES",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#E4E7E8" },
    { media: "(prefers-color-scheme: dark)", color: "#14233B" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "metadata" });

  const localePath = locale === routing.defaultLocale ? "/" : `/${locale}`;
  const ogLocale = OG_LOCALE[locale] ?? "pt_BR";
  const ogAlternates = routing.locales
    .filter((l) => l !== locale)
    .map((l) => OG_LOCALE[l] ?? l);

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: t("title"),
      template: "%s · Patrick Almeida",
    },
    description: t("description"),
    applicationName: "Patrick Almeida",
    authors: [{ name: "Patrick de Almeida Engela", url: "https://github.com/PatrickEN-dev" }],
    creator: "Patrick de Almeida Engela",
    publisher: "Patrick de Almeida Engela",
    category: "technology",
    alternates: {
      canonical: localePath,
      languages: Object.fromEntries(
        routing.locales.map((l) => [
          l === "pt" ? "pt-BR" : l === "en" ? "en-US" : "es-ES",
          l === routing.defaultLocale ? "/" : `/${l}`,
        ]),
      ),
    },
    openGraph: {
      type: "website",
      siteName: "Patrick Almeida",
      title: t("ogTitle"),
      description: t("ogDescription"),
      url: localePath,
      locale: ogLocale,
      alternateLocale: ogAlternates,
    },
    twitter: {
      card: "summary_large_image",
      title: t("ogTitle"),
      description: t("ogDescription"),
      creator: "@PatrickEN_dev",
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-snippet": -1,
        "max-image-preview": "large",
        "max-video-preview": -1,
      },
    },
    formatDetection: {
      telephone: true,
      email: true,
      address: false,
    },
  };
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();

  return (
    <html lang={locale} className={`${text.variable} ${display.variable}`} suppressHydrationWarning>
      <body className="font-sans bg-ground text-ink antialiased" suppressHydrationWarning>
        <NextIntlClientProvider messages={{ ui: messages.ui ?? {} }} locale={locale}>
          <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
            <LenisProvider>{children}</LenisProvider>
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
