// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { Component, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { personFixture } from "@/lib/person/person.fixture";

// The browser asks for a tab's data through these Server Functions; here every one fails, as when the API is down.
const actions = vi.hoisted(() => ({
  fetchPersonOverview: vi.fn(),
  fetchPersonPromisePage: vi.fn(),
  fetchPersonProjects: vi.fn(),
  fetchPersonFunds: vi.fn(),
  fetchPersonSources: vi.fn(),
}));
vi.mock("@/lib/person/actions", () => actions);
vi.mock("next/navigation", () => ({ usePathname: () => "/", useSearchParams: () => new URLSearchParams(), useRouter: () => ({ push: () => {}, back: () => {} }) }));
vi.mock("@/components/reader", () => ({ FeedbackLink: () => null, ReaderLinks: () => null }));

const { PersonManifestoView, PersonProjectsView, PersonFundsView, PersonSourcesView } = await import(".");

/** Stands in for [lang]/error.tsx, the boundary Next puts around the page. */
class ErrorPage extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <p role="alert">This page could not be loaded. Try again</p> : this.props.children;
  }
}

// Every tab's data is "added" for this person, so each view asks for it.
const person = { ...personFixture, promisesAdded: true, projectCount: 12, sourceCount: 3 };
const NOT_ADDED = /not been added|been added for .* yet/;

function renderTab(View: (props: { lang: "en"; slug: string }) => ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(["person", person.slug], person);
  return render(
    <QueryClientProvider client={client}>
      <ErrorPage>
        <View lang="en" slug={person.slug} />
      </ErrorPage>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {}); // React logs the error the boundary catches
  for (const fn of Object.values(actions)) fn.mockRejectedValue(new Error("The data service could not be reached."));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("a tab whose data fails to load says so, never 'not added yet' (#103)", () => {
  it.each([
    ["Manifesto", PersonManifestoView],
    ["Projects", PersonProjectsView],
    ["Funds", PersonFundsView],
    ["Sources", PersonSourcesView],
  ])("%s", async (_tab, View) => {
    renderTab(View);
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(document.body.textContent).not.toMatch(NOT_ADDED);
  });

  it("Funds: failed works hide the projects row, not the funds", async () => {
    const fund = { id: "adf-26", year: 2026, fund: { id: "adf-26", group: "mla", name: { en: "Asset development fund" } } };
    actions.fetchPersonFunds.mockResolvedValue({
      funds: [{ ...fund, allocatedPaise: 5_00_00_000_00, sanctionedPaise: null, releasedPaise: null, amounts: [] }],
      missing: null,
    });
    renderTab(PersonFundsView);
    expect(await screen.findByRole("heading", { name: "Asset development fund" })).toBeTruthy();
    await waitFor(() => expect(actions.fetchPersonProjects).toHaveBeenCalled());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("link", { name: /projects from these funds/ })).toBeNull();
  });

  it("still says 'not added yet' when the API answers that funds are not added", async () => {
    actions.fetchPersonFunds.mockResolvedValue({ funds: null, missing: null });
    actions.fetchPersonProjects.mockResolvedValue([]);
    renderTab(PersonFundsView);
    expect(await screen.findByText(NOT_ADDED)).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
