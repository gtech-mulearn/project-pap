import { expect as baseExpect, type Page } from "@playwright/test";
import { MOCK_API_ORIGIN } from "../playwright.config";
import { test } from "./hydrated-test";

// Local mock API data (e2e/mock-api, never a real backend): person pages look one person up, and the Manifesto tab
// loads its promises a page at a time (#46). Each page and each "Show more" calls the mock API.
const expect = baseExpect.configure({ timeout: 15_000 });
test.describe.configure({ timeout: 120_000 });
const MANIFESTO = "/mp/hibi-eden/manifesto";
const CLEAR = { en: "Clear filters", ml: "ഫിൽട്ടറുകൾ നീക്കുക" };

const promiseRows = (page: Page) => page.locator('section[aria-labelledby="promises"] li');
const showMore = (page: Page) => page.getByRole("button", { name: "Show more" });

/** The term's promise count from the tab's heading ("349 promises for Ernakulam"). */
async function termTotal(page: Page) {
  const heading = page.getByRole("heading", { level: 2, name: /promises for Ernakulam/ });
  await expect(heading).toBeVisible();
  return Number((await heading.innerText()).match(/\d+/)![0]);
}

// React used to drop some clicks (patches/next+15.5.29.patch): the page answered but never opened. One click each, no retry.
test.describe("a click always opens the page (#177)", () => {
  test.use({ serviceWorkers: "block" }); // a request made through one would not reach page.route()
  const TABS = ["manifesto", "projects", "position"].map((tab) => `/mp/hibi-eden/${tab}`);

  for (const prefix of ["", "/ml"]) {
    test(`${prefix}/mp/hibi-eden: tab after tab, then Clear filters`, async ({ page }) => {
      // Pages loaded ahead of a click: only the tabs, as the mock API has no records for most others.
      await page.route("**/*", (route) => {
        const ahead = route.request().headers()["next-router-prefetch"];
        return ahead && !TABS.some((tab) => new URL(route.request().url()).pathname === prefix + tab) ? route.abort() : route.fallback();
      });
      await page.goto(`${prefix}/mp/hibi-eden/position`);
      for (const tab of [...TABS, ...TABS]) {
        await page.getByRole("main").locator(`nav a[href="${prefix}${tab}"]`).click();
        await expect(page).toHaveURL(prefix + tab);
      }

      for (let i = 0; i < 3; i++) {
        await page.goto(`${prefix}/browse?category=money&year=2025`);
        await page.getByRole("link", { name: prefix ? CLEAR.ml : CLEAR.en, exact: true }).click();
        await expect(page).toHaveURL(`${prefix}/browse?category=money`);
      }
    });
  }
});

