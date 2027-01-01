import { expect, it } from "vitest";
import { textLang } from "./text-lang";

it("marks Malayalam text on an English page only (#234)", () => {
  expect(textLang("കുടിവെള്ള എ.ടി.എം", "en")).toBe("ml");
  expect(textLang("Water ATM", "en")).toBeUndefined();
  expect(textLang("കുടിവെള്ള എ.ടി.എം", "ml")).toBeUndefined();
  expect(textLang(null, "en")).toBeUndefined();
});
