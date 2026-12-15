import type { Localized } from "@/lib/i18n";
import { routes, type FundYear } from "@/lib/routes";
import { getPerson, type Person } from "@/data/people";
import { getPlace } from "@/data/places";

/**
 * F – Funds and debt, template T8 "Money" (one view for every money page):
 * - 18 MLA funds (Figma 194:13031 / 194:13212 / 194:13131 / 194:13312): /candidate/mla/funds.
 * - 19 Local body funds and debt (Figma 194:13393 / 194:13610 / 194:13511 / 194:13728): /places/kalamassery-municipality/funds.
 * - 24 MP fund, MPLADS (Figma 213:4980 / 213:5092 / 213:5204 / 213:5296): /candidate/mp/funds. Figma copied 18's chain and
 *   phone header there; 09's chain (MP "You are here") and the page title are used instead (owner's decision F-1).
 * Money rule (minutes): only allocated, sanctioned, released, received and loans outstanding — never spent or utilised.
 * Year tabs: all three years of Figma's tab row (2024-25, 2025-26, 2026-27) are shown; the newest year with data is the
 * default. Only 2026-27 has data (the only year Figma draws); the other tabs say no records have been added yet.
 * To add a year's figures, add a FundsYear to `years` (oldest first); a newer year with data becomes the default.
 * All figures are sample data copied from Figma; every money page says so (site.footer.prototype, see FundsView).
 * Source record links (go:20) use placeholder ids: 20 Source record is not built yet, so they return 404.
 * Mock data copied from the Figma frames; chain, name and breadcrumb parents come from people.ts / places.ts (stored once).
 * Local bodies without a money page in Figma (Kunnukara, Kochi Corporation) have no data here and return 404.
 */

/** One figure line (Figma "Money row"). Values are Localized strings, as in the rest of the data. */
export type MoneyLine = { id: string; label: Localized; value: Localized; awaitingVerification?: boolean };

export type FundsYear = {
  year: FundYear;
  /** Head of the money card (19 "Money received, 2026-27"). 18 and 24 hide it in Figma. */
  title?: Localized;
  rows: MoneyLine[];
  /** Caption inside the money card, under the rows (19). */
  note?: Localized;
  /** Debt card (19): loans outstanding and related facts. */
  debt?: MoneyLine[];
  /** Source card (19): the record this year's figures come from (go:20). */
  source?: { id: string; kind: Localized; title: Localized; issuer: Localized; recordId: string };
};

export type FundsPage = {
  chain: Person["chain"];
  /** Breadcrumb items between the district and the owner (person or place). */
  parents: { name: Localized; href: string }[];
  /** The person or place the money belongs to: breadcrumb item before the last, and the subtitle's subject. */
  owner: { name: Localized; href: string };
  /** Label above the title, last breadcrumb item ("Funds"). */
  eyebrow: Localized;
  /** Page title and phone header title. */
  title: Localized;
  intro: Localized;
  /** Oldest first; the tab row follows this order. */
  years: FundsYear[];
  /** Caption under the money card, outside it (18, 24). */
  note?: Localized;
  /** Link to the projects these funds paid for (18, 24 — go:16). It never repeats figures. */
  projectsLink?: { label: Localized; href: string };
};

/** The tab row, in Figma's order (oldest first). */
export const fundYears: FundYear[] = ["2024-25", "2025-26", "2026-27"];

/** Copy shared by the money pages. */
export const fundsCopy = {
  funds: { en: "Funds", ml: "ഫണ്ടുകൾ" },
  fundsAndDebt: { en: "Funds and debt", ml: "ഫണ്ടും കടവും" },
  lastThreeYears: { en: "last three years", ml: "കഴിഞ്ഞ മൂന്ന് വർഷം" },
  debt: { en: "Debt", ml: "കടം" },
  source: { en: "Source", ml: "ഉറവിടം" },
  /** Accessible name of the year tabs. */
  yearsLabel: { en: "Financial year", ml: "സാമ്പത്തിക വർഷം" },
  /** Shown for a year tab without figures. Not in Figma (it draws only 2026-27); Malayalam to be checked. */
  noRecords: { en: "No records for {year} have been added yet.", ml: "{year}-ലെ രേഖകൾ ഇതുവരെ ചേർത്തിട്ടില്ല." },
} satisfies Record<string, Localized>;