test.describe("person pages (#46)", () => {
  test("the Manifesto tab shows 25 promises, then the rest a page at a time", async ({ page }) => {
    const response = await page.goto(MANIFESTO);
    expect(response?.status()).toBe(200);
    const total = await termTotal(page);
    expect(total).toBeGreaterThan(25);
    await expect(promiseRows(page)).toHaveCount(25);

    await showMore(page).click();
    await expect(promiseRows(page)).toHaveCount(Math.min(50, total));
    while (await showMore(page).isVisible()) {
      const before = await promiseRows(page).count();
      await showMore(page).click();
      await expect(promiseRows(page)).not.toHaveCount(before);
    }
    await expect(promiseRows(page)).toHaveCount(total);
  });

  test("a status asks the API for that status, and All goes back", async ({ page }) => {
    await page.goto(MANIFESTO);
    const total = await termTotal(page);
    await page.getByRole("radio", { name: /^No official record yet/ }).click();
    await expect(promiseRows(page)).toHaveCount(25);
    await expect(promiseRows(page).getByText("No official record yet")).toHaveCount(25);
    await page.getByRole("button", { name: `All ${total} ›` }).click();
    await expect(page.getByRole("radio", { name: /^No official record yet/ })).toHaveAttribute("aria-checked", "false");
    await expect(promiseRows(page)).toHaveCount(25);
  });

  test("a topic shows as many promises as the API counts, and stays in the address (#133)", async ({ page }) => {
    const manifesto = encodeURIComponent("pap-manifesto:eci/in/2024-04/pc-general#pap-party:in/inc@en");
    const answer = await (await fetch(`${MOCK_API_ORIGIN}/api/v1/promises?manifesto=${manifesto}&topic=health&limit=1`)).json();
    const count: number = answer.meta.total;
    expect(count).toBeGreaterThan(25);

    await page.goto(MANIFESTO);
    const all = await termTotal(page);
    expect(count).toBeLessThan(all);
    const topic = page.getByRole("combobox", { name: "Topic" });
    await topic.selectOption("health");
    const narrowed = page.getByRole("heading", { level: 2, name: `${count} promises for Ernakulam`, exact: true });
    await expect(narrowed).toBeVisible();
    await expect(page).toHaveURL(/\/manifesto\?topic=health$/);
    await showMore(page).click();
    await expect(promiseRows(page)).toHaveCount(count);
    await expect(promiseRows(page).getByText("Health", { exact: true })).toHaveCount(count);

    // A refresh, a status, the other language and Back all keep it.
    await page.reload();
    await expect(narrowed).toBeVisible();
    await expect(topic).toHaveValue("health");
    await page.getByRole("radio", { name: /^In progress/ }).click();
    await expect(page).toHaveURL(/\?topic=health&status=in_progress$/);
    await expect(promiseRows(page)).toHaveCount(answer.meta.status_counts.in_progress);
    await page.getByRole("link", { name: "മലയാളം" }).first().click();
    await expect(page).toHaveURL(/\/ml\/mp\/hibi-eden\/manifesto\?topic=health&status=in_progress$/);
    await expect(page.getByRole("combobox", { name: "വിഷയം" })).toHaveValue("health");
    await expect(promiseRows(page)).toHaveCount(answer.meta.status_counts.in_progress);
    await page.goBack();
    await expect(page).toHaveURL(/hibi-eden\/manifesto\?topic=health&status=in_progress$/);
    await page.goBack();
    await expect(narrowed).toBeVisible();
  });

  test("the seat filters promises that name it, in both languages (#133)", async ({ page }) => {
    for (const [path, label] of [[MANIFESTO, "Place"], [`/ml${MANIFESTO}`, "സ്ഥലം"]] as const) {
      await page.goto(path);
      await page.getByRole("combobox", { name: label }).selectOption("pc-12");
      await expect(promiseRows(page)).toHaveCount(12);
      await expect(page).toHaveURL(/\?place=pc-12$/);
    }
  });

  test("a topic without promises says so, and Clear filters goes back (#133)", async ({ page }) => {
    await page.goto(`${MANIFESTO}?topic=roads`);
    await expect(page.getByText("No records match these filters.", { exact: false })).toBeVisible();
    await page.getByRole("button", { name: "Clear filters" }).press("Enter");
    await expect(page.getByRole("combobox", { name: "Topic" })).toBeFocused();
    await expect(promiseRows(page)).toHaveCount(25);
    await expect(page).toHaveURL(/\/manifesto$/);
  });

  test("renders the Manifesto tab in Malayalam", async ({ page }) => {
    const response = await page.goto(`/ml${MANIFESTO}`);
    expect(response?.status()).toBe(200);
    await expect(page.locator("html")).toHaveAttribute("lang", "ml");
    await expect(promiseRows(page)).toHaveCount(25);
  });

  for (const [lang, prefix, title] of [
    ["English", "", "Test work with no place (synthetic)"],
    ["Malayalam", "/ml", "സ്ഥലം രേഖപ്പെടുത്താത്ത പരീക്ഷണ പ്രവൃത്തി (സാങ്കൽപ്പികം)"],
  ]) {
    test(`an MP's Projects tab counts and opens a work with no place, in ${lang} (#192)`, async ({ page }) => {
      await page.goto(`${prefix}/mp/hibi-eden/projects`);
      const rows = page.locator(`main li a[href^="${prefix}/projects/"]`);
      await expect(rows.filter({ hasText: title })).toHaveCount(1);
      const count = await rows.count();
      await expect(page.locator(`main nav a[href="${prefix}/mp/hibi-eden/projects"]`)).toContainText(String(count));
      await expect(page.getByRole("heading", { level: 2, name: `· ${count}` })).toBeVisible();
      await rows.filter({ hasText: title }).click();
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    });
  }

  test("a slug a duplicate record also has still opens the one person in office", async ({ page }) => {
    for (const [path, name] of [["/mla/anwar-sadath", "Anwar Sadath"], ["/mp/hibi-eden", "Hibi Eden"]] as const) {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    }
  });

  test("an MLA who is also Chief Minister shows both offices, each with its source (#49)", async ({ page }) => {
    const response = await page.goto("/mla/v-d-satheesan");
    expect(response?.status()).toBe(200);
    const main = page.getByRole("main");
    await expect(main.getByText("MLA · Paravur")).toBeVisible();
    await expect(main.getByText("Chief Minister · Keralam")).toBeVisible();
    await expect(main.getByRole("link", { name: "Council of Ministers, Kerala (16th KLA)" })).toHaveCount(2);
  });

  test("a person with two elections shows both, newest first, each linking its result (#131)", async ({ page }) => {
    await page.goto("/mp/hibi-eden/position");
    const cards = page.getByRole("region", { name: "Elections" }).getByRole("link");
    await expect(cards).toHaveCount(2);
    await expect(cards.first()).toHaveAccessibleName("2024 Lok Sabha · Ernakulam · INC Total votes polled 9,11,035 Votes received 4,82,317 Won by 2,50,385");
    await expect(cards.last()).toHaveAccessibleName("2019 Lok Sabha · Ernakulam · INC Total votes polled 9,67,203 Votes received 4,91,263 Won by 1,69,153");
    await expect(cards.first()).toHaveAttribute("href", /^\/results\/pap-contest.*2024/);
    await expect(cards.last()).toHaveAttribute("href", /^\/results\/pap-contest.*2019/);
  });

  test("a name two people in office share asks which person, and each links by ID", async ({ page }) => {
    const response = await page.goto("/member/seena");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: "Which person?" })).toBeVisible();
    const links = page.getByRole("main").locator('a[href*="pap-person"]');
    await expect(links).toHaveCount(2);
    await links.first().click();
    await expect(page).toHaveURL(/pap-person/);
    await expect(page.getByRole("heading", { level: 1, name: "Seena" })).toBeVisible();
  });

  test("an unknown person or address is not found, in both languages (#64)", async ({ page }) => {
    for (const path of ["/mp/not-a-person", "/ml/mp/not-a-person", "/candidate/not-a-person", "/ml/candidate/not-a-person/manifesto", "/browse/nonsense"]) {
      const response = await page.goto(path);
      expect(response?.status()).toBe(404);
    }
  });

  test("search links a shared name by ID and a unique one by slug", async ({ page }) => {
    await page.goto("/search?q=seena");
    await expect(page.getByRole("heading", { level: 1, name: "Results for “seena”" })).toBeVisible();
    const hrefs = await page.getByRole("main").locator("a").evaluateAll((as) => as.map((a) => a.getAttribute("href") ?? ""));
    expect(hrefs.some((h) => /\/(member|president)\/pap-person/.test(h))).toBe(true);
    expect(hrefs).toContain("/councillor/seena-teacher");
  });

  test("a ward page still names its people", async ({ page }) => {
    const response = await page.goto("/ward/kalamassery-municipality-2025-ward-1");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: /^Who represents/ })).toBeVisible();
  });
});

