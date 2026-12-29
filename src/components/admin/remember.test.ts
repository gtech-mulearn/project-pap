// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { forgetRemembered, lastList, lastSource, rememberList, rememberSource } from "./remember";
import { emptySource } from "./SourceBox";

beforeEach(() => sessionStorage.clear());

describe("the way back to a list", () => {
  it("is the list as it was left, else the plain list", () => {
    expect(lastList("/admin?kind=work")).toBe("/admin?kind=work");
    rememberList("/admin?kind=work", "/admin?kind=work&q=road&page=3");
    rememberList("/admin/people", "/admin/people?view=noml");
    expect(lastList("/admin?kind=work")).toBe("/admin?kind=work&q=road&page=3");
    expect(lastList("/admin/people")).toBe("/admin/people?view=noml");
    expect(lastList("/admin?kind=party")).toBe("/admin?kind=party");
  });

  it("never leads anywhere but that list", () => {
    rememberList("/admin?kind=work", "https://example.org");
    expect(lastList("/admin?kind=work")).toBe("/admin?kind=work");
    rememberList("/admin?kind=work", "/admin?kind=work_order");
    expect(lastList("/admin?kind=work")).toBe("/admin?kind=work");
    sessionStorage.setItem("pap-console-lists", "{broken");
    expect(lastList("/admin?kind=work")).toBe("/admin?kind=work");
  });
});

describe("the last source", () => {
  it("is kept without its page, and never as 'same source'", () => {
    rememberSource({ ...emptySource("keep"), page: "4" });
    expect(lastSource()).toBeNull();
    rememberSource({ ...emptySource("existing"), id: "SRC1", idLabel: "Order 1", page: "4" });
    expect(lastSource()).toMatchObject({ mode: "existing", id: "SRC1", page: "" });
    forgetRemembered();
    expect(lastSource()).toBeNull();
  });
});
