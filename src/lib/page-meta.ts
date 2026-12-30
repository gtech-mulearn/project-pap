import type { Metadata } from "next";
import { pageAlternates, siteUrl } from "@/lib/alternates";
import { localePath, t, type Lang } from "@/lib/i18n";

type PageMeta = {
  lang: Lang;
  /** Language-free, as lib/routes builds it. */
  path: string;
  /** Without the site's name; absent on Home. */
  title?: string;
  /** Facts the page shows, joined by describe(); worded the same for every person and party. */
  description: string;
  /** A person's portrait (a full address); the site's share picture without one. */
  photo?: string | null;
};

/** The parts that are known, as one line: "MP · Ernakulam · Since 4 Jun 2024". */
export const describe = (...parts: (string | null | undefined | false)[]) => parts.filter(Boolean).join(" · ");

/** A page's title, description, language links and the card a shared link shows (#121). */
export function pageMeta({ lang, path, title, description, photo }: PageMeta): Metadata {
  const site = t(lang, "site.name");
  return {
    title: title ? `${title} · ${site}` : site,
    description,
    alternates: pageAlternates(lang, path),
    openGraph: {
      type: "website",
      siteName: site,
      locale: `${lang}_IN`,
      url: siteUrl(localePath(lang, path)),
      title: title ?? site,
      description,
      images: photo ? [{ url: photo, alt: title }] : [{ url: siteUrl("/assets/share-card.png"), width: 1200, height: 630, alt: site }],
    },
    twitter: { card: photo ? "summary" : "summary_large_image" },
  };
}
