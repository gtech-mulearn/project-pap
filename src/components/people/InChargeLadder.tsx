import { Glyph } from "@/components/art";
import { LadderRung } from "@/components/rows";
import { pick } from "@/lib/api/format";
import { localePath, t } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { initials } from "@/lib/text";
import { cn } from "@/lib/utils";
import { PersonAvatar } from "./PersonAvatar";
import type { InChargeLadderProps } from "./people.types";

/** The gold thread between two rungs (Figma span.thr). */
function Thread() {
  return <span aria-hidden="true" className="h-1 w-6.5 shrink-0 bg-icon-accent" />;
}

/**
 * Figma V6/In charge here ladder (558:8248): MP, this MLA, then the local bodies in the seat. On an MP's page (14):
 * this MP, then the assembly seats inside the Lok Sabha seat.
 * Scrolls sideways on a phone; every rung is reachable with Tab (accessibility README 4).
 */
export function InChargeLadder({ lang, person, className }: InChargeLadderProps) {
  const name = pick(person.name, lang) ?? "";
  const seat = pick(person.seat.name, lang) ?? "";
  // The seat page is still the v5 page, served without a language prefix (it reads the language cookie).
  const seatHref = person.seat.slug ? `/places/${person.seat.slug}` : undefined;
  const self = (
    <PersonAvatar
      tone={person.level === "mp" ? "alt" : undefined}
      photo={person.photo}
      name={name}
      fallback={initials(pick(person.name, "en") ?? "")}
    />
  );
  const mpRungs = [
    <LadderRung key="mp" current caption={t(lang, "person.lok_sabha_seat", { seat })} name={name} avatar={self} />,
    person.assemblyCount !== null && (
      <LadderRung
        key="assembly"
        caption={t(lang, "place.assembly")}
        name={t(lang, person.assemblyCount === 1 ? "person.mla_count_one" : "person.mla_count", {
          count: person.assemblyCount,
        })}
        href={seatHref}
        avatar={<PersonAvatar fallback={String(person.assemblyCount)} />}
      />
    ),
  ];
  const mlaRungs = [
    person.mp && person.lokSabha && (
      <LadderRung
        key="mp"
        caption={t(lang, "person.lok_sabha_seat", { seat: pick(person.lokSabha.name, lang) ?? "" })}
        name={pick(person.mp.name, lang) ?? ""}
        href={person.mp.slug ? localePath(lang, routes.office("mp", person.mp.slug)) : undefined}
        avatar={
          <PersonAvatar
            tone="alt"
            photo={person.mp.photo}
            name={pick(person.mp.name, lang) ?? ""}
            fallback={initials(pick(person.mp.name, "en") ?? "")}
          />
        }
      />
    ),
    <LadderRung key="mla" current caption={t(lang, "person.assembly_seat", { seat })} name={name} avatar={self} />,
    person.localBodyCount !== null && (
      <LadderRung
        key="local"
        caption={t(lang, "seat.local_bodies_2")}
        name={t(lang, "person.local_bodies_count", { count: person.localBodyCount })}
        href={seatHref}
        avatar={<PersonAvatar tone="muted" fallback={String(person.localBodyCount)} />}
      />
    ),
  ];
  const shown = (person.level === "mp" ? mpRungs : mlaRungs).filter(Boolean);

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
