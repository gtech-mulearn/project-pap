import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import ml from "@/messages/ml.json";
import shared from "@/messages/shared.json";
import { basePath, isLang, localePath, t } from ".";

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe("t", () => {
  it("returns the message in the asked language", () => {
    expect(t("ml", "site.name")).toBe("കേരള പൊതുരേഖകൾ");
  });

  it("falls back to English when Malayalam has no translation", () => {
    expect(t("ml", "search.example.whoIsYourMp")).toBe("Who is your MP");
  });

  it("fills placeholders and leaves unknown ones as they are", () => {
    expect(t("en", "district.explore", { name: "Ernakulam" })).toBe("Explore Ernakulam ›");
    expect(t("en", "district.later", {})).toBe("{name} comes after the pilot");
  });
});

describe("catalogues", () => {
  it("has every key in both languages, or in shared.json: a browser loads one language only (#239)", () => {
    expect(Object.keys(ml).sort()).toEqual(Object.keys(en).sort());
    expect(Object.keys(shared.en).filter((key) => key in en)).toEqual([]);
    expect(Object.keys(shared.ml).filter((key) => !(key in shared.en))).toEqual([]);
  });

  it("keeps the same placeholders in both languages", () => {
    for (const [key, text] of Object.entries({ ...ml, ...shared.ml })) {
      expect(placeholders(text), key).toEqual(placeholders({ ...en, ...shared.en }[key as keyof typeof en]));
    }
  });

  it("never says spent or utilised (money-words rule), except the Spent amount of a project (#101) and a fund (#135)", () => {
    const projectSpent = ["records.project.spent", "records.project.spentSource"];
    const all = [en, ml, shared.en, shared.ml].flatMap((m) => Object.entries(m).filter(([key]) => !projectSpent.includes(key)).map(([, text]) => text)).join("\n");
    expect(all).not.toMatch(/\b(spent|utili[sz]ed)\b/i);
  });
});

describe("paths", () => {
  it("serves English at the bare path and Malayalam under /ml", () => {
    expect(localePath("en", "/")).toBe("/");
    expect(localePath("ml", "/")).toBe("/ml");
    expect(localePath("ml", "/why")).toBe("/ml/why");
  });

  it("strips the language prefix", () => {
    expect(basePath("/ml")).toBe("/");
    expect(basePath("/ml/why")).toBe("/why");
    expect(basePath("/en")).toBe("/");
    expect(basePath("/mlx")).toBe("/mlx");
    expect(basePath("/")).toBe("/");
  });

  it("recognises the two languages", () => {
    expect(isLang("ml")).toBe(true);
    expect(isLang("fr")).toBe(false);
  });
});
