import Link from "next/link";
import type { Lang } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { personCopy, type Person } from "@/data/people";
import { Block } from "@/components/ui/Block";
import { DeclarationTile } from "@/components/ui/DeclarationTile";
import { Fact } from "@/components/ui/Fact";

/**
 * Figma "Slot · Profile" (08–12): Block with a "Full declaration ›" head link (go:13),
 * three declaration tiles (desktop: side by side, top-aligned; phone: stacked, gap 12),
 * facts (gap 12 × 24 desktop, 12 × 16 phone) and the source caption (go:20).
 */
export function ProfileBlock({ lang, person }: { lang: Lang; person: Person }) {
  const { profile } = person;
  return (
    <Block
      title={personCopy.profileTitle[lang]}
      action={{ label: personCopy.fullDeclaration[lang], href: routes.personDeclaration(person.slug) }}
    >
      <div className="flex w-full flex-col items-start gap-3 desktop:flex-row">
        {profile.declaration.map((d) => (
          <DeclarationTile
            key={d.id}
            label={d.label[lang]}
            value={d.value[lang]}
            caption={d.caption[lang]}
            className="w-full desktop:w-auto desktop:min-w-px desktop:flex-1"
          />
        ))}
      </div>
      <div className="flex w-full flex-wrap content-start items-start gap-x-4 gap-y-3 desktop:gap-x-6">
        {profile.facts.map((f) => (
          <Fact key={f.id} label={f.label[lang]} value={f.value[lang]} />
        ))}
      </div>
      <Link
        href={profile.source.href}
        className="t-caption w-full text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label"
      >
        {profile.source.label[lang]}
      </Link>
    </Block>
  );
}
