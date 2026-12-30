import type { Metadata } from "next";
import { localePath, type Lang } from "@/lib/i18n";

/** The site's public address. PAP_SITE_URL replaces it when the site moves to its own domain (.env.example). */
const DEFAULT_SITE_URL = "https://project-pap.pap-demo.workers.dev";

export const siteUrl = (path: string) => new URL(path, process.env.PAP_SITE_URL || DEFAULT_SITE_URL).toString();

/** A page's canonical link and its address in each language, for the language-free `path` that lib/routes builds. */
export function pageAlternates(lang: Lang, path: string): Metadata["alternates"] {
  const url = (l: Lang) => siteUrl(localePath(l, path));
  return { canonical: url(lang), languages: { en: url("en"), ml: url("ml"), "x-default": url("en") } };
}
