import type { PartyRef } from "@/data/parties";
import type { Lang } from "@/lib/i18n";
import { PartyChip } from "@/components/ui/PartyChip";
import { Pill } from "@/components/ui/Pill";
import { AvatarPhoto } from "@/components/ui/AvatarPhoto";

type PersonHeroProps = {
  lang: Lang;
  initials: string;
  party: PartyRef;
  eyebrow: string;
  name: string;
  role: string;
  term: string;
  /** Portrait URL (API `person.photo`). Without one, or if it fails to load, the initials show. */
  photo?: string | null;
  /** Labels of the photo's zoom button and dialog; with them, clicking the photo opens it larger (API people only). */
  photoLabels?: { open: string; close: string };
  /** Published contact details. API people have none (the API never shows phone numbers or e-mail): slot hidden. */
  contact?: { label: string; value: string }[];
  contactNote?: string;
};

/**
 * Figma "Slot · Person" (08): white card, cream border, r 16, no shadow.
 * Desktop: row, p 24, gap 24, avatar 104 px (5 px party ring), Display name.
 * Phone: stacked, p 16, gap 16, avatar 72 px (4 px ring), H2 name.
 * The avatar shows the office ("ML") on the inverse disc, as in the chain; the API's portrait covers it inside the
 * same ring when there is one.
 */
export function PersonHero({ lang, initials, party, eyebrow, name, role, term, photo, photoLabels, contact, contactNote }: PersonHeroProps) {
  return (
    <section className="flex w-full flex-col items-start gap-4 overflow-hidden rounded-md border border-border bg-surface p-4 desktop:flex-row desktop:items-center desktop:gap-6 desktop:p-6">
      {/* Only the initials are hidden from screen readers, so the photo's zoom button stays reachable */}
      <span
        className="font-latin relative flex size-[72px] shrink-0 items-center justify-center overflow-hidden rounded-pill border-4 border-party-ind bg-inverse text-[30px] leading-9 font-extrabold tracking-[-0.6px] whitespace-nowrap text-on-inverse desktop:size-[104px] desktop:border-5"
      >
        <span aria-hidden>{initials}</span>
        {photo && <AvatarPhoto src={photo} zoom={photoLabels} />}
      </span>

      <div className="flex w-full min-w-px flex-col items-start gap-2 overflow-hidden [overflow-wrap:break-word] desktop:flex-1">
        <p className="t-label w-full text-label">{eyebrow}</p>
        <h1 className="t-h2 desktop:t-display w-full text-ink">{name}</h1>
        <p className="t-body w-full text-body">{role}</p>
        <div className="flex w-full flex-wrap content-start items-start gap-2">
          <PartyChip lang={lang} party={party} />
          <Pill>{term}</Pill>
        </div>
        {/* Contact: Figma shows the published values in the link colour, but they are not links (no go:).
            Phone: one per line, as in the 390 frames (Figma needs 325 px of 324 for one line; Chrome's narrower text
            would fit it and lose 24 px). Desktop: one wrapping row, gap 4 × 16. */}
        {contact && contact.length > 0 && (
          <dl className="flex w-full flex-col content-start items-start gap-x-4 gap-y-1 whitespace-nowrap desktop:flex-row desktop:flex-wrap">
            {contact.map((c) => (
              <div key={c.label} className="flex shrink-0 items-start gap-2">
                <dt className="t-caption text-muted-foreground">{c.label}</dt>
                <dd className="t-strong text-label">{c.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {contactNote && <p className="t-caption w-full text-muted-foreground">{contactNote}</p>}
      </div>
    </section>
  );
}