function personFunds(slug: string, data: Omit<FundsPage, "chain" | "parents" | "owner">): FundsPage {
  const person = getPerson(slug);
  if (!person) throw new Error(`funds.ts: no person "${slug}" in people.ts`);
  return { chain: person.chain, parents: person.parents, owner: { name: person.name, href: routes.person(slug) }, ...data };
}

const people: Record<string, FundsPage> = {
  mla: personFunds("mla", {
    eyebrow: fundsCopy.funds,
    title: { en: "MLA funds", ml: "എം.എൽ.എ ഫണ്ടുകൾ" },
    intro: {
      en: "Two state funds the MLA recommends works from. Last three years.",
      ml: "എം.എൽ.എ പ്രവൃത്തികൾ ശുപാർശ ചെയ്യുന്ന രണ്ട് സംസ്ഥാന ഫണ്ടുകൾ. കഴിഞ്ഞ മൂന്ന് വർഷം.",
    },
    years: [
      {
        year: "2026-27",
        rows: [
          {
            id: "asset-development",
            label: { en: "Asset development fund", ml: "ആസ്തി വികസന ഫണ്ട്" },
            value: { en: "₹5 Cr allocated · ₹4.2 Cr sanctioned", ml: "₹5 കോടി നീക്കിവച്ചു · ₹4.2 കോടി അനുവദിച്ചു" },
          },
          {
            id: "special-development",
            label: { en: "Special development fund", ml: "പ്രത്യേക വികസന ഫണ്ട്" },
            value: { en: "₹75 L allocated", ml: "₹75 ലക്ഷം നീക്കിവച്ചു" },
          },
        ],
      },
    ],
    note: {
      en: "The asset development fund is ₹5 Cr a year and the special development fund ₹75 L a year (Kerala Finance Department). Works are approved by the Finance Department and carried out by government departments.",
      ml: "ആസ്തി വികസന ഫണ്ട് വർഷം ₹5 കോടിയും പ്രത്യേക വികസന ഫണ്ട് വർഷം ₹75 ലക്ഷവും (കേരള ധനകാര്യ വകുപ്പ്). പ്രവൃത്തികൾക്ക് ധനകാര്യ വകുപ്പ് അനുമതി നൽകുന്നു, സർക്കാർ വകുപ്പുകൾ നടപ്പാക്കുന്നു.",
    },
    // Figma: "See the 12 projects from these funds ›". The count is left out: counts are computed, never typed, and
    // E – Projects' data has 1 MLA-fund row (its "MLA fund 12" tab label is typed). Add it back once it can be counted.
    projectsLink: {
      label: { en: "See the projects from these funds ›", ml: "ഈ ഫണ്ടുകളിൽ നിന്നുള്ള പദ്ധതികൾ കാണുക ›" },
      href: routes.projectsIn("kalamassery"), // go:16 — opens 16 Projects on its "All" tab (its fund tabs switch in place)
    },
  }),
  mp: personFunds("mp", {
    eyebrow: fundsCopy.funds,
    title: { en: "MP fund", ml: "എം.പി ഫണ്ട്" },
    intro: {
      en: "MPLADS, the central fund the MP recommends works from. Last three years.",
      ml: "എം.പി പ്രവൃത്തികൾ ശുപാർശ ചെയ്യുന്ന കേന്ദ്ര ഫണ്ടായ എം.പി.ലാഡ്സ്. കഴിഞ്ഞ മൂന്ന് വർഷം.",
    },
    years: [
      {
        year: "2026-27",
        rows: [
          {
            id: "mplads",
            label: { en: "MPLADS", ml: "എം.പി.ലാഡ്സ്" },
            value: { en: "₹5 Cr allocated · ₹2.5 Cr released", ml: "₹5 കോടി നീക്കിവച്ചു · ₹2.5 കോടി വിട്ടുനൽകി" },
          },
        ],
      },
    ],
    note: {
      en: "MPLADS is ₹5 Cr a year for each MP, released by the Union government in two instalments of ₹2.5 Cr. The District Collector sanctions and carries out the works the MP recommends.",
      ml: "ഓരോ എം.പിക്കും എം.പി.ലാഡ്സ് വർഷം ₹5 കോടി; കേന്ദ്ര സർക്കാർ ₹2.5 കോടി വീതം രണ്ട് ഗഡുക്കളായി വിട്ടുനൽകുന്നു. എം.പി ശുപാർശ ചെയ്യുന്ന പ്രവൃത്തികൾക്ക് ജില്ലാ കളക്ടർ അനുമതി നൽകി നടപ്പാക്കുന്നു.",
    },
    // Projects are stored per assembly constituency; Kalamassery is the only one with data (owner's decision F-2).
    projectsLink: {
      label: { en: "See MP fund projects in Kalamassery ›", ml: "കളമശ്ശേരിയിലെ എം.പി ഫണ്ട് പദ്ധതികൾ കാണുക ›" },
      href: routes.projectsIn("kalamassery"), // go:16 — 16 Projects (E)
    },
  }),
};

