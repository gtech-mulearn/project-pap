import type { Metadata } from "next";
import { getLang } from "@/lib/get-lang";
import { site } from "@/data/site";
import { notFoundCopy } from "@/data/not-found";
import NotFound from "./(v5)/not-found";
import "./(v5)/globals.css";

// Unknown URLs: the app has two root layouts ((v5) and [lang]), so Next needs this file to show a styled 404.
// It renders the old (v5) 404 page inside the old layout's <html> and stylesheet.
// shortcut: no web fonts here (next/font fails to compile in global-not-found in Next 15.5), so text uses the fallback font.

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return { title: `${notFoundCopy.pageName[lang]} | ${site.name[lang]}`, robots: { index: false } };
}

export default async function GlobalNotFound() {
  const lang = await getLang();
  return (
    <html lang={lang}>
      <body className="flex min-h-screen flex-col">
        <NotFound />
      </body>
    </html>
  );
}
