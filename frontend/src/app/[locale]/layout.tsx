import { ReactNode } from "react";
import type { Metadata } from "next";
import { getMessages, unstable_setRequestLocale } from "next-intl/server";
import { NextIntlClientProvider } from "next-intl";
import { locales } from "@/i18n/config";
import { NavBar } from "@/components/layout/NavBar";
import { Providers } from "../providers";
import "../globals.css";

const META: Record<string, { title: string; description: string }> = {
  fr: {
    title: "Assistant d'orientation",
    description: "Assistant d'orientation pour étudiants : filières, programmes et conseils.",
  },
  ar: {
    title: "مساعد التوجيه",
    description: "مساعد التوجيه للطلبة: المسالك والبرامج والنصائح.",
  },
  en: {
    title: "Orientation Assistant",
    description: "Orientation assistant for students: programs, comparisons and guidance.",
  },
};

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params: { locale },
}: {
  params: { locale: string };
}): Promise<Metadata> {
  return META[locale] ?? META.fr;
}

export default async function LocaleLayout({
  children,
  params: { locale },
}: {
  children: ReactNode;
  params: { locale: string };
}) {
  unstable_setRequestLocale(locale);
  const messages = await getMessages();
  const isRtl = locale === "ar";

  return (
    <html lang={locale} dir={isRtl ? "rtl" : "ltr"}>
      <body className="min-h-screen flex flex-col font-sans bg-surface-50 dark:bg-surface-950">
        <NextIntlClientProvider messages={messages} locale={locale}>
          <Providers>
            <NavBar />
            <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
              {children}
            </main>
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}