/* 19 Kalamassery Municipality. Plan fund and loans are the figures 05 shows (places.ts), stored once and read here. */
const municipalityEntry = getPlace("kalamassery-municipality");
if (municipalityEntry?.kind !== "municipality") throw new Error('funds.ts: "kalamassery-municipality" is missing in places.ts');
const municipality = municipalityEntry.place;
const planFund = municipality.funds.rows.find((r) => r.id === "plan-fund");
const loans = municipality.funds.rows.find((r) => r.id === "loans");
if (!planFund || !loans) throw new Error("funds.ts: 05's plan-fund / loans rows are missing in places.ts");
/** shortcut: 05 stores "₹6.2 Cr released" as one string; drop its last word to reuse the amount. Upgrade when amounts are stored apart from their verb. */
const amountOf = (v: string) => {
  const amount = v.slice(0, v.lastIndexOf(" "));
  if (!amount.startsWith("₹")) throw new Error(`funds.ts: cannot read an amount from "${v}"`);
  return amount;
};

const places: Record<string, FundsPage> = {
  [municipality.slug]: {
    // 05's chain; its wards pill jumps within 05, here it opens 05 (go:05), as on 11
    chain: municipality.chain.map((c) => (c.href?.startsWith("#") ? { ...c, href: routes.place(municipality.slug) } : c)),
    parents: municipality.parent ? [municipality.parent] : [], // go:04
    owner: { name: municipality.name, href: routes.place(municipality.slug) }, // go:05
    eyebrow: fundsCopy.fundsAndDebt,
    title: fundsCopy.fundsAndDebt,
    intro: {
      en: `${municipality.name.en} · ${fundsCopy.lastThreeYears.en}`,
      ml: `${municipality.name.ml} · ${fundsCopy.lastThreeYears.ml}`,
    },
    years: [
      {
        year: "2026-27",
        title: { en: "Money received, 2026-27", ml: "ലഭിച്ച പണം, 2026-27" },
        rows: [
          {
            id: "plan-fund",
            label: planFund.label,
            value: { en: `${amountOf(planFund.value.en)} received`, ml: `${amountOf(planFund.value.ml)} ലഭിച്ചു` },
          },
          {
            id: "maintenance",
            label: { en: "Maintenance fund", ml: "പരിപാലന ഫണ്ട്" },
            value: { en: "₹1.8 Cr received", ml: "₹1.8 കോടി ലഭിച്ചു" },
          },
          {
            id: "general-purpose",
            label: { en: "General purpose fund", ml: "പൊതു ആവശ്യ ഫണ്ട്" },
            value: { en: "₹1.1 Cr received", ml: "₹1.1 കോടി ലഭിച്ചു" },
          },
          {
            id: "own-revenue",
            label: { en: "Own revenue collected", ml: "സ്വന്തം വരുമാനം" },
            value: { en: "₹3.4 Cr", ml: "₹3.4 കോടി" },
          },
        ],
        note: {
          en: "The plan fund (development fund) is the municipality’s share of the State Plan; its projects are approved by the District Planning Committee. State funds follow the State Finance Commission’s advice and are listed in Appendix IV of the state budget.",
          ml: "പദ്ധതി ഫണ്ട് (വികസന ഫണ്ട്) സംസ്ഥാന പദ്ധതിയിൽ നഗരസഭയ്ക്കുള്ള വിഹിതമാണ്; അതിലെ പദ്ധതികൾ ജില്ലാ ആസൂത്രണ സമിതി അംഗീകരിക്കുന്നു. സംസ്ഥാന ഫണ്ടുകൾ ധനകാര്യ കമ്മീഷന്റെ ശുപാർശ പ്രകാരം, സംസ്ഥാന ബജറ്റിന്റെ അനുബന്ധം IV-ൽ.",
        },
        debt: [
          // Same figure and "?" as 05's Loans outstanding
          { id: "loans", label: loans.label, value: loans.value, awaitingVerification: loans.awaitingVerification },
          // "Repaid" is shown as drawn in Figma (owner's decision F-6, pending the minutes)
          { id: "repaid", label: { en: "Repaid in 2026-27", ml: "2026-27-ൽ തിരിച്ചടച്ചത്" }, value: { en: "₹30 L", ml: "₹30 ലക്ഷം" } },
          { id: "lender", label: { en: "Lender", ml: "വായ്പ നൽകിയത്" }, value: { en: "KURDFC", ml: "KURDFC" } },
        ],
        source: {
          id: "ksad-ekm-klm-m-2024-25", // go:20 (placeholder record id until 20 Source record exists)
          kind: { en: "Audit report", ml: "ഓഡിറ്റ് റിപ്പോർട്ട്" },
          title: { en: "Kalamassery Municipality accounts, 2024-25", ml: "കളമശ്ശേരി നഗരസഭ കണക്കുകൾ, 2024-25" },
          issuer: { en: "Kerala State Audit Department", ml: "കേരള സംസ്ഥാന ഓഡിറ്റ് വകുപ്പ്" },
          recordId: "KSAD/EKM/KLM-M/2024-25",
        },
      },
    ],
  },
};

