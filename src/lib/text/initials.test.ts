import { describe, expect, it } from "vitest";
import { initials } from "./initials";

describe("initials", () => {
  it("takes the first and last words", () => {
    expect(initials("V.E Abdul Gafoor")).toBe("VG");
    expect(initials("Hibi Eden")).toBe("HE");
  });

  it("handles one word and empty names", () => {
    expect(initials("uma")).toBe("U");
    expect(initials("  ")).toBe("");
  });

  it.each([
    ["K. K. Satheesan", "KS"],
    ["E.T.Taison Master", "EM"],
    ["Sajith K A", "SA"],
    ["Dr", ""],
  ])("handles initials in a name: %s", (name, expected) => expect(initials(name)).toBe(expected));

  it.each(["P. L. Babu", "Adv. P. L. Babu", "ADV.P.L Babu", "Dr. P. L. Babu", "Shri P. L. Babu", "Smt. P. L. Babu", "Adv. Dr. P. L. Babu"])(
    "gives one person the same initials with or without a title: %s",
    (name) => expect(initials(name)).toBe("PB"),
  );

  it("only skips a whole word before the name", () => {
    expect(initials("Sreedharan")).toBe("S");
    expect(initials("Drisya Advaith")).toBe("DA");
  });

  it("leaves out another name in brackets", () => {
    expect(initials("Sebastian V J (Joshy)")).toBe("SJ");
    expect(initials("Paul K T(Polachan)")).toBe("PT");
    expect(initials("Juby (Juban Jhon)")).toBe("J");
  });

  it.each([
    ["വി. ഡി. സതീശൻ", "വി"],
    ["ഹൈബി ഈഡൻ", "ഹൈ"],
    ["അഡ്വ. പി. എല്‍ ബാബു", "പി"],
    ["ശ്രീ ശ്രീധരൻ", "ശ്രീ"],
    ["പ്രതാപൻ", "പ്ര"],
    ["കൃഷ്ണൻ", "കൃ"],
  ])("takes one Malayalam letter, whole with its vowel sign: %s", (name, expected) => expect(initials(name)).toBe(expected));
});
