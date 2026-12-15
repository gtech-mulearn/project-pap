import type { MessageKey } from "@/lib/i18n";

/**
 * The tag text for each API record type. A type not listed gets no tag rather than a raw slug.
 * shortcut: affidavit, works_statement and manifesto are guessed names (the API has no such records yet); check them
 * when the first ones are published.
 */
export const SOURCE_TYPE_LABEL: Partial<Record<string, MessageKey>> = {
  affidavit: "mla.candidate_affidavit",
  works_statement: "mla.works_statement",
  manifesto: "mla.manifesto_2",
  election_report: "person.source_type_election_report",
  form_20: "person.source_type_form_20",
  official_roster: "person.source_type_official_roster",
  sec_member_record: "person.source_type_sec_member_record",
  reference_listing: "person.source_type_reference_listing",
};