test.describe("who represents a Kochi ward (#130)", () => {
  const TWO_SEATS = /This ward lies in two Assembly seats|രണ്ട് നിയമസഭാ മണ്ഡലങ്ങളിലായി/;
  test.use({ serviceWorkers: "block" }); // a request made through one would not reach page.route()
  for (const [prefix, number, name, since] of [
    ["", "Ward 33", "PALARIVATTAM", "Since 21 Dec 2025"],
    ["/ml", "വാർഡ് 33", "പാലാരിവട്ടം", "21 ഡിസം 2025 മുതൽ"],
  ]) {
    test(`${prefix}/ward/…-ward-33 names one ward member, one MLA and one MP, each with a start date and source`, async ({ page }) => {
      // Not the pages behind the links: the mock API has no records for most of them.
      await page.route(/[?&]_rsc=/, (route) => route.abort());
      const response = await page.goto(`${prefix}/ward/kochi-corporation-2025-ward-33`);
      expect(response?.status()).toBe(200);
      const main = page.getByRole("main");
      await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
      await expect(main.getByText(number, { exact: true })).toBeVisible();
      await expect(main.getByText(since)).toHaveCount(1);
      const rows = main.getByRole("region", { name }).getByRole("listitem");
      for (const office of ["councillor", "mla", "mp"]) {
        const row = rows.filter({ has: page.locator(`a[href^="${prefix}/${office}/"]`) });
        await expect(row).toHaveCount(1);
        await expect(row.locator(`a[href^="${prefix}/source/"]`)).toHaveCount(1);
        await expect(row.getByText(/20\d\d/)).toBeVisible();
      }
      await expect(main.getByText(TWO_SEATS)).toHaveCount(0);
    });
  }

  for (const [prefix, name] of [["", "STADIUM"], ["/ml", "സ്റ്റേഡിയം"]]) {
    test(`${prefix}/ward/…-ward-34 lies in two seats: it lists both MLAs and says why`, async ({ page }) => {
      await page.route(/[?&]_rsc=/, (route) => route.abort());
      const response = await page.goto(`${prefix}/ward/kochi-corporation-2025-ward-34`);
      expect(response?.status()).toBe(200);
      const people = page.getByRole("region", { name });
      await expect(people.locator(`li a[href^="${prefix}/mla/"]`)).toHaveCount(2);
      await expect(people.getByText(TWO_SEATS)).toBeVisible();
    });
  }
});

test.describe("language switch (#55)", () => {
  // #55: a prefetch of a 404 stayed open (Next never reads its body), and the toggle's prefetch flipped the cookie.
  test("the 404 page's language switch leaves no request open", async ({ page }) => {
    await page.goto("/mp/not-a-person");
    await page.waitForLoadState("networkidle", { timeout: 10_000 });
  });

  test("viewing an English page keeps the English language cookie", async ({ page }) => {
    await page.goto("/about");
    await page.waitForLoadState("networkidle", { timeout: 10_000 });
    const lang = (await page.context().cookies()).find((cookie) => cookie.name === "lang");
    expect(lang?.value).toBe("en");
  });
});
