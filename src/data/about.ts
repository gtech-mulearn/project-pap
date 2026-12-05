import type { Localized } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { assemblyConstituencies } from "@/data/browse";
import type { TileIconName } from "@/components/ui/TileIcon";

/**
 * G · Trust and help → 21 About (Figma 194:14129 / 194:14352 / 194:14250 / 194:14473), template T9 "Static".
 * Copy from the Figma frames. The phone title and last breadcrumb item are `site.nav.about` (same words).
 * Rows: Figma draws a chevron but gives no target; all four open Browse by place (owner decision G-11, neutral).
 */
export type AboutRow = { id: string; icon: TileIconName; title: Localized; caption: Localized; href: string };
export type AboutSection = { id: string; title: Localized; body: Localized };

/** "7 assembly constituencies" is counted from Browse's list (G-12), never typed. */
const seats = String(assemblyConstituencies.length);

export const about = {
  eyebrow: { en: "About", ml: "വിവരം" },
  title: { en: "About this platform", ml: "ഈ പ്ലാറ്റ്ഫോമിനെക്കുറിച്ച്" },
  intro: {
    en: "Public records about elected representatives, made easy to read.",
    ml: "ജനപ്രതിനിധികളെക്കുറിച്ചുള്ള പൊതുരേഖകൾ, എളുപ്പം വായിക്കാവുന്ന രീതിയിൽ.",
  },
  showsTitle: { en: "What it shows", ml: "എന്ത് കാണിക്കുന്നു" },
  rows: [
    {
      id: "profiles",
      icon: "user",
      title: { en: "Candidate profiles", ml: "സ്ഥാനാർഥി പ്രൊഫൈലുകൾ" },
      caption: {
        en: "Personal details, education, assets and criminal cases, from election affidavits",
        ml: "തിരഞ്ഞെടുപ്പ് സത്യവാങ്മൂലങ്ങളിൽ നിന്ന് വ്യക്തിവിവരം, വിദ്യാഭ്യാസം, സ്വത്ത്, ക്രിമിനൽ കേസുകൾ",
      },
      href: routes.browse(),
    },
    {
      id: "manifestos",
      icon: "ballot",
      title: { en: "Manifestos", ml: "പ്രകടനപത്രികകൾ" },
      caption: {
        en: "Current and past promises for MLAs, MPs and mayors",
        ml: "എം.എൽ.എ, എം.പി, മേയർ എന്നിവരുടെ നിലവിലെയും മുൻപത്തെയും വാഗ്ദാനങ്ങൾ",
      },
      href: routes.browse(),
    },
    {
      id: "projects",
      icon: "works",
      title: { en: "Projects", ml: "പദ്ധതികൾ" },
      caption: {
        en: "MLA and MP works, by source: MLA fund, MP fund, state budget and CSR",
        ml: "എം.എൽ.എ, എം.പി പ്രവൃത്തികൾ, ഉറവിടം അനുസരിച്ച്: എം.എൽ.എ ഫണ്ട്, എം.പി ഫണ്ട്, സംസ്ഥാന ബജറ്റ്, സി.എസ്.ആർ",
      },
      href: routes.browse(),
    },
    {
      id: "funds",
      icon: "rupee",
      title: { en: "Funds and debt", ml: "ഫണ്ടും കടവും" },
      // "borrowed" kept as drawn (owner decision G-17: description, no figure)
      caption: { en: "What was allocated, sanctioned and borrowed", ml: "നീക്കിവച്ചതും അനുവദിച്ചതും കടമെടുത്തതും" },
      href: routes.browse(),
    },
  ] satisfies AboutRow[],
  sections: [
    {
      id: "data",
      title: { en: "Where the data comes from", ml: "ഡാറ്റ എവിടെ നിന്ന്" },
      body: {
        en: "Only official public records: election affidavits, manifestos, budgets, plan documents and progress reports. The site is read-only; nobody can edit the data here.",
        ml: "ഔദ്യോഗിക പൊതുരേഖകൾ മാത്രം: തിരഞ്ഞെടുപ്പ് സത്യവാങ്മൂലങ്ങൾ, പ്രകടനപത്രികകൾ, ബജറ്റുകൾ, പദ്ധതി രേഖകൾ, പുരോഗതി റിപ്പോർട്ടുകൾ. സൈറ്റ് വായിക്കാൻ മാത്രം; ഇവിടെ ആർക്കും ഡാറ്റ തിരുത്താനാവില്ല.",
      },
    },
    {
      id: "rules",
      title: { en: "Same rules for every party", ml: "എല്ലാ പാർട്ടികൾക്കും ഒരേ നിയമം" },
      body: {
        en: "Every representative gets the same page, in the same order, with no scores or ratings.",
        ml: "ഓരോ ജനപ്രതിനിധിക്കും ഒരേ പേജ്, ഒരേ ക്രമത്തിൽ, സ്കോറോ റേറ്റിംഗോ ഇല്ലാതെ.",
      },
    },
    {
      id: "pilot",
      title: { en: "Pilot area", ml: "പൈലറ്റ് പ്രദേശം" },
      body: {
        en: `Ernakulam Lok Sabha constituency: ${seats} assembly constituencies, Kochi Corporation, and the municipalities and panchayats inside them.`,
        ml: `എറണാകുളം ലോക്സഭാ മണ്ഡലം: ${seats} നിയമസഭാ മണ്ഡലങ്ങൾ, കൊച്ചി കോർപ്പറേഷൻ, അവയിലെ നഗരസഭകളും പഞ്ചായത്തുകളും.`,
      },
    },
  ] satisfies AboutSection[],
};
