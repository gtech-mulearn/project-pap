import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/alternates";

/** Reads PAP_SITE_URL when asked, not when built. */
export const dynamic = "force-dynamic";

/** Nothing is disallowed: a crawler must open a page to see its noindex (search, the console, every test site: #122). */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: siteUrl("/sitemap.xml") };
}
