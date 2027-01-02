import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ReloadLoadingScreen } from "@/components/api/LoadingScreen";
import { CursorTrail } from "@/components/effects";
import { SiteFooter, SiteHeader, SkipLink } from "@/components/layout";
import { OfflineReading } from "@/components/offline";
import { MessagesProvider } from "@/components/providers";
import { Toasts } from "@/components/toasts";
import { LANGS, isLang, t } from "@/lib/i18n";
import "../globals.css";
import { v6FontClasses } from "./fonts";

export const dynamicParams = false;

export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  return { title: t(lang, "site.name"), description: t(lang, "home.lead") };
}

export default async function LangLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();

  return (
    <html lang={lang} className={v6FontClasses}>
      <body className="flex min-h-dvh flex-col">
        <MessagesProvider lang={lang}>
          <ReloadLoadingScreen />
          <SkipLink lang={lang} targetId="main" />
          <SiteHeader lang={lang} />
          <Suspense fallback={null}>
            <OfflineReading lang={lang} />
          </Suspense>
          {children}
          <SiteFooter lang={lang} />
          <CursorTrail />
          <Toasts />
        </MessagesProvider>
      </body>
    </html>
  );
}
