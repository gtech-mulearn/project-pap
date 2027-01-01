import type { Localized } from "@/lib/i18n";

/** Codes of the contributions list (/contributors, #139) and the change log that change-labels.ts does not name. */

const l = (en: string, ml: string): Localized => ({ en, ml });

/** Kinds of record. Kept apart from CHANGE_KINDS, which is also the change log's filter. */
export const MORE_KINDS: Record<string, Localized> = {
  affidavit_asset: l("Asset in an affidavit", "സത്യവാങ്മൂലത്തിലെ സ്വത്ത്"),
  affidavit_education: l("Education in an affidavit", "സത്യവാങ്മൂലത്തിലെ വിദ്യാഭ്യാസം"),
  affidavit_liability: l("Liability in an affidavit", "സത്യവാങ്മൂലത്തിലെ ബാധ്യത"),
  boundary: l("Boundary on the map", "മാപ്പിലെ അതിർത്തി"),
  evidence_link: l("Link between a promise and a project", "വാഗ്ദാനവും പദ്ധതിയും തമ്മിലുള്ള ബന്ധം"),
  front_membership: l("Party in a front", "മുന്നണിയിലെ പാർട്ടി"),
  fund_scheme: l("Fund", "ഫണ്ട്"),
  government_claim: l("Government statement", "സർക്കാർ പ്രസ്താവന"),
  legislature_term: l("Term of a legislature", "നിയമനിർമ്മാണ സഭയുടെ കാലാവധി"),
  person_link: l("Web page of a person", "വ്യക്തിയുടെ വെബ് പേജ്"),
  place_overlap: l("Seat a ward lies in", "വാർഡ് ഉൾപ്പെടുന്ന മണ്ഡലം"),
  source_record: l("Source record", "ഉറവിട രേഖ"),
};

/** Fields, without the ".en" or ".ml" that names the language of a text. */
export const MORE_FIELDS: Record<string, Localized> = {
  administering_body_name: l("Run by", "നടത്തുന്നത്"),
  age_at_election: l("Age at the election", "തിരഞ്ഞെടുപ്പ് സമയത്തെ പ്രായം"),
  asset_kind_code: l("Type of asset", "സ്വത്തിന്റെ തരം"),
  category: l("Category", "വിഭാഗം"),
  convicted: l("Convicted or not", "ശിക്ഷിക്കപ്പെട്ടോ"),
  election_id: l("Election", "തിരഞ്ഞെടുപ്പ്"),
  from_on: l("Start date", "ആരംഭ തീയതി"),
  fund_group_code: l("Group of funds", "ഫണ്ടിന്റെ വിഭാഗം"),
  geometry_sha256: l("Shape", "ആകൃതി"),
  government_level_code: l("Level of government", "സർക്കാരിന്റെ തലം"),
  institution: l("School or college", "വിദ്യാഭ്യാസ സ്ഥാപനം"),
  is_provisional: l("Provisional or not", "താൽക്കാലികമാണോ"),
  is_subtotal: l("Subtotal or not", "ഉപമൊത്തം ആണോ"),
  issued_by: l("Issued by", "പുറപ്പെടുവിച്ചത്"),
  liability_type_code: l("Type of liability", "ബാധ്യതയുടെ തരം"),
  link_kind_code: l("Type of web page", "വെബ് പേജിന്റെ തരം"),
  overlap_kind_code: l("How they overlap", "എങ്ങനെ ഉൾപ്പെടുന്നു"),
  owner_code: l("Whose it is", "ആരുടേത്"),
  portfolio: l("Departments", "വകുപ്പുകൾ"),
  publishable: l("Can be published or not", "പ്രസിദ്ധീകരിക്കാമോ"),
  qualification: l("Qualification", "യോഗ്യത"),
  result: l("Result", "ഫലം"),
  stated_figure: l("Figure stated", "പറഞ്ഞ കണക്ക്"),
  stated_total: l("Total stated", "പറഞ്ഞ ആകെ കണക്ക്"),
  statement: l("Statement", "പ്രസ്താവന"),
  symbol: l("Election symbol", "തിരഞ്ഞെടുപ്പ് ചിഹ്നം"),
  url: l("Web address", "വെബ് വിലാസം"),
  votes_evm: l("Votes by machine", "യന്ത്രത്തിലെ വോട്ടുകൾ"),
  votes_postal: l("Postal votes", "തപാൽ വോട്ടുകൾ"),
  votes_total: l("Total votes", "ആകെ വോട്ടുകൾ"),
  year: l("Year", "വർഷം"),
};
