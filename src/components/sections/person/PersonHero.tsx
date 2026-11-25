import { parties, type PartyId } from "@/data/parties";
import { PartyChip } from "@/components/ui/PartyChip";
import { Pill } from "@/components/ui/Pill";

type PersonHeroProps = {
  initials: string;
  party: PartyId;
  eyebrow: string;
  name: string;
  role: string;
  term: string;
  contact: { label: string; value: string }[];
  contactNote: string;
};

/**
 * Figma "Slot · Person" (08): white card, cream border, r 16, no shadow.
 * Desktop: row, p 24, gap 24, avatar 104 px (5 px party ring), Display name.
 * Phone: stacked, p 16, gap 16, avatar 72 px (4 px ring), H2 name.
 * The avatar shows the office ("ML") on the inverse disc, as in the chain, until an openly licensed photo exists.
 */
export function PersonHero({ initials, party, eyebrow, name, role, term, contact, contactNote }: PersonHeroProps) {
  return (
    <section className="flex w-full flex-col items-start gap-4 overflow-hidden rounded-md border border-cream-500 bg-surface p-4 desktop:flex-row desktop:items-center desktop:gap-6 desktop:p-6">
      <span
        aria-hidden
        className="font-latin flex size-[72px] shrink-0 items-center justify-center overflow-hidden rounded-pill border-4 bg-inverse text-[30px] leading-9 font-extrabold tracking-[-0.6px] whitespace-nowrap text-on-inverse desktop:size-[104px] desktop:border-5"
        style={{ borderColor: parties[party].colour }}
      >
        {initials}
      </span>

      <div className="flex w-full min-w-px flex-col items-start gap-2 overflow-hidden [overflow-wrap:break-word] desktop:flex-1">
        <p className="t-label w-full text-label">{eyebrow}</p>
        <h1 className="t-h2 desktop:t-display w-full text-ink">{name}</h1>
        <p className="t-body w-full text-body">{role}</p>
        <div className="flex w-full flex-wrap content-start items-start gap-2">
          <PartyChip party={party} />
          <Pill>{term}</Pill>
        </div>
        {/* Contact: Figma shows the published values in the link colour, but they are not links (no go:).
            Phone: one per line, as in the 390 frames (Figma needs 325 px of 324 for one line; Chrome's narrower text
            would fit it and lose 24 px). Desktop: one wrapping row, gap 4 × 16. */}
        <dl className="flex w-full flex-col content-start items-start gap-x-4 gap-y-1 whitespace-nowrap desktop:flex-row desktop:flex-wrap">
          {contact.map((c) => (
            <div key={c.label} className="flex shrink-0 items-start gap-2">
              <dt className="t-caption text-muted">{c.label}</dt>
              <dd className="t-strong text-label">{c.value}</dd>
            </div>
          ))}
        </dl>
        <p className="t-caption w-full text-muted">{contactNote}</p>
      </div>
    </section>
  );
}
