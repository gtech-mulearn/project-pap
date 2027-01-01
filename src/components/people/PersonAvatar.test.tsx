// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PersonAvatar } from "./PersonAvatar";

afterEach(cleanup);

describe("PersonAvatar without a photo (#237)", () => {
  it("shows the person's initials, hidden from screen readers: the name is printed beside it", () => {
    render(<PersonAvatar name="Adv. K. K. Satheesan" />);
    expect(screen.getByText("KS").closest("[aria-hidden]")).toBeTruthy();
  });

  it("takes the first letter of a Malayalam name, whole with its vowel sign", () => {
    render(<PersonAvatar name="വി. ഡി. സതീശൻ" />);
    expect(screen.getByText("വി")).toBeTruthy();
  });

  it("shows a person icon when the name is missing", () => {
    const { container } = render(<PersonAvatar name="" />);
    expect(container.querySelector("svg")).toBeTruthy();
    expect(container.textContent).toBe("");
  });

  it("shows a count as it is", () => {
    const { container } = render(<PersonAvatar count="42" />);
    expect(container.textContent).toBe("42");
  });
});
