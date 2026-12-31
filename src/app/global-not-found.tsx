import type { Metadata } from "next";
import { SiteFooter, SiteHeader, SkipLink } from "@/components/layout";
import { NotFoundView } from "@/components/not-found/NotFoundView";
import { MessagesProvider } from "@/components/providers";
import { notFoundCopy } from "@/data/not-found";
import { site } from "@/data/site";
import { getLang } from "@/lib/get-lang";
import { v6FontClasses } from "./[lang]/fonts";
import "./globals.css";

// Unknown URLs: the app has two root layouts (admin and [lang]), so Next needs this file to show a styled 404.
// It renders the v6 404 inside the v6 layout's <html>, fonts, stylesheet, header and footer.

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return { title: `${notFoundCopy.pageName[lang]} | ${site.name[lang]}`, robots: { index: false } };
}

export default async function GlobalNotFound() {
  const lang = await getLang();
  return (
    <html lang={lang} className={v6FontClasses}>
      <body className="flex min-h-dvh flex-col">
        <MessagesProvider lang={lang}>
          <SkipLink lang={lang} targetId="main" />
          <SiteHeader lang={lang} />
          <NotFoundView lang={lang} />
          <SiteFooter lang={lang} />
        </MessagesProvider>
      </body>
    </html>
  );
}
