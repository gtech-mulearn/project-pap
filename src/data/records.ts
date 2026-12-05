import type { Localized } from "@/lib/i18n";
import { promiseRecordCitations } from "@/data/manifestos";
import { projectRecordCitations } from "@/data/projects";
import { fundsRecordCitations } from "@/data/funds";

/**
 * G · Trust and help → 20 Source record (Figma 194:13827 / 194:13978 / 194:13912 / 194:14063): /source/[id].
 *
 * The store of official source records. `id` is the URL-safe key (/source/kwa-alv-wo-2026-88); `recordId` is the
 * official record ID as printed ("KWA/ALV/WO/2026/88"). Only the records already cited in the code are here.
 * Dates are ISO ("2026-10-04") and formatted per language; a record without a date hides that fact.
 * No record has an official URL yet, so "Open the original document" is hidden (never an invented link).
 *
 * shortcut: 15, 17 and 19 still keep their own copy of kind / title / issuer / recordId (a test checks they match
 * this store); move them to read from here when those sections are next changed.
 */
export type SourceRecord = {
  id: string;
  kind: Localized;
  title: Localized;
  issuer: Localized;
  /** Official record ID as printed; absent when the record has none (the card then shows no ID pill). */
  recordId?: string;
  /** Date the issuer issued it (Facts "Issued"). */
  issued?: string;
  /** Date it was added to the platform (Facts "Added here"; also the page's "Last updated"). */
  added?: string;
  /** The official document. Without it the button is not shown. */
  url?: string;
};

const kwa: Localized = { en: "Kerala Water Authority", ml: "കേരള വാട്ടർ അതോറിറ്റി" };

const list: SourceRecord[] = [
  {
    // Figma 20's sample record (cited by 15 and 17)
    id: "kwa-alv-wo-2026-88",
    kind: { en: "Work order", ml: "പ്രവൃത്തി ഉത്തരവ്" },
    title: { en: "Drinking water pipeline, phase 1", ml: "കുടിവെള്ള പൈപ്പ്‌ലൈൻ, ഒന്നാം ഘട്ടം" },
    issuer: kwa,
    recordId: "KWA/ALV/WO/2026/88",
    issued: "2026-10-04",
    added: "2026-10-12",
  },
  {
    id: "kwa-alv-pr-2026-06", // cited by 15
    kind: { en: "Progress report", ml: "പുരോഗതി റിപ്പോർട്ട്" },
    title: {
      en: "Kalamassery piped water supply, quarter ending Jun 2026",
      ml: "കളമശ്ശേരി പൈപ്പ് ജലവിതരണം, ജൂൺ 2026 പാദം",
    },
    issuer: kwa,
    recordId: "KWA/ALV/PR/2026/06",
  },
  {
    id: "ksad-ekm-klm-m-2024-25", // cited by 19
    kind: { en: "Audit report", ml: "ഓഡിറ്റ് റിപ്പോർട്ട്" },
    title: { en: "Kalamassery Municipality accounts, 2024-25", ml: "കളമശ്ശേരി നഗരസഭ കണക്കുകൾ, 2024-25" },
    issuer: { en: "Kerala State Audit Department", ml: "കേരള സംസ്ഥാന ഓഡിറ്റ് വകുപ്പ്" },
    recordId: "KSAD/EKM/KLM-M/2024-25",
  },
];

const records: Record<string, SourceRecord> = Object.fromEntries(list.map((r) => [r.id, r]));

export function getRecord(id: string): SourceRecord | undefined {
  return Object.hasOwn(records, id) ? records[id] : undefined;
}

/** Every page that cites a record, as { page, id } (15 promises, 17 projects, 18/19/24 funds). */
export function recordCitations(): { page: string; id: string }[] {
  return [...promiseRecordCitations(), ...projectRecordCitations(), ...fundsRecordCitations()];
}

/** "Used on N pages": distinct pages citing the record, computed (never typed). */
export function usedOn(id: string): number {
  return new Set(recordCitations().filter((c) => c.id === id).map((c) => c.page)).size;
}

export const recordCopy = {
  eyebrow: { en: "Source", ml: "ഉറവിടം" },
  title: { en: "Source record", ml: "ഉറവിട രേഖ" },
  intro: { en: "The official document a figure comes from.", ml: "ഒരു കണക്ക് വരുന്ന ഔദ്യോഗിക രേഖ." },
  lastUpdated: { en: "Last updated {date}", ml: "അവസാനം പുതുക്കിയത് {date}" },
  issued: { en: "Issued", ml: "പുറപ്പെടുവിച്ചത്" },
  added: { en: "Added here", ml: "ഇവിടെ ചേർത്തത്" },
  usedOn: { en: "Used on", ml: "ഉപയോഗിച്ചത്" },
  // Figma has only the plural ("3 pages" / "3 പേജുകളിൽ"); the Malayalam singular "1 പേജിൽ" is ours (needs a native check).
  pages: { en: "{n} pages", ml: "{n} പേജുകളിൽ" },
  page: { en: "1 page", ml: "1 പേജിൽ" },
  openOriginal: { en: "Open the original document", ml: "യഥാർത്ഥ രേഖ തുറക്കുക" },
  verifyTitle: { en: "What the ? means", ml: "? എന്താണ്" },
  verifyText: {
    en: "The figure comes from an official report but has not yet been checked independently. A vetting team will do this in a later phase.",
    ml: "ഈ കണക്ക് ഔദ്യോഗിക റിപ്പോർട്ടിൽ നിന്നുള്ളതാണ്, പക്ഷേ ഇതുവരെ സ്വതന്ത്രമായി പരിശോധിച്ചിട്ടില്ല. പിന്നീടുള്ള ഘട്ടത്തിൽ ഒരു പരിശോധനാ സംഘം അത് ചെയ്യും.",
  },
} satisfies Record<string, Localized>;
