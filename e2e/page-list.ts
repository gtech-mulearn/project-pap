/** One page of each type: pages.spec.ts opens each, page-weight.spec.ts checks that none jumps. */
type PageType = {
  path: string;
  /** The h1, or part of a long one. A string is the same in both languages (the record has no Malayalam). */
  heading: string | { en: string; ml: string };
  /** "record": links a /source/ page. "document": links the official document. Left out: the page shows no source today. */
  source?: "record" | "document";
  /** The page reads nothing from the API, so it has no as-of date. */
  noData?: true;
};

const FORMER_MP = "/candidate/pap-person:01a2a131-0614-7849-82c2-6f1ab0703d2d";
const PROMISE = encodeURIComponent("pap-promise:eci/in/2019-04/pc-general#pap-party:in/inc@en#1");
const PROJECT = encodeURIComponent("pap-work:kl/mplads/ws-mp352-2025-2026-163423");
const CONTEST = encodeURIComponent("pap-contest:eci/kl/2026-04/ac-general#ocd-division/country:in/state:kl/delimitation:2008/ac:78");
const MLA = { en: "V. D. Satheesan", ml: "വി. ഡി. സതീശൻ" };
const MP = { en: "Hibi Eden", ml: "ഹൈബി ഈഡൻ" };
const DECLARATION = { en: "Full declaration", ml: "പൂർണ്ണ സത്യവാങ്മൂലം" };

export const PAGES: PageType[] = [
  { path: "/about", heading: { en: "About this platform", ml: "ഈ പ്ലാറ്റ്ഫോമിനെക്കുറിച്ച്" }, noData: true },
  { path: "/data", heading: { en: "Open data", ml: "ഓപ്പൺ ഡാറ്റ" }, noData: true },
  { path: "/changes", heading: { en: "What changed", ml: "എന്ത് മാറി" }, source: "record" },
  { path: `/changes?id=${PROJECT}`, heading: { en: "What changed", ml: "എന്ത് മാറി" }, source: "record" }, // one record's
  { path: "/contributors", heading: { en: "Work on the facts", ml: "വിവരങ്ങളിൽ ചെയ്ത ജോലികൾ" } },
  { path: "/messages", heading: { en: "My messages", ml: "എന്റെ സന്ദേശങ്ങൾ" }, noData: true },
  { path: "/search?q=seena", heading: { en: "Results for “seena”", ml: "ഫലങ്ങൾ “seena”" } },
  { path: "/browse", heading: { en: "Browse records", ml: "രേഖകൾ കാണുക" }, source: "record" },
  { path: "/district/ernakulam", heading: { en: "Ernakulam", ml: "എറണാകുളം" } },
  { path: "/district/kollam", heading: { en: "Kollam", ml: "കൊല്ലം" }, noData: true }, // not live yet
  { path: "/place/ernakulam-lok-sabha", heading: { en: "Ernakulam Lok Sabha", ml: "എറണാകുളം ലോക്സഭ" } },
  { path: "/place/paravur", heading: { en: "Paravur", ml: "പറവൂർ" } },
  { path: "/place/alangad", heading: { en: "Alangad Grama Panchayat", ml: "ആലങ്ങാട് ഗ്രാമപഞ്ചായത്ത്" } },
  { path: "/places/alangad/funds", heading: { en: "Funds and debt", ml: "ഫണ്ടും കടവും" } },
  { path: "/ward/alangad-2025-ward-1", heading: { en: "Ward 1", ml: "വാർഡ് 1" } },
  { path: "/party/inc", heading: "Indian National Congress" },
  { path: `/promise/${PROMISE}`, heading: "Minimum Income Guarantee", source: "record" },
  { path: `/projects/${PROJECT}`, heading: { en: "Completion work of Govt.Boys HSS, North Paravur", ml: "വടക്കൻ പറവൂർ ഗവ. ബോയ്സ് ഹയർ സെക്കൻഡറി സ്കൂളിന്റെ പൂർത്തീകരണ പ്രവൃത്തി" }, source: "record" },
  { path: "/results", heading: { en: "Election results", ml: "തിരഞ്ഞെടുപ്പ് ഫലങ്ങൾ" } },
  { path: `/results/${CONTEST}`, heading: { en: "Paravur", ml: "പറവൂർ" }, source: "record" },
  { path: "/source/2caa67bcfed6", heading: { en: "Source record", ml: "ഉറവിട രേഖ" }, source: "document" },
  // People in office, and their tabs
  { path: "/mla/v-d-satheesan", heading: MLA, source: "record" },
  { path: "/mla/v-d-satheesan/position", heading: MLA, source: "record" },
  { path: "/mla/v-d-satheesan/manifesto", heading: MLA, source: "record" },
  { path: "/mla/v-d-satheesan/projects", heading: MLA, source: "record" },
  { path: "/mla/v-d-satheesan/funds", heading: MLA, source: "record" },
  { path: "/mla/v-d-satheesan/sources", heading: MLA, source: "record" },
  { path: "/mla/v-d-satheesan/questions", heading: MLA, source: "record" },
  { path: "/mp/hibi-eden", heading: MP },
  { path: "/mp/hibi-eden/manifesto", heading: MP },
  { path: "/mp/hibi-eden/projects", heading: MP },
  { path: "/mp/hibi-eden/funds", heading: MP, source: "record" },
  { path: "/mayor/minimol-v-k", heading: { en: "Test Mayor (synthetic)", ml: "പരീക്ഷണ മേയർ (സാങ്കൽപ്പികം)" } },
  { path: "/member/pap-person:synthetic-seena", heading: { en: "Seena (synthetic)", ml: "സീന (സാങ്കൽപ്പികം)" } },
  { path: "/member/seena", heading: { en: "Which person?", ml: "ഏത് വ്യക്തി?" } }, // a name two people share
  // People with no office now
  { path: FORMER_MP, heading: MP, source: "record" },
  { path: `${FORMER_MP}/manifesto`, heading: { en: "Manifesto", ml: "പ്രകടനപത്രിക" } },
  { path: `${FORMER_MP}/manifesto/${PROMISE}`, heading: "Minimum Income Guarantee", source: "record" },
  { path: `${FORMER_MP}/declaration`, heading: DECLARATION }, // none added yet
  { path: "/candidate/pap-person:01a2a130-c796-7779-824b-9957d788a733/declaration", heading: DECLARATION, source: "record" },
];
