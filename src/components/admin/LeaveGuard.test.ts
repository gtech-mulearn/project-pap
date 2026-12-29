// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { leavesTo } from "./LeaveGuard";

const here = { href: "http://localhost/admin/record?id=1&edit=1", origin: "http://localhost", pathname: "/admin/record", search: "?id=1&edit=1" } as Location;
const click = (html: string, keys: Partial<MouseEvent> = {}) => {
  document.body.innerHTML = html;
  return { target: document.querySelector("i") ?? document.querySelector("a"), button: 0, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, ...keys } as MouseEvent;
};

describe("clicks that leave a form", () => {
  it("asks for a link in this tab, also when its icon was clicked", () => {
    expect(leavesTo(click('<a href="http://localhost/admin/people?q=a"><i></i></a>'), here)).toBe("/admin/people?q=a");
    expect(leavesTo(click('<a href="http://localhost/admin/record?id=1">Done editing</a>'), here)).toBe("/admin/record?id=1");
  });

  it("lets everything else through", () => {
    const link = '<a href="http://localhost/admin/people">x</a>';
    expect(leavesTo(click(link, { ctrlKey: true }), here)).toBeNull();
    expect(leavesTo(click(link, { button: 1 }), here)).toBeNull();
    expect(leavesTo(click('<a target="_blank" href="http://localhost/admin/people">x</a>'), here)).toBeNull();
    expect(leavesTo(click('<a download href="http://localhost/file.csv">x</a>'), here)).toBeNull();
    expect(leavesTo(click('<a href="https://example.org/">x</a>'), here)).toBeNull();
    expect(leavesTo(click('<a href="http://localhost/admin/record?id=1&edit=1#main">x</a>'), here)).toBeNull();
    expect(leavesTo(click("<i>x</i>"), here)).toBeNull();
  });
});
