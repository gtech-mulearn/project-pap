"use client";

import { usePathname } from "next/navigation";
import { SiteFooter, SiteHeader, SkipLink } from "@/components/layout";
import { MessagesProvider } from "@/components/providers";
import { PlaceError } from "@/components/sections/places/PlaceError";
import { errorCopy } from "@/data/error-copy";
import { t, toLang } from "@/lib/i18n";
import { v6FontClasses } from "./[lang]/fonts";
import "./globals.css";

/** An error in a root layout itself: replaces the whole document, so it brings its own <html>, title and site frame. */
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  const pathname = usePathname() ?? "/";
  const lang = toLang(pathname.split("/")[1]);
  return (
    <html lang={lang} className={v6FontClasses}>
      <body className="flex min-h-dvh flex-col">
        <MessagesProvider lang={lang}>
          <title>{`${errorCopy.title[lang]} · ${t(lang, "site.name")}`}</title>
          <SkipLink lang={lang} targetId="main" />
          <SiteHeader lang={lang} />
          <PlaceError lang={lang} error={error} retryHref={pathname} />
          <SiteFooter lang={lang} />
        </MessagesProvider>
      </body>
    </html>
  );
}
