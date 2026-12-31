// Load test (#227): readers opening a mix of 20 pages at once. It puts real load on the site: agree a time first.
//   npm run test:load -- https://the-site.example [readers=50] [seconds=30]
// Times are for the whole HTML page, without pictures and scripts. Exits with 1 when a page fails or the 95th percentile is over 3 s.
const [site, readers = "50", seconds = "30"] = process.argv.slice(2);
if (!site) {
  console.error("Usage: npm run test:load -- <site address> [readers] [seconds]");
  process.exit(2);
}
const PATHS = ["/", "/about", "/browse", "/browse?category=people", "/browse?category=money", "/results", "/changes", "/district/ernakulam", "/place/kalamassery", "/mp/hibi-eden", "/mp/hibi-eden/projects", "/mp/hibi-eden/funds", "/mp/benny-behanan"];
const PAGES = [...PATHS, ...["", "/mp/hibi-eden", "/mp/hibi-eden/projects", "/mp/hibi-eden/funds", "/place/kalamassery", "/browse", "/district/ernakulam"].map((path) => `/ml${path}`)];

const results = [];
const end = Date.now() + Number(seconds) * 1000;

async function reader(n) {
  for (let i = n; Date.now() < end; i++) {
    const page = PAGES[i % PAGES.length];
    const start = performance.now();
    let problem = "";
    let cache = "none";
    try {
      const response = await fetch(new URL(page, site), { signal: AbortSignal.timeout(60_000) });
      const html = await response.text();
      cache = response.headers.get("cf-cache-status") ?? "none";
      if (response.status !== 200) problem = `status ${response.status}`;
      else if (html.includes("data-load-error")) problem = "error view";
    } catch (error) {
      problem = error.name;
    }
    results.push({ page, ms: performance.now() - start, problem, cache });
    await new Promise((next) => setTimeout(next, 1000)); // a very quick reader
  }
}

await Promise.all(Array.from({ length: Number(readers) }, (_, n) => reader(n)));

const times = results.map(({ ms }) => ms).sort((a, b) => a - b);
const at = (share) => `${(times[Math.min(times.length - 1, Math.floor(times.length * share))] / 1000).toFixed(2)} s`;
const count = (values) => Object.entries(Object.groupBy(values, (value) => value)).map(([value, all]) => `${value} ${all.length}`).join(", ") || "none";
const failed = results.filter(({ problem }) => problem);
console.log(`${readers} readers, ${PAGES.length} pages, ${results.length} page loads
Half open within ${at(0.5)}, 95% within ${at(0.95)}, slowest ${at(1)}
Failed: ${failed.length} (${count(failed.map(({ page, problem }) => `${page}: ${problem}`))})
Cache: ${count(results.map(({ cache }) => cache))}`);
if (failed.length > 0 || times[Math.floor(times.length * 0.95)] > 3000) process.exitCode = 1;
