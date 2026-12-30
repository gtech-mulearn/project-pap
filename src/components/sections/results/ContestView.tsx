import Link from "next/link";
import { PlaceSection } from "@/components/sections/places/PlaceSection";
import { RecordShell } from "@/components/sections/records/RecordShell";
import { VerifyMark } from "@/components/ui/VerifyMark";
import { liveCopy } from "@/data/live-copy";
import { formatDate } from "@/lib/dates";
import { localePath, t, type Lang } from "@/lib/i18n";
import type { Contest } from "@/lib/results";
import { routes } from "@/lib/routes";

function SourceLink({ lang, id, of }: { lang: Lang; id: string; of: string }) {
  return (
    <Link
      href={localePath(lang, routes.record(id))}
      aria-label={`${t(lang, "records.source")}: ${of}`}
      className="inline-block py-1 text-row-meta font-normal underline underline-offset-4"
    >
      {t(lang, "records.source")}
    </Link>
  );
}

/**
 * One seat's result in one election, route /results/[contest ID] (#115): every candidate in the official order, worded
 * the same for every party. The recorded winner is marked; with none recorded the page says so (#74).
 */
export function ContestView({ lang, contest }: { lang: Lang; contest: Contest }) {
  const { seat, seatHref, election, countOn, candidates, winners, figures } = contest;
  return (
    <RecordShell
      lang={lang}
      trail={[
        { label: t(lang, "results.title"), href: localePath(lang, routes.results()) },
        ...(seatHref ? [{ label: seat[lang], href: localePath(lang, seatHref) }] : []),
        { label: election[lang] },
      ]}
      eyebrow={election[lang]}
      title={seat[lang]}
      summary={
        <span>
          {[
            contest.seatFullName[lang],
            countOn && t(lang, "results.counted", { date: formatDate(countOn, lang) }),
            winners.length === 0 && t(lang, "results.notRecorded"),
          ]
            .filter(Boolean)
            .join(" · ")}
        </span>
      }
      recordId={contest.id}
    >
      <div className="mt-8 flex flex-col gap-6 desk:mt-10 desk:flex-row desk:items-start">
        <PlaceSection tone="panel" title={t(lang, "results.candidates")} className="min-w-0 flex-1">
          <table className="w-full text-body">
            <caption className="sr-only">{`${seat[lang]}, ${election[lang]}`}</caption>
            <thead className="text-left text-row-meta">
              <tr>
                <th scope="col" className="w-px pr-3 pb-2 font-bold">
                  <span aria-hidden="true">#</span>
                  <span className="sr-only">{t(lang, "results.position")}</span>
                </th>
                <th scope="col" className="pb-2 font-bold">
                  {t(lang, "results.candidate")}
                </th>
                <th scope="col" className="pb-2 pl-3 text-right font-bold">
                  {t(lang, "results.votes")}
                </th>
              </tr>
            </thead>
            <tbody>
              {candidates.map(({ id, name, href, party, partyAwaiting, position, votes, won }) => (
                <tr key={id} className="border-t border-border/20 align-top">
                  <td className="py-2.5 pr-3">{position}</td>
                  <th scope="row" className="py-2.5 text-left font-normal wrap-anywhere">
                    <Link href={localePath(lang, href)} className="font-bold hover:underline">
                      {name[lang]}
                    </Link>
                    <span className="block text-row-meta">
                      {party[lang]}
                      {partyAwaiting && <> <VerifyMark lang={lang} /></>}
                    </span>
                    {won && (
                      <span className="block text-row-meta font-bold">
                        {liveCopy.person.won[lang]}
                        {won.awaiting && <> <VerifyMark lang={lang} /></>}{" "}
                        <SourceLink lang={lang} id={won.source} of={`${name[lang]}, ${liveCopy.person.won[lang]}`} />
                      </span>
                    )}
                  </th>
                  <td className="py-2.5 pl-3 text-right">
                    {votes ? (
                      <>
                        <span className="font-bold whitespace-nowrap">
                          {votes.count}
                          {votes.awaiting && <> <VerifyMark lang={lang} /></>}
                        </span>
                        {votes.pct !== null && <span className="block text-row-meta">{votes.pct}%</span>}
                        <SourceLink lang={lang} id={votes.source} of={`${name[lang]}, ${t(lang, "results.votes")}`} />
                      </>
                    ) : (
                      <span className="text-row-meta">{t(lang, "results.votesNotRecorded")}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </PlaceSection>
        <PlaceSection tone="panel" title={t(lang, "results.totals")} className="shrink-0 desk:w-95">
          <table className="w-full text-row-meta">
            <caption className="sr-only">{t(lang, "results.totals")}</caption>
            <tbody>
              {figures.map(({ label, value, awaiting, source }) => (
                <tr key={label.en} className="border-t border-border/20 align-baseline first:border-t-0">
                  <th scope="row" className="py-1.5 pr-3 text-left font-normal">
                    {label[lang]}
                  </th>
                  <td className="py-1.5 text-right font-bold">
                    {value[lang]}
                    {awaiting && <> <VerifyMark lang={lang} /></>}
                  </td>
                  <td className="w-px pl-3 text-right">{source && <SourceLink lang={lang} id={source} of={label[lang]} />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </PlaceSection>
      </div>
    </RecordShell>
  );
}
