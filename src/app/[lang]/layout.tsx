import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { ReloadLoadingScreen } from "@/components/api/LoadingScreen";
import { CursorTrail } from "@/components/effects";
import { SiteFooter, SiteHeader, SkipLink } from "@/components/layout";
import { OfflineReading } from "@/components/offline";
import { QueryProvider } from "@/components/providers";
import { Toaster } from "@/components/ui";
import { LANGS, isLang, t } from "@/lib/i18n";
import "../globals.css";
import { v6FontClasses } from "./fonts";

export const dynamicParams = false;

export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  return { title: t(lang, "site.name"), description: t(lang, "home.lead") };
}

export default async function LangLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();

  return (
    <html lang={lang} className={v6FontClasses}>
      <body className="flex min-h-dvh flex-col">
        <ReloadLoadingScreen />
        <SkipLink lang={lang} targetId="main" />
        <SiteHeader lang={lang} />
        <Suspense fallback={null}>
          <OfflineReading lang={lang} />
        </Suspense>
        <QueryProvider>{children}</QueryProvider>
        <SiteFooter lang={lang} />
        <CursorTrail />
        <Toaster position="bottom-center" />
      </body>
    </html>
  );
}
