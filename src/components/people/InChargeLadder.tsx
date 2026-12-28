import { Glyph } from "@/components/art";
import { LadderRung } from "@/components/rows";
import { pick } from "@/lib/api/format";
import type { LangMap } from "@/lib/api/types";
import { localePath, t, type Lang } from "@/lib/i18n";
import type { PersonLink } from "@/lib/person";
import { isLocalHead, localBodyCaption } from "@/lib/person/office";
import { routes } from "@/lib/routes";
import { initials } from "@/lib/text";
import { cn } from "@/lib/utils";
import { OFFICE_TONE } from "./avatar.variants";
import { PersonAvatar } from "./PersonAvatar";
import type { InChargeLadderProps } from "./people.types";

/** The gold thread between two rungs (Figma span.thr). */
function Thread() {
  return <span aria-hidden="true" className="h-1 w-6.5 shrink-0 bg-icon-accent" />;
}

/** The ladder's MP rung, above an MLA or a local body head. */
function mpRung(lang: Lang, mp: PersonLink, lokSabha: LangMap) {
  const name = pick(mp.name, lang) ?? "";
  return (
    <LadderRung
      key="mp"
      caption={t(lang, "person.lok_sabha_seat", { seat: pick(lokSabha, lang) ?? "" })}
      name={name}
      href={mp.slug ? localePath(lang, routes.office("mp", mp.slug)) : undefined}
      avatar={<PersonAvatar tone="alt" photo={mp.photo} name={name} fallback={initials(pick(mp.name, "en") ?? "")} />}
    />
  );
}

/** The MP ladder's MLA count: "7 MLAs", or "1 MLA on record · 6 seats not added yet" while some seats have none. */
function mlaCountText(lang: Lang, mlas: number, seats: number) {
  if (mlas === 0) return t(lang, "person.mlas_not_added");
  const missing = seats - mlas;
  if (missing <= 0) return t(lang, mlas === 1 ? "person.mla_count_one" : "person.mla_count", { count: mlas });
  return [
    t(lang, mlas === 1 ? "person.mlas_on_record_one" : "person.mlas_on_record", { count: mlas }),
    t(lang, missing === 1 ? "person.seats_not_added_one" : "person.seats_not_added", { count: missing }),
  ].join(" · ");
}

/**
 * Figma V6/In charge here ladder (558:8248): MP, this MLA, then the local bodies in the seat. On an MP's page (14):
 * this MP, then the assembly seats inside the Lok Sabha seat. On a local body head's (15, 15a, 15c): the MP, the MLA
 * when the local body lies in one assembly seat, this head, then the wards. On a ward member's (15b): the MP, the MLA,
 * the head of the local body, then this member.
 * Scrolls sideways on a phone; every rung is reachable with Tab (accessibility README 4).
 */
