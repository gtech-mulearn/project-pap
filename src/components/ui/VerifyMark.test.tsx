// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { VerifyMark } from "./VerifyMark";

afterEach(cleanup);

describe("VerifyMark", () => {
  it("says what it means, in the reader's language, when given one", () => {
    render(<VerifyMark lang="ml" />);
    expect(screen.getByText("സ്വതന്ത്ര പരിശോധന കാത്തിരിക്കുന്നു")).toBeTruthy();
    expect(screen.getByTitle("സ്വതന്ത്ര പരിശോധന കാത്തിരിക്കുന്നു")).toBeTruthy();
  });

  it("stays silent without a language (the caller adds the words)", () => {
    const { container } = render(<VerifyMark />);
    expect(container.textContent).toBe("?");
    expect(container.querySelector("[aria-hidden]")).toBeTruthy();
  });
});
