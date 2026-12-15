import { describe, expect, it } from "vitest";
import { fillPlaceNamesMl } from "./place-names";

const PC12 = "ocd-division/country:in/state:kl/delimitation:2008/pc:12";

describe("fillPlaceNamesMl", () => {
  it("adds the Malayalam name to place references and place facts, however deep", () => {
    const answer = {
      name: { claim_id: "c", value: { en: "Ernakulam" } },
      id: PC12,
      representatives: [{ for_place: { id: PC12, name: { en: "Ernakulam" }, number: 12 } }],
    };
    fillPlaceNamesMl(answer);
    expect(answer.name.value).toEqual({ en: "Ernakulam", ml: "എറണാകുളം" });
    expect(answer.representatives[0].for_place.name).toEqual({ en: "Ernakulam", ml: "എറണാകുളം" });
  });

  it("names Kalamassery Municipality as Figma 15a spells it", () => {
    const office = { place: { id: "ocd-division/country:in/state:kl/mty:252224", name: { en: "Kalamassery Municipality" } } };
    fillPlaceNamesMl(office);
    expect(office.place.name).toEqual({ en: "Kalamassery Municipality", ml: "കളമശ്ശേരി നഗരസഭ" });
    const gp = { id: "ocd-division/country:in/state:kl/gp:221041", name: { en: "Alangad Grama Panchayat" } };
    fillPlaceNamesMl(gp);
    expect(gp.name).toEqual({ en: "Alangad Grama Panchayat", ml: "ആലങ്ങാട് ഗ്രാമപഞ്ചായത്ത്" });
    const kunnukara = { id: "ocd-division/country:in/state:kl/gp:221096", name: { en: "Kunnukara Grama Panchayat" } };
    fillPlaceNamesMl(kunnukara);
    expect(kunnukara.name).toEqual({ en: "Kunnukara Grama Panchayat", ml: "കുന്നുകര ഗ്രാമപഞ്ചായത്ത്" });
  });

  it("keeps a Malayalam name the API sent, and leaves unknown places and people alone", () => {
    const own = { id: PC12, name: { en: "Ernakulam", ml: "API name" } };
    const other = { id: "ocd-division/country:in/state:kl/delimitation:2008/ac:1", name: { en: "Manjeshwar" } };
    const person = { id: "pap-person:01", name: { en: "Hibi Eden" } };
    fillPlaceNamesMl([own, other, person]);
    expect(own.name.ml).toBe("API name");
    expect(other.name).toEqual({ en: "Manjeshwar" });
    expect(person.name).toEqual({ en: "Hibi Eden" });
  });
});
