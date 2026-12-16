import type { SearchSuggestion } from "@/hooks/hooks.types";
import { loadSuggestions } from "@/lib/api/adapters/search";
import { v6Href } from "@/lib/district";
import { isLang } from "@/lib/i18n";

/** States 01a: rows under the Home search box. */
const SUGGESTION_LIMIT = 5;
const MAX_QUERY_LENGTH = 100;

/**
 * GET /api/search?q=k&lang=en → the first suggestions for what is typed (from the first character), in the reader's
 * language, linking to the page in that language. Server side because the PAP API sends no CORS headers.
 * 200 with [] = nothing matches; 502 = the records service failed (the box says so, never "no matches").
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const q = (params.get("q") ?? "").trim().slice(0, MAX_QUERY_LENGTH);
  const lang = params.get("lang") ?? "en";
  if (!isLang(lang) || q.length === 0) return Response.json([]);

  try {
    const results = await loadSuggestions(q);
    const rows: SearchSuggestion[] = results.slice(0, SUGGESTION_LIMIT).map((r) => ({
      title: r.title[lang],
      caption: r.caption[lang],
      href: v6Href(lang, r.href),
    }));
    return Response.json(rows);
  } catch {
    return Response.json({ error: "search_failed" }, { status: 502 });
  }
}
