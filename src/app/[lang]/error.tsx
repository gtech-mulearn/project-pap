"use client";

import { useParams, usePathname } from "next/navigation";
import { PlaceError } from "@/components/sections/places/PlaceError";
import { toLang } from "@/lib/i18n";

/** Any uncaught error on a v6 page: the designed "could not be loaded" state inside the site's header and footer. */
export default function LangError({ error }: { error: Error & { digest?: string } }) {
  const lang = toLang(useParams<{ lang?: string }>().lang);
  return <PlaceError lang={lang} error={error} retryHref={usePathname()} />;
}
