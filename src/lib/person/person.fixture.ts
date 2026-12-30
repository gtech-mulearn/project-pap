import type { PersonOverview } from "./person.types";

/** A sitting MLA as the loader returns them, for component tests (live API values, no sample data). */
export const personFixture: PersonOverview = {
  id: "pap-person:01a241c1-bfa8-7edc-b6b4-37f3823324d6",
  slug: "v-e-abdul-gafoor",
  level: "mla",
  name: { en: "V.E Abdul Gafoor", ml: "വി. ഇ. അബ്ദുൽ ഗഫൂർ" },
  photo: null,
  party: { short: { en: "IUML" } },
  seat: { name: { en: "Kalamassery" }, slug: "kalamassery" },
  term: { start: "2026", end: null },
  offices: [
    {
      level: "mla",
      role: { en: "MLA", ml: "എം.എൽ.എ" },
      place: { en: "Kalamassery" },
      start: "2026-05-05",
      term: { start: "2026", end: null },
      portfolio: null,
      sources: [{ id: "0393c5e92b20", title: { en: "Council of Ministers, Kerala (16th KLA)" } }],
      startSourceId: "0393c5e92b20",
    },
  ],
  lokSabha: { name: { en: "Ernakulam" } },
  mp: { name: { en: "Hibi Eden" }, slug: "hibi-eden", photo: null, party: { short: { en: "INC" } } },
  mla: null,
  head: null,
  localBodyType: null,
  wardCount: null,
  ward: null,
  wardSlug: null,
  localBodyCount: 6,
  localBodyCounts: { gp: 4, mty: 2 },
  localBodiesAdded: true,
  assemblyCount: null,
  mlaCount: null,
  declarationAdded: false,
  promisesAdded: false,
  promiseCount: null,
  sourceCount: 3,
  projectCount: null,
};

/** A sitting MP as the loader returns them (live API values for Ernakulam). */
export const mpFixture: PersonOverview = {
  ...personFixture,
  slug: "hibi-eden",
  level: "mp",
  name: { en: "Hibi Eden", ml: "ഹൈബി ഈഡൻ" },
  party: { short: { en: "INC" } },
  seat: { name: { en: "Ernakulam" }, slug: "ernakulam-lok-sabha" },
  term: { start: "2024", end: null },
  offices: [
    {
      level: "mp",
      role: { en: "MP", ml: "എം.പി" },
      place: { en: "Ernakulam" },
      start: "2024-06-04",
      term: { start: "2024", end: null },
      portfolio: null,
      sources: [{ id: "afc322dfed26", title: null }],
      startSourceId: "afc322dfed26",
    },
  ],
  lokSabha: { name: { en: "Ernakulam" } },
  mp: null,
  localBodyCount: null,
  localBodyCounts: {},
  localBodiesAdded: false,
  assemblyCount: 7,
  mlaCount: 7,
};

/** A municipality's chairperson as the loader returns them (live API values for Kalamassery; no declaration yet). */
export const headFixture: PersonOverview = {
  ...personFixture,
  id: "pap-person:01a241c1-d642-7262-9912-7a292be55fbb",
  slug: "jamal-manakkadan",
  level: "chairperson",
  name: { en: "Jamal Manakkadan", ml: "ജമാൽ മണക്കാടൻ" },
  party: { short: { en: "INC" } },
  seat: { name: { en: "Kalamassery Municipality" }, slug: "kalamassery-municipality" },
  term: { start: "2025", end: "2030" },
  offices: [
    {
      level: "local_body_head",
      role: { en: "Chairperson", ml: "ചെയർപേഴ്സൺ" },
      place: { en: "Kalamassery Municipality" },
      start: null,
      term: { start: "2025", end: "2030" },
      portfolio: null,
      sources: [{ id: "1101a454b5e7", title: null }],
    },
  ],
  mla: { name: personFixture.name, slug: personFixture.slug, photo: null, party: { short: { en: "IUML" } }, seat: personFixture.seat },
  localBodyType: "mty",
  wardCount: 46,
  ward: 40,
  wardSlug: "kalamassery-municipality-2025-ward-40",
  localBodyCount: null,
  localBodyCounts: {},
  localBodiesAdded: false,
  sourceCount: 2,
};

/** A municipal councillor as the loader returns them (live API values for Kalamassery ward 12). */
export const councillorFixture: PersonOverview = {
  ...headFixture,
  id: "pap-person:01a241c1-d51a-7fdd-bce0-87eb3bd86a8e",
  slug: "ansar-thoreth",
  level: "councillor",
  name: { en: "Ansar Thoreth", ml: "അൻസാർ തോരേത്ത്" },
  offices: [
    {
      level: "ward_member",
      role: { en: "Councillor", ml: "കൗൺസിലർ" },
      place: { en: "Ward 12", ml: "വാർഡ് 12" },
      start: "2025-12-21",
      term: { start: "2025", end: "2030" },
      portfolio: null,
      sources: [{ id: "8df7d165c576", title: null }],
      startSourceId: "8df7d165c576",
    },
  ],
  head: { name: headFixture.name, slug: headFixture.slug, photo: null, party: { short: { en: "INC" } }, level: "chairperson" },
  wardCount: null,
  ward: 12,
  wardSlug: "kalamassery-municipality-2025-ward-12",
};

/** A sitting MLA who is also a Minister: two current offices (live API values for Kalamassery). */
export const ministerFixture: PersonOverview = {
  ...personFixture,
  offices: [
    ...personFixture.offices,
    {
      level: "minister",
      role: { en: "Minister", ml: "മന്ത്രി" },
      place: { en: "Keralam", ml: "കേരളം" },
      start: "2026-05-18",
      term: { start: "2026", end: null },
      portfolio: { en: "Minister for Fisheries, Harbour Engineering and Social Justice" },
      sources: [{ id: "0393c5e92b20", title: { en: "Council of Ministers, Kerala (16th KLA)" } }],
    },
  ],
};
