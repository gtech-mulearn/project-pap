// The mock PAP API for the E2E tests: answers GET /api/v1/* from fixtures.json and nothing else. It never forwards a
// request. One it has no fixture for gets a 501 and is remembered, so global-setup.ts fails the run and names it.
// Fixtures marked "synthetic" are made up for UI testing (listed in docs/GIT_WORKFLOW.md); the marker is never sent.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";

const PREFIX = "/api/v1";
const fixtures = JSON.parse(readFileSync(new URL("./fixtures.json", import.meta.url), "utf8"));
const answered = new Set();
const unhandled = new Set();

/** "/places?type=local_body": decoded, parameters sorted, paging left out (it is applied to the fixture's rows). */
function fixtureKey(url) {
  const query = [...url.searchParams]
    .filter(([name]) => name !== "limit" && name !== "offset")
    .map(([name, value]) => `${name}=${value}`)
    .sort()
    .join("&");
  return decodeURIComponent(url.pathname.slice(PREFIX.length)) + (query && `?${query}`);
}

function answer(method, url) {
  const key = fixtureKey(url);
  const fixture = method === "GET" && url.pathname.startsWith(`${PREFIX}/`) ? fixtures[key] : undefined;
  if (!fixture) {
    unhandled.add(`${method} ${key}`);
    return { status: 501, has_error: true, data: null, meta: {}, error: { code: "no_fixture", message: `No fixture for ${method} ${key}` } };
  }
  answered.add(key);
  let { data } = fixture;
  const meta = { lang: "en", ...fixture.meta };
  const limit = Number(url.searchParams.get("limit"));
  if (Array.isArray(data) && limit > 0) {
    const offset = Number(url.searchParams.get("offset"));
    Object.assign(meta, { limit, offset, total: data.length });
    data = data.slice(offset, offset + limit);
  }
  return { status: 200, has_error: false, data, meta, error: null };
}

const port = Number(process.argv[2]);
createServer((request, response) => {
  const url = new URL(request.url, `http://127.0.0.1:${port}`);
  const body = url.pathname === "/__status" ? { answered: [...answered], unhandled: [...unhandled] } : answer(request.method, url);
  response.writeHead(body.status ?? 200, { "Content-Type": "application/json" });
  response.end(JSON.stringify(body));
}).listen(port, "127.0.0.1");
