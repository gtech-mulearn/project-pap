import Link from "next/link";
import { LinkRows } from "@/components/sections/places/LinkRows";
import { PlaceSection } from "@/components/sections/places/PlaceSection";
import { RecordShell } from "@/components/sections/records/RecordShell";
import { VerifyMark } from "@/components/ui/VerifyMark";
import { liveCopy } from "@/data/live-copy";
import type { LivePerson } from "@/lib/api/adapters/person";
import { v6Href } from "@/lib/district";
import { localePath, t, type Lang } from "@/lib/i18n";
import { routes } from "@/lib/routes";

/**
 * The v6 page of someone with no office page of their own (a former representative, a candidate), at
 * /candidate/pap-person:…. Figma has no frame for it (People covers office holders: 13 to 15c), so it is the V6
 * record frame (RecordShell) around what the API has for them: past offices, elections, the declaration and the
 * name's source record. Only slots with data are drawn.
 */
export function CandidateView({ lang, person }: { lang: Lang; person: LivePerson }) {
  const offices = person.offices.flatMap((o) => (o.href ? [{ ...o, href: o.href }] : []));
  const elections = person.elections.flatMap((e) => (e.href ? [{ ...e, icon: "ballot" as const, href: e.href }] : []));
  const links = [
    { href: routes.personDeclaration(person.id), label: liveCopy.person.declarationLink },
    { href: routes.manifesto(person.id), label: liveCopy.person.manifestoLink },
    ...(person.nameSource ? [{ href: routes.record(person.nameSource), label: liveCopy.person.nameSource }] : []),
  ];
  return (
    <RecordShell
      lang={lang}
      trail={[
        { label: t(lang, "district.kerala"), href: localePath(lang, "/") },
        ...person.parents.map((p) => ({ label: p.name[lang], href: v6Href(lang, p.href) })),
        { label: person.name[lang] },
      ]}
      chain={person.chain.length > 0 ? person.chain : undefined}
      changesId={person.id}
      eyebrow={person.eyebrow[lang]}
      title={person.name[lang]}
      titleAwaiting={person.nameAwaiting}
      summary={
        <>
          {[...new Set([person.role[lang], person.term[lang]].filter(Boolean))].join(" · ")}
          {person.termAwaiting && <VerifyMark lang={lang} />}
        </>
      }
    >
      <div className="mt-8 flex flex-col gap-10 desk:mt-10">
        {offices.length > 0 && (
          <PlaceSection title={liveCopy.person.offices[lang]}>
            <LinkRows lang={lang} rows={offices} />
          </PlaceSection>
        )}
        {elections.length > 0 && (
          <PlaceSection title={liveCopy.person.elections[lang]}>
            <LinkRows lang={lang} rows={elections} />
          </PlaceSection>
        )}
        <PlaceSection title={liveCopy.person.profile[lang]}>
          <p className="text-note text-muted-foreground">{person.declaration[lang]}</p>
          <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={localePath(lang, l.href)} className="text-button text-emphasis hover:underline">
                  {l.label[lang]}
                </Link>
              </li>
            ))}
          </ul>
        </PlaceSection>
      </div>
    </RecordShell>
  );
}