export function InChargeLadder({ lang, person, className }: InChargeLadderProps) {
  const name = pick(person.name, lang) ?? "";
  const seat = pick(person.seat.name, lang) ?? "";
  const seatHref = person.seat.slug ? localePath(lang, `/place/${person.seat.slug}`) : undefined;
  // This person's own rung links to this page too, so it stays clickable like the others.
  const selfHref = localePath(lang, routes.office(person.level, person.slug));
  const self = (
    <PersonAvatar
      tone={OFFICE_TONE[person.level]}
      photo={person.photo}
      name={name}
      fallback={initials(pick(person.name, "en") ?? "")}
    />
  );
  const mpRungs = [
    <LadderRung key="mp" current href={selfHref} caption={t(lang, "person.lok_sabha_seat", { seat })} name={name} avatar={self} />,
    person.assemblyCount !== null && person.mlaCount !== null && (
      <LadderRung
        key="assembly"
        caption={t(lang, "place.assembly")}
        name={mlaCountText(lang, person.mlaCount, person.assemblyCount)}
        href={seatHref}
        avatar={<PersonAvatar fallback={person.mlaCount === 0 ? "—" : String(person.mlaCount)} />}
      />
    ),
  ];
  const mlaRungs = [
    person.mp && person.lokSabha && mpRung(lang, person.mp, person.lokSabha.name),
    <LadderRung key="mla" current href={selfHref} caption={t(lang, "person.assembly_seat", { seat })} name={name} avatar={self} />,
    person.localBodyCount !== null && (
      <LadderRung
        key="local"
        caption={t(lang, "seat.local_bodies_2")}
        name={
          person.localBodiesAdded
            ? t(lang, "person.local_bodies_count", { count: person.localBodyCount })
            : t(lang, "person.local_bodies_not_added")
        }
        href={seatHref}
        avatar={<PersonAvatar tone="muted" fallback={person.localBodiesAdded ? String(person.localBodyCount) : "—"} />}
      />
    ),
  ];
  const { mla, head, wardCount } = person;
  // A panchayat's ward members are "members"; a corporation's or municipality's, "councillors".
  const wardKey = person.level === "president" ? "person.member_count" : "person.councillor_count";
  const localRungs = [
    person.mp && person.lokSabha && mpRung(lang, person.mp, person.lokSabha.name),
    mla && (
      <LadderRung
        key="mla"
        caption={t(lang, "person.assembly_seat", { seat: pick(mla.seat.name, lang) ?? "" })}
        name={pick(mla.name, lang) ?? ""}
        href={mla.slug ? localePath(lang, routes.office("mla", mla.slug)) : undefined}
        avatar={
          <PersonAvatar photo={mla.photo} name={pick(mla.name, lang) ?? ""} fallback={initials(pick(mla.name, "en") ?? "")} />
        }
      />
    ),
    // A ward member's ladder climbs through the head of their local body to them (Figma 15b).
    head && (
      <LadderRung
        key="head"
        caption={localBodyCaption(lang, head.level, seat)}
        name={pick(head.name, lang) ?? ""}
        href={head.slug ? localePath(lang, routes.office(head.level, head.slug)) : undefined}
        avatar={
          <PersonAvatar
            tone={OFFICE_TONE[head.level]}
            photo={head.photo}
            name={pick(head.name, lang) ?? ""}
            fallback={initials(pick(head.name, "en") ?? "")}
          />
        }
      />
    ),
    <LadderRung
      key="self"
      current
      href={selfHref}
      caption={
        isLocalHead(person.level) ? localBodyCaption(lang, person.level, seat) : t(lang, "person.ward_rung", { ward: person.ward ?? "" })
      }
      name={name}
      avatar={self}
    />,
    wardCount !== null && (
      <LadderRung
        key="wards"
        caption={t(lang, "place.wards")}
        name={t(lang, wardCount === 1 ? `${wardKey}_one` : wardKey, { count: wardCount })}
        href={person.seat.slug ? localePath(lang, `/place/${person.seat.slug}`) : undefined}
        avatar={<PersonAvatar tone="muted" fallback={String(wardCount)} />}
      />
    ),
  ];
  const shown = (person.level === "mp" ? mpRungs : person.level === "mla" ? mlaRungs : localRungs).filter(Boolean);

  return (
    <section aria-labelledby="in-charge" className={cn("flex flex-col gap-2.5", className)}>
      <p id="in-charge" className="flex items-center gap-2 text-caps-label text-muted-foreground uppercase">
        <Glyph name="kathakali" size={30} className="-mt-1.5" />
        {t(lang, "common.in_charge_here")}
      </p>
      <ol className="-mx-5 flex items-center overflow-x-auto px-5 py-1 desk:mx-0 desk:overflow-visible desk:px-0">
        {shown.map((rung, i) => (
          <li key={i} className="flex shrink-0 items-center">
            {i > 0 && <Thread />}
            {rung}
          </li>
        ))}
      </ol>
    </section>
  );
}
