import type { Metadata } from "next";
import { Anek_Latin, Anek_Malayalam } from "next/font/google";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { CursorTrail } from "@/components/effects";
import { SiteFooter, SiteHeader, SkipLink } from "@/components/layout";
import { QueryProvider } from "@/components/providers";
import { LANGS, isLang, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import "../globals.css";

const anekLatin = Anek_Latin({
  subsets: ["latin"],
  weight: ["400", "700", "800"],
  variable: "--font-anek-latin",
  display: "swap",
});

const anekMalayalam = Anek_Malayalam({
  subsets: ["malayalam"],
  weight: ["400", "700", "800"],
  variable: "--font-anek-malayalam",
  display: "swap",
});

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
    <html lang={lang} className={cn(anekLatin.variable, anekMalayalam.variable)}>
      <body className="flex min-h-dvh flex-col">
        <SkipLink lang={lang} targetId="main" />
        <SiteHeader lang={lang} />
        <QueryProvider>{children}</QueryProvider>
        <SiteFooter lang={lang} />
        <CursorTrail />
      </body>
    </html>
  );
}
