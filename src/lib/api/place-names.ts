import { t, type MessageKey } from "@/lib/i18n";

/**
 * Places whose Malayalam name the API does not give yet: API id → catalogue key (names as the design spells them).
 * shortcut: the pilot's Lok Sabha seat, its 7 assembly seats, Kochi Corporation, Kalamassery Municipality, Alangad
 * and Kunnukara only; the other places stay in English until the API (or the catalogue) has their Malayalam names.
 */
const ML_NAMES: Record<string, MessageKey> = {
  "ocd-division/country:in/state:kl/delimitation:2008/pc:12": "place.ernakulam.name",
  "ocd-division/country:in/state:kl/delimitation:2008/ac:77": "place.kalamassery.name",
  "ocd-division/country:in/state:kl/delimitation:2008/ac:78": "place.paravur.name",
  "ocd-division/country:in/state:kl/delimitation:2008/ac:79": "place.vypeen.name",
  "ocd-division/country:in/state:kl/delimitation:2008/ac:80": "place.kochi.name",
  "ocd-division/country:in/state:kl/delimitation:2008/ac:81": "place.thrippunithura.name",
  "ocd-division/country:in/state:kl/delimitation:2008/ac:82": "place.ernakulam.name",
  "ocd-division/country:in/state:kl/delimitation:2008/ac:83": "place.thrikkakara.name",
  "ocd-division/country:in/state:kl/mcorp:252220": "place.kochiCorporation.name",
  "ocd-division/country:in/state:kl/mty:252224": "place.kalamasseryMunicipality.name",
  "ocd-division/country:in/state:kl/gp:221041": "place.alangad.name",
  "ocd-division/country:in/state:kl/gp:221096": "place.kunnukara.name",
};

type Json = Record<string, unknown>;

function isObject(value: unknown): value is Json {
  return typeof value === "object" && value !== null;
}

/**
 * Gives every known place in an API answer its Malayalam name when the API sent only English, in place. A place is
 * any object with a known `id` and a `name`: a language map ({ en }) or a fact whose value is one. An API Malayalam
 * name is never replaced.
 */
export function fillPlaceNamesMl(value: unknown): void {
  if (Array.isArray(value)) return value.forEach(fillPlaceNamesMl);
  if (!isObject(value)) return;
  const key = typeof value.id === "string" ? ML_NAMES[value.id] : undefined;
  if (key && isObject(value.name)) {
    const map = isObject(value.name.value) ? value.name.value : value.name;
    if (typeof map.en === "string" && !map.ml) map.ml = t("ml", key);
  }
  Object.values(value).forEach(fillPlaceNamesMl);
}
