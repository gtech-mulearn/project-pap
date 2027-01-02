import Link from "next/link";
import { PersonRow } from "@/components/sections/places/PersonRow";
import { PlaceSection } from "@/components/cards/PlaceSection";
import { VerifyMark } from "@/components/ui/VerifyMark";
import { formatDate } from "@/lib/dates";
import { localePath, t, type Lang } from "@/lib/i18n";
import type { PartyLinkRow, PartyPage } from "@/lib/party/page";
import { routes } from "@/lib/routes";
import { textLang } from "@/lib/text";
import { RecordShell } from "./RecordShell";

function dates(lang: Lang, row: PartyLinkRow): string | null {
  const from = row.from && formatDate(row.from, lang);
  const to = row.to && formatDate(row.to, lang);
  if (from && to) return t(lang, "party.from_to", { from, to });
  return from ? t(lang, "party.since", { from }) : null;
}

// A name the API holds in one language only (UDF's manifesto titles are Malayalam) still shows.
const pickName = (name: Partial<Record<Lang, string>>, lang: Lang) => name[lang] ?? name.en ?? name.ml ?? "";

/**
 * The party or front page, route /party/[slug], from GET /parties/{id}: its fronts (a party) or member parties (a
 * front) with their dates, the seats it holds now, who holds them, and the manifestos it issued. The same page for
 * every party and front; lists are alphabetical, never ranked (rule 9).
 */
export function PartyView({ lang, party }: { lang: Lang; party: PartyPage }) {
  const title = pickName(party.name, lang);
  const isFront = party.kind === "front";
  const none = <p className="text-note text-muted-foreground">{t(lang, "party.none")}</p>;

  return (
    <RecordShell
      lang={lang}
      trail={[{ label: t(lang, "records.home"), href: localePath(lang, "/") }, { label: party.short }]}
      eyebrow={t(lang, isFront ? "party.eyebrow_front" : "party.eyebrow_party")}
      title={title}
      titleAwaiting={party.nameAwaiting}
      summary={title !== party.short ? t(lang, "party.short_name", { short: party.short }) : undefined}
      recordId={party.id}
      changesId={party.id}
    >
      <div className="mt-8 flex flex-col gap-3 desk:mt-10">
        <PlaceSection tone="panel" title={t(lang, isFront ? "party.members" : "party.fronts")}>
          <p className="mb-3 text-row-meta text-muted-foreground">{t(lang, isFront ? "party.members_note" : "party.fronts_note")}</p>
          {party.links.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {party.links.map((row) => {
                const when = dates(lang, row);
                const label = (
                  <>
                    <span className="text-row-title">{row.short}</span>
                    {pickName(row.name, lang) !== row.short && (
                      <span className="text-row-meta text-muted-foreground"> · {pickName(row.name, lang)}</span>
                    )}
                  </>
                );
                return (
                  <li key={`${row.short}-${row.from}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-line bg-card px-3.5 py-3">
                    {row.slug ? (
                      <Link href={localePath(lang, routes.party(row.slug))} className="underline-offset-4 hover:underline">
                        {label}
                      </Link>
                    ) : (
                      <span>{label}</span>
                    )}
                    <span className="text-row-meta text-muted-foreground">
                      {t(lang, row.current ? "party.now" : "party.earlier")}
                      {when && ` · ${when}`}
                    </span>
                    {row.awaiting && <VerifyMark lang={lang} />}
                  </li>
                );
              })}
            </ul>
          ) : (
            none
          )}
        </PlaceSection>

        <PlaceSection tone="panel" title={t(lang, "party.seats")}>
          {isFront && <p className="mb-3 text-row-meta text-muted-foreground">{t(lang, "party.seats_front_note")}</p>}
          {party.seats.length > 0 ? (
            <ul className="flex flex-wrap gap-2">
              {party.seats.map(({ level, count }) => (
                <li key={level} className="min-w-31 rounded-md border border-line bg-card px-2.5 py-2.5">
                  <span className="block text-caption text-muted-foreground">{t(lang, `party.seat_${level}`)}</span>
                  <span className="text-row-title">{count.toLocaleString("en-IN")}</span>
                </li>
              ))}
            </ul>
          ) : (
            none
          )}
        </PlaceSection>

        <PlaceSection tone="panel" title={t(lang, "party.people")}>
          <p className="mb-3 text-row-meta text-muted-foreground">{t(lang, "party.people_note")}</p>
          {party.people.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {party.people.map((person) => (
                <li key={person.href}>
                  <PersonRow lang={lang} person={person} />
                </li>
              ))}
            </ul>
          ) : (
            none
          )}
        </PlaceSection>

        <PlaceSection tone="panel" title={t(lang, "party.manifestos")}>
          {party.manifestos.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {party.manifestos.map((m) => (
                <li key={m.id} className="rounded-md border border-line bg-card px-3.5 py-3">
                  <span lang={textLang(pickName(m.title, lang), lang)} className="text-row-title">
                    {pickName(m.title, lang)}
                    {m.titleAwaiting && <> <VerifyMark lang={lang} /></>}
                  </span>
                  <span className="block text-row-meta text-muted-foreground">
                    {[
                      m.election && pickName(m.election, lang),
                      t(lang, "party.manifesto_promises", { count: m.promiseCount.toLocaleString("en-IN") }),
                      m.issued && t(lang, "party.manifesto_issued", { date: formatDate(m.issued, lang) }),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                  {m.source && (
                    <Link href={localePath(lang, routes.record(m.source))} className="mt-1 inline-block py-1 text-row-meta underline underline-offset-4">
                      {t(lang, "records.source")}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            none
          )}
        </PlaceSection>
      </div>
    </RecordShell>
  );
}