export function getPlaceFunds(slug: string): FundsPage | undefined {
  return Object.hasOwn(places, slug) ? places[slug] : undefined;
}

export function getPersonFunds(slug: string): FundsPage | undefined {
  return Object.hasOwn(people, slug) ? people[slug] : undefined;
}

/** Source records the funds pages (18, 19, 24) cite — read by 20 Source record to count "Used on". One page per owner, whatever the year tab. */
export function fundsRecordCitations(): { page: string; id: string }[] {
  const cite = (page: string, p: FundsPage) => p.years.flatMap((y) => (y.source ? [{ page, id: y.source.id }] : []));
  return [
    ...Object.entries(people).flatMap(([slug, p]) => cite(routes.personFunds(slug), p)),
    ...Object.entries(places).flatMap(([slug, p]) => cite(routes.placeFunds(slug), p)),
  ];
}

/** The newest year with figures: the default tab (its link has no ?year=). */
export function defaultYear(page: FundsPage): FundYear {
  return page.years[page.years.length - 1].year;
}

/** The selected tab (?year= when it is one of the three, otherwise the default) and its figures, if any. */
export function pickYear(page: FundsPage, value: string | string[] | undefined): { year: FundYear; data?: FundsYear } {
  const year = fundYears.find((y) => y === value) ?? defaultYear(page);
  return { year, data: page.years.find((y) => y.year === year) };
}
