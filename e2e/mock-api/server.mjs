// The mock PAP API for the E2E tests: answers GET /api/v1/* from fixtures.json, and tells the staff console nobody is signed in. It never forwards a
// request. One it has no fixture for gets a 501 and is remembered, so global-setup.ts fails the run and names it.
// A fixture holds `data` (and `meta`, and `links` to a next page), or a `status` and `error` for an error answer, or `same_as`: another fixture's key.
// Fixtures marked "synthetic" are made up for UI testing (listed in docs/GIT_WORKFLOW.md); the marker is never sent.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";

const PREFIX = "/api/v1";
const fixtures = JSON.parse(readFileSync(new URL("./fixtures.json", import.meta.url), "utf8"));
const answered = new Set();
const unhandled = new Set();

/** Parameters applied to a fixture's rows; the promise and works lists have more. */
const MORE_FILTERS = { [`${PREFIX}/promises`]: ["topic", "place"], [`${PREFIX}/works`]: ["fy", "fund"] };
const rowFilters = (url) => ["limit", "offset", "status", ...(MORE_FILTERS[url.pathname] ?? [])];

/** "/places?type=local_body": decoded, parameters sorted, without the row filters. */
function fixtureKey(url) {
  const query = [...url.searchParams]
    .filter(([name]) => !rowFilters(url).includes(name))
    .map(([name, value]) => `${name}=${value}`)
    .sort()
    .join("&");
  return decodeURIComponent(url.pathname.slice(PREFIX.length)) + (query && `?${query}`);
}

/** GET /places?slug=: the rows with that slug in the place lists; undefined (no fixture) when there is none. */
function placesBySlug(slug) {
  const lists = ["lok_sabha_constituency", "assembly_constituency", "local_body"].map((type) => fixtures[`/places?type=${type}`].data);
  const data = lists.flat().filter((place) => place.slug === slug);
  return data.length > 0 ? { data } : undefined;
}

function findFixture(key) {
  const slug = key.match(/^\/places\?slug=([^&]+)$/)?.[1];
  // A person whose proposed works have no fixture proposed none, as every MLA in the real API.
  const none = key.startsWith("/works?proposed_by=") ? { data: [] } : undefined;
  // The works in a place that one person proposed.
  const [, inPlace, proposer] = key.match(/^(\/works\?place=[^&]+)&proposed_by=(.+)$/) ?? [];
  if (inPlace && fixtures[inPlace]) return { data: fixtures[inPlace].data.filter((row) => row.proposed_by?.id === proposer) };
  const fixture = slug ? placesBySlug(slug) : (fixtures[key] ?? none);
  return fixture?.same_as ? fixtures[fixture.same_as] : fixture;
}

function answer(method, url) {
  if (method === "GET" && url.pathname === "/staff/v1/auth/me") {
    return { status: 401, has_error: true, data: null, meta: {}, error: { code: "unauthorised", message: "Not signed in.", details: null } };
  }
  const key = fixtureKey(url);
  const fixture = method === "GET" && url.pathname.startsWith(`${PREFIX}/`) ? findFixture(key) : undefined;
  if (!fixture) {
    unhandled.add(`${method} ${key}`);
    return { status: 501, has_error: true, data: null, meta: {}, error: { code: "no_fixture", message: `No fixture for ${method} ${key}` } };
  }
  answered.add(key);
  if (fixture.error) return { status: fixture.status, has_error: true, data: null, meta: {}, error: fixture.error };
  let { data, meta: fixtureMeta } = fixture;
  if (url.pathname === `${PREFIX}/promises`) {
    const [topic, place] = ["topic", "place"].map((name) => url.searchParams.get(name));
    // `places` is this mock's own field, as list rows of the real API name no place: it is never sent.
    data = data
      .filter((row) => (!topic || row.topic?.code === topic) && (!place || row.places?.includes(place)))
      .map((row) => ({ ...row, places: undefined }));
    // Counted before the status filter, as the API does.
    const status_counts = {};
    for (const row of data) status_counts[row.status] = (status_counts[row.status] ?? 0) + 1;
    fixtureMeta = { ...fixtureMeta, status_counts };
  }
  const status = url.searchParams.get("status");
  const fy = url.pathname === `${PREFIX}/works` && url.searchParams.get("fy");
  if (fy) data = data.filter((row) => String(row.financial_year_start) === fy);
  if (status) data = data.filter((row) => row.status === status);
  const fund = url.pathname === `${PREFIX}/works` && url.searchParams.get("fund");
  if (fund) data = data.filter((row) => row.fund?.group === fund);
  if (url.pathname === `${PREFIX}/works` && (fy || status)) {
    const amounts = data.flatMap((row) => row.sanctioned_paise ?? []);
    fixtureMeta = { totals: { sanctioned_paise: amounts.length > 0 ? amounts.reduce((a, b) => a + b) : null, works_left_out: 0 } };
  }
  const meta = { lang: "en", ...fixtureMeta };
  const limit = Number(url.searchParams.get("limit"));
  if (Array.isArray(data) && limit > 0) {
    const offset = Number(url.searchParams.get("offset"));
    Object.assign(meta, { limit, offset, total: data.length });
    data = data.slice(offset, offset + limit);
  }
  return { status: 200, has_error: false, as_of: "2026-12-28", data, meta, links: fixture.links, error: null };
}

const port = Number(process.argv[2]);
createServer((request, response) => {
  const url = new URL(request.url, `http://127.0.0.1:${port}`);
  // A stored staff file: not JSON, and with the API's own policy (headers.spec.ts).
  if (request.method === "GET" && /^\/staff\/v1\/documents\/[^/]+\/file$/.test(url.pathname)) {
    response.writeHead(200, { "Content-Type": "application/pdf", "Content-Security-Policy": "sandbox", "X-Content-Type-Options": "nosniff" });
    return response.end("%PDF-1.4");
  }
  const body = url.pathname === "/__status" ? { answered: [...answered], unhandled: [...unhandled] } : answer(request.method, url);
  response.writeHead(body.status ?? 200, { "Content-Type": "application/json" });
  response.end(JSON.stringify(body));
}).listen(port, "127.0.0.1");
