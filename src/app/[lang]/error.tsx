"use client";

import { useParams, usePathname } from "next/navigation";
import { PlaceError } from "@/components/sections/places/PlaceError";
import { errorCopy } from "@/data/error-copy";
import { t, toLang } from "@/lib/i18n";

/** Any uncaught error on a v6 page: the designed "could not be loaded" state inside the site's header and footer. */
export default function LangError({ error }: { error: Error & { digest?: string } }) {
  const lang = toLang(useParams<{ lang?: string }>().lang);
  return (
    <>
      {/* The page's own title was lost with it. */}
      <title>{`${errorCopy.title[lang]} · ${t(lang, "site.name")}`}</title>
      <PlaceError lang={lang} error={error} retryHref={usePathname()} />
    </>
  );
}
