import { knownTerms, searchCopy, searchIndex, type SearchRecord } from "@/data/search";
import type { Lang } from "@/lib/i18n";

function normalize(text: string) {
  return text.normalize("NFC").toLowerCase().replace(/[“”"'.,]/g, " ").replace(/\s+/g, " ").trim();
}

/** Every word of the query must appear in the record's text (either language) or keywords. */
export function searchRecords(query: string): SearchRecord[] {
  const q = normalize(query);
  if (!q) return [];
  const words = q.split(" ");
  return searchIndex.filter((r) => {
    const haystack = normalize(
      [r.title.en, r.title.ml, r.caption.en, r.caption.ml, r.label.en, r.label.ml, ...r.keywords].join(" "),
    );
    return words.every((w) => haystack.includes(w));
  });
}

/** The query as shown in the title: a known place name in the reader's language, else as typed. */
export function displayQuery(query: string, lang: Lang) {
  const q = normalize(query);
  const term = knownTerms.find((t) => t.spellings.includes(q));
  return term ? term.name[lang] : query.trim();
}

function count(n: number, noun: keyof typeof searchCopy.nouns, lang: Lang) {
  const [one, many] = searchCopy.nouns[noun][lang];
  return `${n} ${n === 1 ? one : many}`;
}

/** "6 results: 2 people, 3 places, 1 project" — empty kinds are left out. */
export function summary(results: SearchRecord[], lang: Lang) {
  const total = count(results.length, "result", lang);
  const parts = (["person", "place", "project", "source"] as const)
    .map((kind) => [kind, results.filter((r) => r.kind === kind).length] as const)
    .filter(([, n]) => n > 0)
    .map(([kind, n]) => count(n, kind, lang));
  return parts.length ? `${total}: ${parts.join(", ")}` : total;
}
