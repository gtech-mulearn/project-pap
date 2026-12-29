import { partyText, type PartyRef } from "@/data/parties";
import { t, type Lang } from "@/lib/i18n";

/** The text of a party chip. "IND" is read out (and as a tooltip) in full; every other text explains itself. */
export function PartyName({ lang, party }: { lang: Lang; party: PartyRef }) {
  const text = partyText(party)[lang];
  if (party.status !== "independent") return text;
  const label = t(lang, "party.independent");
  return (
    <span title={label}>
      <span aria-hidden>{text}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}
