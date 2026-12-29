# Project progress — Political Accountability Platform

Frontend-only Next.js build of the Figma file **Political Accountability Platform (MVP design)**, page **Kerala first (v5)** (node `191:77`). That page is the visual source for every screen except **01 Home**, which follows page **Kerala first (v3)** (node `10:2`) at the owner's request (24 Nov 2026). No other v3 or older design is used.

> **29 Dec 2026 (#127):** the old v5 pages (`src/app/(v5)`), their components and all sample data were deleted. The
> live site is `src/app/[lang]` (V6), filled from the PAP API. The table and the section notes below that describe v5
> screens, `src/data/*` mock files or `components/sections/{place,person,funds}` are kept as history only; the old
> addresses still redirect (`src/middleware.ts`). `npm run knip` (also in CI) fails on unused files, exports and packages.

| # | Screen | Route | Status |
|---|---|---|---|
| 01 | A – Find → Home (v3) | `/` | 🟡 Rebuilt from v3, awaiting review (24 Nov 2026); v5 version approved 18 Nov 2026 |
| 02 | A – Find → Search results | `/search?q=…` | ✅ Approved (18 Nov 2026) |
| 03 | B – Places → Browse by place | `/browse` | ✅ Approved (23 Nov 2026) |
| 04 | B – Places → Assembly constituency | `/places/[slug]` | ✅ Approved (24 Nov 2026) |
| 05 | B – Places → Municipality | `/places/[slug]` | ✅ Approved (24 Nov 2026) |
| 06 | B – Places → Corporation | `/places/[slug]` | ✅ Approved (24 Nov 2026) |
| 07 | B – Places → Ward | `/wards/[slug]` | ✅ Approved (24 Nov 2026) |
| 23 | B – Places → Grama panchayat | `/places/[slug]` | 🟡 Built, awaiting review (24 Nov 2026) |
| — | B – Places → Lok Sabha constituency (04 template, not drawn in Figma) | `/places/ernakulam-lok-sabha` | 🟡 Built, awaiting owner review (3 Dec 2026) |
| 08–12 | C – Candidate profiles → MLA, MP, Mayor, Chairperson, Ward councillor | `/candidate/[slug]` | Merged into dev (PR #6, 24 Nov 2026) |
| 13 | C – Candidate profiles → Full declaration | `/candidate/[slug]/declaration` | Merged into dev (PR #6, 24 Nov 2026) |
| 22 | C – Candidate profiles → Niyamasabha questions | `/candidate/[slug]/questions?status=…` | Merged into dev (PR #6, 24 Nov 2026) |
| 14 | D – Manifestos → Manifesto | `/candidate/[slug]/manifesto` | 🟡 Built, awaiting review (24 Nov 2026); moved from `/people/…` — see Routes |
| 15 | D – Manifestos → Promise | `/candidate/[slug]/manifesto/[promise]` | 🟡 Built, awaiting review (24 Nov 2026); moved from `/people/…` — see Routes |
| 16 | E – Projects → Projects | `/projects?place=…` | 🟡 Built, awaiting review; merged into dev (PR #7) |
| 17 | E – Projects → Project | `/projects/[slug]` | 🟡 Built, awaiting review; merged into dev (PR #7) |
| 18 | F – Funds and debt → MLA funds | `/candidate/[slug]/funds?year=…` | 🟡 Built, in review (25 Nov 2026) |
| 19 | F – Funds and debt → Local body funds and debt | `/places/[slug]/funds?year=…` | 🟡 Built, in review (25 Nov 2026) |
| 24 | F – Funds and debt → MP fund (MPLADS) | `/candidate/[slug]/funds?year=…` | 🟡 Built, in review (25 Nov 2026) |
| 20 | G – Trust and help → Source record | `/source/[id]` | ✅ Approved (25 Nov 2026) |
| 21 | G – Trust and help → About | `/about` | 🟡 Built; PR #9 review changes applied (26 Nov 2026) |

## Stack

| Item | Version / choice |
|---|---|
| Framework | Next.js 15.5 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS v4 (tokens in `src/app/globals.css` `@theme`) |
| Fonts | `next/font/google`: Anek Latin and Anek Malayalam (400 / 700 / 800), the exact Figma families; IBM Plex Mono 400 (Figma "Mono/ID", record IDs, from 15) |
| Icons | Original Figma SVG exports (no Lucide icons needed so far) |
| Verification | Playwright (`@playwright/test`, Chromium) |

Run: `npm install`, then `npm run dev` (or `npm run build` + `npm start`). Then open http://localhost:3000.

Docker: `docker compose up --build`. Setup, progress and usage are in [`docs/DOCKER.md`](docs/DOCKER.md).

## V6 handoff assets and tokens (16 Dec 2026) — 🟡 built, awaiting review (not committed)

- Glyphs: one folder, `public/art/glyphs`, all byte-identical to `needed/svg` (the duplicate `public/glyphs` folder is gone; `art/Glyph` reads `/art/glyphs`). Maveli laugh is the official SVG, the running Maveli the official `maveli_run.webp` (same 440 × 387 picture, a sixth of the size).
- Tokens: `lively/verify` (#ffe27a) added; every ? mark uses `bg-verify` (Figma's ? fill). Other colours, radii, spacing, layout and motion were already in `globals.css`.
- Party colours: the place pages' party tag now follows `party-colours.json` (alliance colour, else the automatic colour), like `PartyChip`.
- i18n: 16 Malayalam strings that showed in English (district terms, panels, At a glance labels) taken from the pack.

## V6 everywhere: no link opens v5 (16 Dec 2026) — 🟡 built, awaiting review (not committed)

- **22 About** (Figma 595:113978, ML 595:114851) built at `/about` and `/ml/about` (`sections/about/AboutView`, on `RecordShell`). Copy from the V6 i18n pack (`about.*`); glyphs mohini1, mohini2 and maveli-welcome added from `needed/svg`. The frame's "Why this exists ›" pill is left out until 02 Why is built.
- **Why (02) and Design system (23)** are not built: their links are hidden in the site footer and the page footnote.
- **Middleware:** `/places/x` → `/place/x` and `/wards/x` → `/ward/x`; what is left of v5 redirects: `/projects?place=x` → `/place/x`, `/browse` and `/projects` → `/district/ernakulam`, the Figma sample pages → Home. The language comes from the cookie.
- **Person pages:** seat links (In charge here, the political position rows, the MP crumb) open the V6 place page.
- **Place pages:** "Projects in …" / "MP fund" opens the sitting MLA's or MP's Projects tab (there is no V6 projects list). It is hidden when the seat has no holder.
- **BounceLetters:** a word wider than its line breaks between letters (a long Malayalam title on a phone).
- **Verified:** a crawl of 400 V6 pages (en and ml) finds no link to v5 and no 404.

## V6 · 03 Search results (16 Dec 2026) — 🟡 built, awaiting review (not committed)

Figma Desktop/Phone · 03 Search results (595:40182, 595:40531; ML 595:40883, 595:41216) and 03b no match (595:42936,
595:43142; ML 595:43351, 595:43557). Replaces the V5 results page: `/search?q=` was V5 and `/ml/search?q=` was a 404,
so pressing Enter in Malayalam broke.

- Route `src/app/[lang]/search/page.tsx` (`/search?q=` English, `/ml/search?q=` Malayalam); middleware no longer sends
  `/search` to V5. No query → Home in that language; one letter → "Type at least 2 characters"; API failure → `PlaceError`.
- `SearchResultsView` (`src/components/sections/search/`): crumbs, the box with the query (`SearchBox initialQuery`, no
  location mark), "Results for “q”" + pookalam, "N · 2 people, 3 places", kind chips filtering in place (reset on a new
  search), blocks People (kathakali) / Places / Projects / Source records, two columns on desktop, one on phone; the query
  is marked in place and record titles (`LinkRow mark`). 03b: Maveli laugh card (`public/art/glyphs/maveli-laugh.svg`, official handoff glyph).
- Language: titles from the API's `en`/`ml` names; source and project rows link to `/ml/…` for Malayalam readers.
  `LanguageToggle` now keeps the query string (`?q=`, `?election=`, `?year=`) when switching language.
- Deviation: 03b's subtitle "0 ·" is shown as "0" (nothing follows the separator).
- Verified (dev and the standalone production build, Chrome): Jamal, Kala, Hibi, Bosco, Gafoor, Kalamassery, Kochi,
  Ernakulam and their Malayalam spellings, EN and ML; Home submit, re-search, chips, language toggle, Back, result
  clicks (place, MP, source) stay in the reader's language; no horizontal scroll at 1440 / 390; no page errors.
- Still V5: people who are not a sitting MLA or MP (`/candidate/<API id>`: councillors, chairpersons, presidents,
  candidates). Next round: Figma 15–15c, with role routes (`/mayor`, `/chairperson`, `/councillor`, …) instead of
  `/candidate`, as the owner asked.
- Backend: Malayalam names exist for assembly and Lok Sabha seats, not yet for local bodies (owner: loading from the
  sheet). `/search` is typo-tolerant enough that "zzzz" returns 9 people with "S" in their names.

## Search fix (16 Dec 2026) — 🟡 built, awaiting review (not committed)

Why Kala Unnikrishnan was found but did not open: `GET /search?q=kala unni` (200) returns her with the right ID, but
`GET /people/pap-person:01a241c1-dad1-7b17-a87a-c9f50da37db8` answers **500** `server_error` (backend: every
`/people/{id}` and `/places/{id}`). Some profiles still opened because Next's fetch cache served a person answer
saved on 15 Dec, before the 500s; Kala's page also needed `GET /places/{ward}` for its breadcrumb, never cached, so
it failed. The old suggestion route also read `/people/{id}` for every hit, so one 500 emptied the whole list.

- Suggestions: from the first character (one letter matched locally, because `/search` needs 2), 150 ms debounce,
  last list kept while typing; rows built from the search hit's own `roles` (no person detail); distinct loading,
  no-results and error rows (`search.loading|noResults|error`, EN + ML); `/api/search` answers 502 on failure.
- `role: "ward_member"` is labelled Member/Councillor by local body; the breadcrumb place is optional in `loadPerson`.
- `/en|ml/mla|mp/*` and `/en|ml/candidate/*` answered 404 in production (`NoFallbackError`: empty
  `generateStaticParams` + the `[lang]` layout's `dynamicParams = false`); the empty lists were removed.
- Backend: `/people/{id}` and `/places/{id}` 500; `/search` rejects 1-character queries.

## API v1.2 integration (16 Dec 2026) — 🟡 built, awaiting review (not committed)

Docs: `Dev-api-relase-v1.2.md`. On 16 Dec the dev server had v1.2 deployed only in part: list endpoints work (with
`head`), but `GET /places/{id}` and `GET /people/{id}` answer 500 for every ID (migration 0017 not applied), and
affidavits, manifestos, observations, promises, works and districts are all empty.

| Area | Change | Verified live? |
|---|---|---|
| 04 District · Ernakulam | Mock data removed. `loadDistrict` (adapters/browse.ts): Lok Sabha seat, its Assembly seats (`?parent=`), corporations (`?within=&type=local_body`), names from `head` (now) and the people filters (15th Assembly, 17th Lok Sabha). Glance: representatives per term, works from `/overview`, MP/MLA funds from `/funds` (latest year's allocation), plan fund "Not added yet". A figure is a number, "Not added yet" or "Could not load", never 0. Rows open their place on the chosen term (`?election=`). | Yes |
| 16 Full declaration | `GET /affidavits?person=` → `/affidavits/{id}`: personal details, education, assets and liabilities, declared cases with "A pending case is not a conviction.", the affidavit card. Ripening card when none. | Empty state only (people 500) |
| 17 Manifesto | `GET /manifestos?issuer=` (person; party for the seat) → `/promises?manifesto=&place=`; year pills by election (`?year=`, now read in production). | No data |
| 18 Promise | v1.2 `text`/`topic`; belongs to the person if its manifesto is theirs; "manifesto · page N"; timeline source cards; linked work; progress line and bar; government statements apart from the status. | No data |
| 19 Project | `location_description`, `sources` cards, site checks (`site_checks`, else `GET /observations?work=`) labelled as observations. | No data |
| MLA/MP pages | Promises tab from the seat's manifestos by the person or party; Sources tab from `sources`; declaration flag from `declaration`; standing committee offices labelled. | People 500 |
| Place pages | Works, funds and loans empty states read the coverage register ("Requested by RTI", …). | Places 500 |

Not built (no Figma slot yet): ward sabha visits on the ward page, a person's `links`, linked promises on a project,
district rows from `type=district` (none exist).

## V6 States (15 Dec 2026) — 🟡 built, awaiting review (not committed)

Figma "Desktop 1440 · States" (11 frames) and "Phone 390 · States", inside the existing pages (no new routes except the
`/api/search` handler the suggestions need: the PAP API sends no CORS headers).

| Frame | Where | Trigger / data |
|---|---|---|
| 01a Search suggestions (595:19614) | Home, `SearchSuggestions` under `SearchBox` (`suggest`) | 2+ letters typed, 250 ms pause → GET /api/search → `loadSearch` (5 rows, match marked) |
| 01b District card on map | Home `HomeMap` | already built |
| 01c Loading screen (595:22919) | `src/app/[lang]/loading.tsx` → `MaveliLoading` | any V6 page while it reads the API (fades in after 300 ms) |
| 01d Page change (595:22967) | `NavRunner` in `SiteHeader` | internal link click → Maveli runs on the kasavu until the address changes (10 s cap) |
| 03a Search loading (595:41559) | `src/app/[lang]/loading.tsx` → `MaveliLoading` | search submitted, while GET /search answers |
| 04a Terms overlay / 04b Glance flipped | District page `TermPicker`, `GlanceCard` | already built |
| 05t / 06t / 07t Term menu | `TermPill` with `options` (`termMenu` in places/trail.ts) | tap the term pill on /place/[slug] |
| 05p Earlier term (595:130822) | /place/[slug]?election=assembly-2021 | GET /places/{id}/representatives?election_type=assembly&tenure=2021-2026 |

- Earlier terms on the API: 15th Assembly (`?election=assembly-2021`) and 17th Lok Sabha (`?election=lok-sabha-2019`, chain MP).
  Council 2020–2025 is listed in 07t but cannot be opened (no council terms on the API).
- 05p copy is honest: "Showing the 15th Assembly." (Figma adds "Projects and funds below are from that term", which the
  API cannot back: local bodies, projects and funds are not filtered by term). The chain stays on today's office holders.
- Malayalam `term.*.short` labels added (they fell back to English, also in the 04a summary).
- Maveli art: `public/art/maveli/maveli-run.webp` (official handoff `maveli_run.webp`), run cycle in `MaveliRunner` (no keyframes stored in
  Figma; legs swing, body bobs).

## V6 Records (15 Dec 2026) — 🟡 built, awaiting review (not committed)

Figma "Desktop 1440 · Records" (16-21) and the phone frames, in `src/components/sections/records/`, routes in `src/app/[lang]`.
Same URLs as before: the middleware sends API records to V6 (IDs with a colon, 12-character source hashes, every
`/places/[slug]/funds`); the Figma sample records (`/candidate/mla/…`, sample projects and sources) were deleted and redirect (#127).

| Frame | Route | API |
|---|---|---|
| 16 / 16a Full declaration | /candidate/[pap-person:…]/declaration | GET /people/{id} (affidavits not loaded: "Still ripening") |
| 17 Manifesto | /candidate/[pap-person:…]/manifesto | GET /promises?person= (status bar, tap-to-filter) |
| 18 / 18a Promise | /candidate/[pap-person:…]/manifesto/[id] | GET /promises/{id}; records = the facts' source records |
| 19 / 19a Project | /projects/[work ID] | GET /works/{id} |
| 20 / 20a Funds and debt | /places/[slug]/funds?year= | GET /funds, GET /loans (local bodies only) |
| 21 / 21a / 21b Source record | /source/[hash12] | GET /records/{hash12} |

Missing on the API (shown as "Not added yet", never filled in): affidavits, promises, works, funds and loans for every
place; promise year and page, promise → project link, a work's place, recommender, approver and agency; repayments and
lender. The promise row shape is assumed to mirror /works (see `PromiseApi`).
Not built: manifesto year chips, declaration panels (no affidavit fields on the API).

## V6 Places (15 Dec 2026) — 🟡 built, awaiting review (not committed)

Desktop 1440 · Places frames after 04 Ernakulam, from the PAP API (`loadPlace`, `loadWard`), EN and ML, phone layouts from "Phone 390 · Places".

| Frame | Route | State |
|---|---|---|
| 04c District not live (Kozhikode, 595:51598) | `/district/[slug]` for the 13 non-live districts | Halwa hero for Kozhikode (slice cut on tap); others no art yet |
| 05 Assembly seat (595:52691) | `/place/<ac slug>` | Palm hero (sun turns, cloud drifts, crowns sway, coconut drops on tap) |
| 11 Seat, still ripening (595:66283) | same | Shown when a seat has no local bodies loaded |
| 06 Lok Sabha (595:54712) | `/place/<pc slug>-lok-sabha` | Title "<name> Lok Sabha" as in Figma |
| 07 / 08 / 09 Municipality, Corporation, Panchayat | `/place/<lb slug>` | Ward grid with search; funds cards with "?" mark; 08 also lists its wards (target of the chain's wards rung) |
| 12 Local body, still ripening (595:67839) | same | Missing funds / wards show the "Still ripening" card |
| 10 / 10a Ward (595:64015) | `/ward/<lb slug>-ward-<n>` | Level rows ward → MP |

- Code: `src/components/sections/places/`, `src/components/art/{PalmArt,HalwaArt,place-art.geometry}`, `src/app/[lang]/{place,ward}/[slug]`, `DistrictLater`; district rows now link to `/place/…` (mock slugs aligned with the API: `thripunithura`, `kochi-corporation`).
- v5 `/places` and `/wards` pages are untouched; person, project and funds links still open them.
- **Missing backend data (shown as "Not added yet", never invented):** Kalamassery, Kochi and Eloor funds and loans; Kochi mayor and Eloor chairperson; works counts are 0; the API has no Malayalam name for most places and no district on a place (the crumb uses the pilot, Ernakulam).
- **Not built:** the term menus (05t/06t/07t, States section) — the term pill shows the current term only; glyph tap animations; prototype-only copy ("Sample records…", "Last updated 12 Oct 2026") replaced by honest copy.
- **Verification:** Playwright (installed Chrome) screenshots at 1440 and 390, EN and ML, compared to the Figma frames; `npm run lint` (0 errors), `npm run typecheck`, `npm test` (85 passed), `npm run build`.

## PAP API integration (4 Dec 2026) — 🟡 built, awaiting review

Pages read the PAP public API v1 (its URL is set in `PAP_API_BASE_URL`, required; see `.env.example`). **Server-side only:** the API sends no CORS headers, so browser requests would be blocked.

| Layer | File |
|---|---|
| Client (envelope, `ApiError`, 10 s timeout, 60 s revalidate) | `src/lib/api/client.ts` |
| Response types | `src/lib/api/types.ts` |
| Facts, language maps (fallback to `en`), paise → ₹ Cr/L | `src/lib/api/format.ts` |
| One cached function per endpoint + slug lookup | `src/lib/api/services.ts`, `src/lib/api/slugs.ts` |
| API → existing view data (views unchanged) | `src/lib/api/adapters/*.ts` |
| Copy for API pages (ML is ours, needs a native check) | `src/data/live-copy.ts` |
| Error / loading states | `src/components/api/ApiErrorState.tsx`, `PageLoading.tsx`, `loading.tsx` per route |

| Page | Endpoints |
|---|---|
| 03 `/browse` | `places?type=`, `people?level=mla`, `places/{pc}/representatives`, `overview` |
| 04 `/places/{ac}`, `/places/{pc}-lok-sabha` | `places/{id}`, `places?parent=`, `people?level=mla` |
| 05/06/23 `/places/{local body}` | `places/{id}`, `/wards`, `/composition`, `funds`, `loans` |
| 07 `/wards/{local body}-ward-{n}` (`/wards/ward-12` redirects) | `places/{lb}/wards`, `places/{ward}` |
| 08–12 `/candidate/pap-person:…` | `people/{id}` (API IDs: two records share the slug `hibi-eden`) |
| 02 `/search` | `search`, `people/{id}` |
| 16 `/projects?place=` | `works`, `overview` |
| 20 `/source/{hash12}` | `records/{hash12}` |

**Rules:** empty answers and `coverage: not_added_yet` show "Not added yet", never sample figures; the "?" follows each fact's `verified`; API failure shows `ApiErrorState` (code, endpoint, message), never mock data. Not used: `?on=` (501), search `offset`. Parties without a Figma colour keep their real short name on the neutral grey.

**Still on mock data** (no API data or endpoint yet): 01 Home, 13 declaration, 14/15 manifesto and promise, 17 project, 18/19/24 funds, 21 About, 22 questions, and the sample people `/candidate/mla` etc. API pages do not link to them.

### Person photos from the API (4 Dec 2026) — 🟡 built, awaiting review

- Portraits come from the API field `person.photo` (`/people`, `/people/{id}`, place representatives) and show inside the existing ringed avatar of `PersonHero`, `PersonRow` and `ChainOfRepresentation` (same sizes; cropped to cover, anchored at the top; shown as served). `alt=""`, as the name is printed next to each avatar.
- **Initials fallback kept:** no photo, `null`, or an image that fails to load (`AvatarPhoto`, `onError`) shows the initials as before. Search results (no photo in the API) and the sample pages (`/candidate/mla` …) keep initials.
- **Licence:** the API loads portraits with licence "unknown" and no credit, so they are shown on the dev server only (production sends `null`). **Public display needs the owner's sign-off.**

## Shared foundations

**Design tokens** (`src/app/globals.css`), taken from the Figma variables:
- Colours:
  - `page #fbf3dc`, `surface #fff`, `inverse #14171a`, `track #f1ecdf`, `highlight #f2c230`
  - Borders: `cream-500 #d9cfb2`, `line rgba(20,23,26,.12)`, `line-mid rgba(…,.10)`, `line-soft rgba(…,.08)`
  - Text: `ink #14171a`, `body #2a3036`, `muted #5a636c`, `label #7c5b0e`, `done #0f7a63`, `map-label #15502f`
  - Parties: `party-iuml #1b8a3a`, `party-bjp #ff9933`, `party-inc #19aaed`, `party-cpim #de0000`, `party-ind #85919a`
  - Place hero (04): `zari-500 #d4a72c` (eyebrow), `hero-overlay rgba(13,15,13,.55)`
  - Status (D): `status-done #0f7a63`, `status-progress #2f5bd3`, `status-idle #b5bec4` (not started), `status-stalled #c9732e`; badge tints `status-done-tint #e2f3ec`, `status-progress-tint #e8eefc`, `status-idle-tint #eef1f3`; badge text `status-done-ink #0b5e4c`, `status-progress-ink #1f44a8`, `status-idle-ink #4b5560`
  - Status (E, Dot badge): `status-stalled-tint #fceee3`, `status-stalled-ink #8e3e08`
  - `subtle #f5f1e6` (record ID pill, 15)
- Font: `font-mono` = IBM Plex Mono (`--font-plex-mono`, loaded in `layout.tsx`).
- Radii: `sm 12`, `md 16`, `lg 24`, `pill 999`
- Shadow: `shadow-rest` (Shadow/1 Rest). `drop-shadow-tile` (Stat tile filter: 0 6 10 + 0 1 1 at 5 %)
- Type utilities: `t-display` 52/56 800, `t-h2` 30/36 800, `t-title` 17/22 800, `t-body` 16/24 400, `t-strong` 15/20 700, `t-label` (Label/Caps) 13/16 800 +0.9 uppercase, `t-caption` 12.5/18 400.
  - Malayalam (`:lang(ml)`): no tracking on headings or labels, and labels and captions at 14 px, as in the ML frames.
- Variant `lang-ml:` applies only inside Malayalam text (`:lang(ml)`).
- Breakpoint `desktop:` = 1024 px.
  - Below it: the Phone (390) frames. From 1024 up: the Desktop (1440) frames. Content is capped at 1440 px.

**Language**
- Same route for both languages. The choice is stored in a `lang` cookie and read on the server (`src/lib/get-lang.ts`).
- Switching sets the cookie and calls `router.refresh()` (`src/hooks/useLanguage.ts`), so query strings are kept.

**Routes** (`src/lib/routes.ts`) follow the Figma prototype link names (`go:NN`). Every URL is built by a helper in `routes.ts`; pages and data never hard-code paths. One helper per screen — reuse it, don't add a second one for the same screen.

**Candidate routes — `/candidate/[slug]` (changed 24 Nov 2026, Section C, owner's decision).** Every page about one person (MLA, MP, mayor, chairperson, ward councillor, panchayat president) lives under `/candidate/<slug>`, with a short slug for the person. This replaced `/people/<slug>` and the `-sample` slugs.

| Screen | Helper | URL |
|---|---|---|
| 08–12 Person (MLA, MP, mayor, chairperson, councillor) | `routes.person(slug)` | `/candidate/mla`, `/candidate/mp`, `/candidate/mayor`, `/candidate/chairperson`, `/candidate/councillor` (`/candidate/president` for the panchayat president, not built) |
| 13 Full declaration | `routes.personDeclaration(slug)` | `/candidate/<slug>/declaration` |
| 14 Manifesto | `routes.manifesto(slug)` | `/candidate/<slug>/manifesto` |
| 15 Promise | `routes.promise(slug, promise)` | `/candidate/<slug>/manifesto/<promise>` |
| 18 MLA funds, 24 MP fund | `routes.personFunds(slug)` | `/candidate/<slug>/funds` |
| 22 Niyamasabha questions | `routes.personQuestions(slug)` | `/candidate/<slug>/questions` |
| 20 Source record (not person-specific) | `routes.record(id)` | `/source/<id>` (was `/records/<id>` until 25 Nov 2026; Developer guide) |

- Old → new: `/people/mla-sample` → `/candidate/mla` (likewise `mp`, `mayor`, `chairperson`, `councillor`, `president`); `/people/mla-sample/manifesto[/…]` → `/candidate/mla/manifesto[/…]`. No redirects: the old URLs were never published and now return 404.
- Pages live in `src/app/candidate/[slug]/` (person page; `manifesto/` and `manifesto/[promise]/` from Section D). Person data: `src/data/people.ts` (`getPerson`); manifesto data: `src/data/manifestos.ts` (its `mla` constant is the same `"mla"` slug).
- When adding a page for a person, add a helper in the candidate group of `routes.ts` and a folder under `src/app/candidate/[slug]/`; use the person's slug from `people.ts`.

**v6 MLA and MP routes — `/mla/[slug]`, `/mp/[slug]` (changed 15 Dec 2026, owner's decision).** The v6 pages of a sitting MLA (13–13f) and MP (14, 14a) live under `/mla/<slug>/<tab>` and `/mp/<slug>/<tab>` (`routes.office(office, slug, tab)`; one route folder, `src/app/[lang]/[office]/[slug]/`). A person opened under the other office redirects to theirs (`/mla/hibi-eden` → `/mp/hibi-eden`). The old v6 addresses `/candidate/<slug or pap-person id>[/position|manifesto|projects|funds|sources|questions]` redirect permanently (308) to the new ones. API people links go through `personHref` (`lib/api/adapters/common.ts`). The v5 pages above keep `/candidate/`.
- Page sections written before this change (01–07, 23 below) record the old `/people/…-sample` URLs as they were at approval; the data files now use the new slugs.

**Place routes — Lok Sabha constituency (3 Dec 2026).** `/places/ernakulam-lok-sabha` (`routes.place`) is place kind `"lok-sabha"` on the 04 template. The 03 Lok Sabha row (`browse.ts` `lokSabha.href`) now opens it instead of 09 MP (Figma go:09). Slug is not `ernakulam`: that is the Ernakulam assembly constituency on 03. Not drawn in Figma; awaiting owner review. Details under section B below.

**Header per page, no footer.** `layout.tsx` renders neither header nor footer. Home renders its own v3 bar (gold strip + language switch); inner screens render `<SiteHeader variant="page">`. **No page shows a footer** (owner's request, 24 Nov 2026): `SiteFooter` is no longer rendered anywhere but its file is kept.

## Shared components

| Component | File | Figma source | Used by |
|---|---|---|---|
| `SiteHeader` (variants `home` / `page`; `current`, `phoneTitle`) | `components/layout/SiteHeader.tsx` | Top bar, Phone header (46:63) | 02, 03, 04, 05, 06, 07, 23, 14, 15, 16, 17 (`home` variant unused since Home moved to v3) |
| `SiteFooter` | `components/layout/SiteFooter.tsx` | Footer | not rendered (removed from `layout.tsx` 24 Nov 2026; file kept) |
| `LanguageToggle` (client) | `components/navigation/LanguageToggle.tsx` | v5/Language toggle (145:47) | 02, 03, 04, 05, 06, 07, 23, 14, 15, 16, 17 |
| `LanguagePill` (client) | `components/navigation/LanguagePill.tsx` | Phone header `go:lang` | 02, 03, 04, 05, 06, 07, 23, 14, 15, 16, 17 |
| `BackButton` (client) | `components/navigation/BackButton.tsx` | Breadcrumb "‹ Back", Phone header `go:back` | 02, 03, 04, 05, 06, 07, 23, 14, 15, 16, 17 |
| `Breadcrumb` (`withHome`) | `components/navigation/Breadcrumb.tsx` | Breadcrumb / "You are in" | 02, 03, 04, 05, 06, 07, 23, 14, 15, 16, 17 |
| `TileIcon` (sizes 32 / 40 / 44 / 56) | `components/ui/TileIcon.tsx` | Tile icon (35:17): landmark, pin, building, user, works, rupee, doc | 02, 03, 04, 05, 23, 15, 16, 17 |
| `ChevIcon` | `components/ui/ChevIcon.tsx` | Icon/chev (33:65), rotated per instance | 02, 03, 04, 05, 06, 07, 23, 14, 15, 16 |
| `Chip` | `components/ui/Chip.tsx` | `go:NN` pill chips | unused since Home moved to v3 (v5 01) |
| `LocationPill` | `components/ui/LocationPill.tsx` | `go:03` "Ernakulam ▾" | 02, 03, 04, 05, 06, 07, 23, 14, 15, 16, 17 |
| `SearchField` (client) | `components/ui/SearchField.tsx` | Search field (46:70) | 02, 03, 04, 05, 06, 07, 23, 14, 15, 16, 17 |
| `VerifyMark` | `components/ui/VerifyMark.tsx` | Verify mark | 05, 06, 23, 14 |
| `Block` (`title` optional, `id`, `action` — link, or plain text when it has no `href`) | `components/ui/Block.tsx` | Block (card with Head) | 02, 03, 04, 05, 06, 07, 23, 14, 15, 16, 17 |
| `ListRow` (label optional, `className`) | `components/ui/ListRow.tsx` | List row (46:75) | 02, 03, 04, 05, 23, 16 (phone) |
| `StatTile` | `components/ui/StatTile.tsx` | Stat tile (35:49) used as "Glance tile" | 03 |
| `PersonRow` (text breaks long words, as in Figma) | `components/ui/PersonRow.tsx` | Person row (46:87) | 02, 04, 05, 06, 07, 23 |
| `PartyChip` | `components/ui/PartyChip.tsx` | Party chip (34:66) | 02, 04, 05, 06, 07, 23 |
| `Pill` | `components/ui/Pill.tsx` | Pill (non-link fact) | 04 |
| `PlaceHero` (`photo` optional) | `components/sections/place/PlaceHero.tsx` | Slot · Place (photo: 04; plain card: 05, 06, 07, 23) | 04, 05, 06, 07, 23 |
| `ChainOfRepresentation` (`rowFrom`; item `current`) | `components/sections/place/ChainOfRepresentation.tsx` | Chain of representation | 04, 05, 06, 07, 23, 14, 15, 16, 17 |
| `MoneyRow` | `components/ui/MoneyRow.tsx` | Money row | 05, 06, 23, 17 |
| `StatusBadge` (`kind` icon / dot) | `components/ui/StatusBadge.tsx` | Status badge (34:47): Icon kind done / progress / idle; Dot kind done / progress / stalled | 14, 15, 17 (icon); 16 (dot) |
| `ProjectRow` | `components/ui/ProjectRow.tsx` | Desktop project row (title, caption, 200 px badge column) | 16 (desktop) |
| `Fact` | `components/ui/Fact.tsx` | v5/Fact (145:14) | 17 |
| `Tabs` (client; tabs with panels, `defaultIndex`) | `components/ui/Tabs.tsx` | Tabs (manifesto year) | 14, 16 |
| `StatusSplit` | `components/ui/StatusSplit.tsx` | Status split bar + legend | 14 |
| `PromiseRow` (`verifyLabel`) | `components/ui/PromiseRow.tsx` | Promise row / Promise with verify mark | 14 |
| `RecordCard` | `components/ui/RecordCard.tsx` | Record card (35:59) | 15 , 17 |
| `WorkCard` | `components/ui/WorkCard.tsx` | Work card | 15 |
| `HomeLanguageSwitch` (client), `HomeSearchForm` (client), `HomeSearch`, `PilotCard`, `KeralaMap` | `components/sections/home/` | v3 01 Home only | 01 |
| `AssemblyConstituencyView`, `LocalBodyView`, `WardView` | `components/sections/place/` | 04; 05, 06 and 23 under `/places/[slug]`; 07 under `/wards/[slug]` | 04, 05, 06, 07, 23 |

Data: `src/data/site.ts` (header, footer, breadcrumb, shared strings), `src/data/home.ts`, `src/data/search.ts`, `src/data/parties.ts`, `src/data/browse.ts`, `src/data/places.ts`, `src/data/manifestos.ts`, `src/data/projects.ts`.

## Pages

### 🟡 A – Find → 01 Home (v3) — rebuilt, awaiting review

At the owner's request (24 Nov 2026) Home follows the **Kerala first (v3)** page; every other page stays on v5.

| | |
|---|---|
| Figma frames (v3, page 10:2) | `EN 01 Home` 37:7631 (1440×884), `ML 01 Home` 37:7760 (1440×889), `EN Phone Home` 37:7559 (390×927), `ML Phone Home` 37:8779 (390×937); hover state `EN 01 Home · Map hover` 40:1548 / `ML 01 Home · Map hover` 40:2152. Not used: `Demo 1 Home` 49:2 / 49:566 (demo flow, not the Home design) |
| Route | `/` |
| Files | `src/app/page.tsx`; `components/sections/home/` — `HomeSearch` (title column), `PilotCard` (Ernakulam card), `KeralaMap` (map) rewritten for v3; new `HomeLanguageSwitch`, `HomeSearchForm`. Data: `homeV3` and `districtLabelsV3` in `src/data/home.ts` (the v5 `home` object stays: 04 uses its photo alt and credit) |
| Assets | `public/assets/home-v3/`: `logo.svg`, `search.svg`, `location.svg`, `go.svg`, `kerala-map.svg`, `kerala-map-ernakulam-hover.svg`, `ernakulam-marker.svg`, `ernakulam-marker-outline.svg`, `gold-strip.svg` (v3 exports; the v5 map and icons are separate files and unchanged). Photo: the existing `ernakulam-fishing-nets.jpg` (byte-identical to the v3 export) |

**Layout:** 9 px gold strip; 70 px bar with only the language switch (desktop segmented switch 173.7 × 42; phone pill with the other language); hero on cream:
- Desktop: logo 76, three-line title (54 px EN / 52 px ML, last line gold), search pill 471 × 64 (search icon, "Use my location", submit), two underlined links; Ernakulam card (photo 310 × 215 with "LIVE NOW", white card with name, district, place, "Explore Ernakulam ›", credit); Kerala map 365 × 640.
- Phone: centred logo, title (40 px EN / 34 px ML) and search; links in one centred row (EN) or wrapped left-aligned (ML), as in the frames; no card or map.
- The v3 frames end with a footer and a second gold strip inside it — both left out (no page shows a footer).
- 1024–1295 px (no frame): the map wraps under the row, as the v5 Home did; side padding 112 → 40.

**Interactions** (v3 prototype links mapped to built v5 routes)

| Element | Behaviour |
|---|---|
| Language switch / pill | Same route, cookie + refresh (as before) |
| Search (Enter or → button) | `/search?q=…` (v3 go: M2 Search results); empty or blank submit does nothing; no-JS GET as before |
| "Use my location" (pin button) | `/places/ernakulam` (v3 go: 02 Place; same target as the card; 404 until built) — no geolocation |
| "Browse by place ›" | `/browse` (v3 M1 → v5 03) |
| "Ernakulam at a glance ›" | `/browse` (v3 B1; v5 has no separate screen — 03 is the Ernakulam district page and opens with "Ernakulam at a glance") |
| "Explore Ernakulam ›" | `/places/ernakulam` (v3 go: 02 Place; 404 until built). Only the button is a link, as in v3 |
| Map | Hovering Ernakulam shows the v3 "Map hover" state (district #1E6B3F, label white). No click target in v3, so the map is an image (`role="img"`, v3 label) |

**Verification**
- `npm run lint`, `npm run typecheck`, `npm run build`: clean.
- Compared with the v3 frames above their footer (1440 × 823 desktop, 390 × 839 phone): page sizes equal; element boxes match Figma (logo, title lines, search and its buttons, links incl. the ML phone wrap, card text lines, badge, map and labels) to within 1 px (toggle and pill text widths differ by ~1 px).
- Pixel diff (exact / ±1 px): EN desktop 1.38 / 0.76 %, ML desktop 2.16 / 1.06 %, EN phone 3.89 / 2.69 %, ML phone 3.55 / 1.90 %. The remainder is glyph rasterisation. Images in `docs/verification/01-home-v3/` (plus map hover, 768, 1024, 1280).
- Behaviour tests pass: links, map hover, empty / blank / real search (button and Enter), language switch on desktop and phone, card and map hidden on phone, no horizontal scroll or clipped text at 360, 390, 768, 1024, 1100, 1280, 1296, 1440 and 1920 (EN and ML), no console errors.

**Assumptions and differences (01 v3)**
1. **The v3 photo is stretched**, not cropped (720 × 480 drawn into 310 × 215, ~4 % narrower): matching Figma lowered the photo-region difference from 14.9 % to 1.7 %.
2. **"Use my location" has no geolocation**; it opens Ernakulam like the card (the v3 prototype target).
3. **Both text links go to `/browse`** (see the table).
4. **The v3 footer and bottom gold strip are not drawn** (no footer anywhere).
5. **Page title, metadata and the `/search` redirect** are unchanged.

<details><summary>Previous v5 Home (approved 18 Nov 2026, replaced)</summary>


| | |
|---|---|
| Figma frames | `EN · Desktop · 01 Home` 198:4584 (1440×944), `ML · Desktop · 01 Home` 198:4699 (1440×944), `EN · Phone · 01 Home` 198:4814 (390×801), `ML · Phone · 01 Home` 198:4869 (390×886) |
| Route | `/` |
| Page file | `src/app/page.tsx`, with sections in `components/sections/home/` (`HomeSearch`, `PilotCard`, `KeralaMap`) |

**Assets** (original Figma exports):
- `public/assets/icons/`: `landmark.svg`, `pin.svg`, `search.svg`, `arrow.svg`, `live-dot.svg`
- `public/assets/images/ernakulam-fishing-nets.jpg`
- `public/assets/maps/`: `kerala-districts.svg`, `ernakulam-marker.svg`, `ernakulam-marker-outline.svg`

**Interactions**
- Language toggle and phone pill.
- Search: Enter goes to `/search?q=…`.
- Location pill and map go to `/browse`.
- "Try" chips: go:02 / go:07 / go:08.
- Pilot card goes to `/places/ernakulam`.

**Verification**
- Page heights are exact (944 / 944 / 801 / 886).
- Pixel diff: 2.0 / 4.2 / 5.0 / 8.1 %.
- Re-checked after the 02 refactor (header moved to the page, `LocationPill` extracted): identical results.
- Images: `docs/verification/01-home/`.

**Decisions taken while approving**
1. The Figma ML desktop toggle shows "English" active. The app highlights മലയാളം.
2. The phone footer clips the "Prototype…" line, as in Figma.
3. "▾" uses a system glyph inside Figma's 6 px box.
4. 1024–1200 px: the map wraps below the card.

</details>

### ✅ A – Find → 02 Search results — approved

| | |
|---|---|
| Figma frames | `EN · Desktop · 02 Search results` 194:3011 (1440×1318), `ML · Desktop · 02 Search results` 194:3242 (1440×1318), `EN · Phone · 02 Search results` 194:3136 (390×1378), `ML · Phone · 02 Search results` 194:3367 (390×1468) |
| Route | `/search?q=<query>` (e.g. `/search?q=Kalamassery`) |
| Page file | `src/app/search/page.tsx` (Server Component, reads `searchParams`) |
| Search logic | `src/lib/search.ts` (`searchRecords`, `displayQuery`, `summary`). Mock index in `src/data/search.ts` |

**Components:** new ones are `BackButton`, `Breadcrumb`, `ChevIcon`, `Block`, `ListRow`, `PersonRow` and `PartyChip`. Reused: `SiteHeader` (new `page` variant), `LocationPill` (extracted from Home), `SearchField`, `TileIcon` (added `building`), `LanguageToggle`, `LanguagePill` and `SiteFooter`.

**Assets** (original Figma exports, identical across the four frames):
- `public/assets/icons/chev.svg` (exported pointing down; rotated −90° in rows and +90° on the back button, as each Figma instance is)
- `public/assets/icons/building.svg`
- `public/assets/parties/iuml.svg`, `public/assets/parties/bjp.svg`

**Interactions**

| Interaction | Behaviour |
|---|---|
| Query from URL | `?q=` is read on the server. Every word must match a record's English or Malayalam text or a known spelling (e.g. `kalamasseri`, `കളമശ്ശേരി`) |
| Title | `Results for “…”` / `“…” എന്നതിനുള്ള ഫലങ്ങൾ`. A known place name is shown in the reader's language, as in the ML frame (`Kalamassery` → `കളമശ്ശേരി`) |
| Summary | "6 results: 2 people, 3 places, 1 project", with correct singular forms. Kinds with no results are left out |
| Result blocks | People, Places and Projects each render only when they have results (Figma "Slot · Project results") |
| Header search (desktop) | Enter runs a new search on the same route. An empty or blank box does nothing |
| Empty query | `/search` and `/search?q=` (blank) redirect to Home (`/`, HTTP 307). Figma has no empty-search screen: searching starts on 01 Home |
| Location pill | Goes to `/browse` (go:03) |
| Breadcrumb | "‹ Back" (desktop) and the phone back button go back in history, or to Home when there is none. "Home" links to `/` |
| Result rows | MLA → `/people/mla-sample` (go:08), Chairperson → `/people/chairperson-sample` (go:11), Kalamassery → `/places/kalamassery` (go:04), Municipality → `/places/kalamassery-municipality` (go:05), Ward 12 → `/wards/ward-12` (go:07), Project → `/projects/drinking-water-pipeline-phase-1` (go:17) |
| Language | The toggle and pill keep the route and query |

**Responsive**
- Phone (<1024): Figma phone frames. The header has the back button and no search field. The breadcrumb has no "‹ Back". People stack in one column.
- Desktop (≥1024): People in two columns.
  - Between 1024 and about 1300 px (no Figma frame), the header search field shrinks to a minimum of 200 px, then the wordmark truncates. At its narrowest only the logo icon shows.
  - The placeholder is limited to two lines.
- No horizontal scrolling at 390, 768, 1024, 1100, 1280, 1300, 1440 or 1920 (EN and ML).

**Verification**
- `tsc`, `eslint` and `next build`: clean. No runtime errors.
- Page height matches Figma exactly in all four variants (1318 / 1318 / 1378 / 1468).
- Pixel diff for `/search?q=Kalamassery`: EN desktop 1.3 %, ML desktop 2.7 %, EN phone 3.4 %, ML phone 6.4 %. What differs is text anti-aliasing.
  - Images are in `docs/verification/02-search/`. In each `compare-*.png`: left is Figma, middle is the app, right shows differing pixels in red.
  - Also there: `app-*-1024.png` (narrow header), and `app-en-desktop-empty.png`, the former empty-query screen (removed on 24 Nov 2026; kept only as a record).
- Interaction tests all pass (24/24):
  - Queries: `Kalamassery`, `kalamasseri`, `കളമശ്ശേരി`, `Ward 12`, `water`, `zzz`, and an empty query (now a redirect to Home; see the correction below).
  - Navigation: header search, toggle keeping the query, Home chip → results → Back, breadcrumb Home, phone back.

**Remaining issues and assumptions (02)**
1. **No results has no Figma frame.** It keeps the Page 02 layout: the title and "0 results" / "0 ഫലങ്ങൾ" with no blocks.
2. **Header search field starts empty**, as drawn in Figma. It is not pre-filled with the current query.
3. **Phone has no way to search again from this screen.** The Figma phone frame has no search field.
4. **Result targets are unbuilt screens.** The routes listed above return 404 until those screens are built. The slugs are placeholders.
5. **Back with no history.** "Back" falls back to Home only when the tab has no history. If the page was opened from another site, Back returns there (normal browser behaviour).
6. **Mock data is limited.** It contains only the six Figma records. Other searches return "0 results".

**Correction (24 Nov 2026): no empty-search screen**
- Figma has no standalone empty Search screen; the flow is 01 Home → type a name → 02 results. The earlier empty-query state ("Search" heading plus a copy of the Home search field) was removed.
- `src/app/search/page.tsx`: a missing or blank `q` redirects to `/` on the server (307). The page now always renders the Figma results layout; a query with no matches still shows "0 results".
- `src/components/ui/SearchField.tsx`: submitting an empty or blank box does nothing (no navigation). Without JavaScript the form still submits `/search?q=…`, and a blank query there redirects to Home.
- Unchanged: the results layout and data, Home, and the "All 42 wards" / "All 15 wards" links on 05 and 23 (still `/search`, which now lands on Home and its search field).
- Verified: `/search`, `/search?q=` and `/search?q=%20` → Home; `/search?q=Kalamassery` → 6 results; `/search?q=zzqx` → "0 results"; Home and header submits (desktop and phone), empty and blank submits, the Home chip, Back (including Back after the redirect), Malayalam, and JavaScript off. Page 02 vs Figma 1.28 / 2.70 / 3.46 / 6.39 % and vs its approved screenshots 0.00–0.01 %; content height 1318 / 1318 / 1378 / 1468; 01, 05 and 23 unchanged (0.00–0.01 %).
8. **Header between 1024 and 1300 px is interpolated.** The truncated wordmark and narrower search field are my choices; there is no frame for these widths.

### ✅ B – Places → 03 Browse by place — approved

**Change (4 Dec 2026) — awaiting owner review:** the "Assembly constituencies" and "Municipal corporation" blocks were removed from `/browse`, because those places are reached through the Lok Sabha pages (all 14 assembly constituencies are listed on the 4 Lok Sabha pages; Kochi Corporation is a local body of the Ernakulam, Kochi, Thripunithura and Thrikkakara seats). This differs from Figma 03. `/browse` keeps the glance block and the Lok Sabha block; `loadBrowse()` still fetches the removed blocks' data (unused for now).

| | |
|---|---|
| Figma frames | `EN · Desktop · 03 Browse by place` 194:5659 (1440×1570), `ML · Desktop · 03 Browse by place` 194:6014 (1440×1642), `EN · Phone · 03 Browse by place` 194:5846 (390×1909), `ML · Phone · 03 Browse by place` 194:6201 (390×2023) |
| Route | `/browse` (Ernakulam district) |
| Page file | `src/app/browse/page.tsx` (Server Component). Mock data in `src/data/browse.ts` |

**Sections:** page title (eyebrow "Kerala › Ernakulam", H2, intro), "Slot · At a glance" (four Stat tiles), Lok Sabha constituency (1 row), Assembly constituencies (7 rows), Municipal corporation (1 row).

**Components**
- New: `StatTile`.
- Extended:
  - `ListRow`: browse rows have no Label/Caps line; width is set with `className`.
  - `Breadcrumb`: `withHome={false}` starts the trail at "Kerala".
  - `SiteHeader`: `current="browse"` marks the nav link with `aria-current`; `phoneTitle` shows the screen name in the phone header.
  - `TileIcon`: adds user, works and rupee.
- Reused: `Block`, `ChevIcon`, `BackButton`, `LocationPill`, `SearchField`, `LanguageToggle`, `LanguagePill`, `SiteFooter`.

**Assets** (original Figma exports)
- New: `public/assets/icons/user.svg`, `works.svg`, `rupee.svg`.
- Reused: landmark, pin, building and chev. The Figma exports match the existing files apart from line endings.

**Interactions**

| Interaction | Behaviour |
|---|---|
| Lok Sabha row "Ernakulam" | `/people/mp-sample` (go:09 → 09 MP) |
| Assembly rows | `/places/<slug>` (go:04): `kalamassery`, `paravur`, `vypeen`, `kochi`, `thrippunithura`, `ernakulam`, `thrikkakara` |
| "Kochi Corporation" | `/places/kochi-corporation` (go:06) |
| Breadcrumb | "‹ Back" (desktop) and the phone back button go back in history, or to Home when there is none. "Kerala" links to `/` |
| Header | "Browse by place" is the current page (`aria-current`). The location pill, search field (Enter → `/search?q=…`), About and language toggle work as on 02 |
| Language | The toggle and phone pill keep `/browse`. Phone header title: "Browse by place" / "സ്ഥലം വഴി" (shorter in the ML frame) |

**Responsive**
- Phone (<1024):
  - Glance tiles wrap two per row: 156 px at 390, `calc(50% − 6px)` on narrower screens. No tile icon, as in the phone frames.
  - All rows are full width.
- Desktop ≥1280:
  - Four glance tiles in a row, as in the 1440 frames.
  - Assembly rows in two columns of up to 520 px. In Figma they are fixed 520 px rows that wrap.
- 1024–1279 (no Figma frame):
  - Glance tiles are 2 × 2. With four across, labels and values broke mid-word ("REPRESE NTATIVE S", "₹45.2 5 Cr").
  - The two assembly columns narrow evenly.
- No horizontal scrolling at 320, 360, 390, 768, 1024, 1100, 1280, 1440 or 1920 (EN and ML).

**Verification**
- `npm run lint`, `npm run typecheck` and `npm run build`: clean.
- Page height matches Figma exactly in all four variants (1570 / 1642 / 1909 / 2023).
- Pixel diff: EN desktop 1.5 %, ML desktop 3.1 %, EN phone 3.6 %, ML phone 6.9 %.
  - What differs is text anti-aliasing (Malayalam glyphs sit about 1 px lower), as on 02.
  - Images are in `docs/verification/03-browse/`. In each `compare-*.png`: left is Figma, middle is the app, right shows differing pixels in red.
  - Also there: `app-en-768.png`, `app-en-1024.png`, `app-en-1280.png`.
- Interaction tests all pass (27/27):
  - Links: row targets, nav `aria-current`, breadcrumb trail, "Kerala" → Home.
  - Language: page titles in EN and ML; the toggle and phone pill keep the route.
  - Navigation: desktop "‹ Back" and phone back.
  - Layout: no horizontal scroll at 14 width/language combinations.
- No runtime errors. The only failed requests are Next.js prefetches of the unbuilt target screens (404).
- Playwright's bundled browser is not installed. The checks ran in the installed Google Chrome (`channel: "chrome"`).

**Remaining issues and assumptions (03)** — reviewed and accepted on approval (23 Nov 2026). The placeholder row links and their 404 prefetch requests are expected until the destination screens are built.
1. **Single district.** `/browse` always shows Ernakulam, the pilot district. v5 has no district picker or Kerala-level screen. The location pill also links here.
2. **"Kerala" crumb goes to Home**, which holds the Kerala map. Figma has no separate Kerala screen.
3. **Phone header title is plain text, not a link.** On other screens it is the platform name and links Home. Here the frame shows the screen name.
4. **Phone tile labels can break mid-word** (e.g. "REPRESENTATI VES" at 390 px). The Figma phone frame breaks them the same way, so this is kept.
5. **Placeholder names** ("[MP name]", "[MLA name]", "[Mayor name]") are kept from Figma.
6. **Row targets are unbuilt screens.** `/people/mp-sample` and `/places/*` return 404 until 04, 06 and 09 are built. The slugs are placeholders. Kalamassery uses the same slug as the 02 search result.
7. **Layout between 1024 and 1279 px is interpolated.** The 2 × 2 glance tiles are my choice; there is no frame for these widths.

### ✅ B – Places → 04 Assembly constituency — approved

| | |
|---|---|
| Figma frames | `EN · Desktop · 04 Assembly constituency` 194:6369 (1440×1587), `ML · Desktop · 04 Assembly constituency` 194:6838 (1440×1587), `EN · Phone · 04 Assembly constituency` 194:6613 (390×1938), `ML · Phone · 04 Assembly constituency` 194:7082 (390×2058) |
| Route | `/places/[slug]`. Only `/places/kalamassery` has data; any other slug returns 404 (`notFound()`) |
| Page file | `src/app/places/[slug]/page.tsx` (Server Component). Mock data in `src/data/places.ts` |
| Branch | `feature/b-places-drill-down` (renamed from `feature/04-assembly-constituency`; committed as 2c9e0d1) |

**Sections:** "Chain of representation" bar (under the top bar), breadcrumb "Kerala › Ernakulam › Kalamassery", "Slot · Place" hero (photo, eyebrow, Display/H2 title, summary, two fact pills, photo credit), "Who represents Kalamassery" (MLA and MP person rows), "Local bodies" (6 rows), "Slot · Projects link" (head hidden, 1 row).

**Components**
- New: `ChainOfRepresentation`, `PlaceHero`, `Pill`.
- Extended (backwards-compatible; 02 and 03 re-checked pixel-identical):
  - `Block`: `title` is optional (the Projects card's Head is hidden in Figma); optional `id` for the anchor.
  - `parties.ts`: `inc` (INC, `party-inc`, `public/assets/parties/inc.svg` — Figma export).
  - `routes.ts`: `projectsIn(place)` → `/projects?place=<slug>`.
- Reused: `SiteHeader` (`phoneTitle`), `Breadcrumb` (`withHome={false}`), `PersonRow`, `PartyChip`, `ListRow`, `TileIcon` (building), `ChevIcon`, `BackButton`, `LocationPill`, `SearchField`, `LanguageToggle`, `LanguagePill`, `SiteFooter`.

**Assets:** the hero photo is the existing `ernakulam-fishing-nets.jpg` (identical to the Figma fill), with Home's credit. New: `parties/inc.svg`.

**Interactions**

| Interaction | Behaviour |
|---|---|
| Chain: MP pill | `/people/mp-sample` (go:09) |
| Chain: "You are here" (MLA) | Not a link (`aria-current="page"`) |
| Chain: "6 local bodies" | Jumps to the Local bodies block (`#local-bodies`); Figma's go:04 points at this screen |
| Breadcrumb | "Kerala" and "Ernakulam" both → `/browse` (go:03, as in Figma). "‹ Back" / phone back as on 03 |
| People | MLA → `/people/mla-sample` (go:08), MP → `/people/mp-sample` (go:09) |
| Local bodies | Municipalities (go:05) and grama panchayats (go:23) → `/places/<slug>`: `kalamassery-municipality`, `eloor-municipality`, `alangad`, `kadungalloor`, `karumalloor`, `kunnukara` (404 until built) |
| Projects | `/projects?place=kalamassery` (go:16, 404 until built) |
| Header | As on 03, but no nav link is marked current (Figma marks none). Phone title: "Kalamassery" / "കളമശ്ശേരി" |
| Language | Toggle and phone pill keep `/places/kalamassery` |

**Responsive**
- Phone (<1024): the chain is a tree ("└" connectors, 18 px indent per level); people and local bodies are stacked; hero pt 96 / px 20 with H2 title.
- ≥1280 px: the chain is one row (label 120 px, 18 × 2 link lines), pills at Figma's x 288 / 514 / 747 (EN). Desktop (≥1024): people side by side; local bodies in two columns of up to 520 px (as on 03); hero pt 150 / px 48 with Display title.
- 1024–1279 px (no Figma frame): the single row does not fit (EN needs 1043 px, ML 1186 px), so the chain uses the phone tree inside the desktop margins (x 160, aligned with the breadcrumb). No link lines, so none can dangle. Checked at 1024, 1100, 1200 and 1279 in both languages.
- ML row label: Figma breaks "ചുമതലയുള്ളവർ" (wider than its 120 px box) inside the word: "ഇവിടെ / ചുമതലയു / ള്ളവർ". Chrome draws Malayalam narrower, so the label text gets an 80 px measure inside the same 120 px box and may break within the word. Result: same 3 lines, same 120 × 48 box, bar still 73 px.
- No horizontal scrolling at 360, 768, 1024, 1100, 1280, 1440 or 1920 (EN and ML).

**Verification**
- `npm run lint`, `npm run typecheck` and `npm run build`: clean.
- Page height matches Figma exactly in all four variants (1587 / 1587 / 1938 / 2058). Desktop chain pill positions match Figma's coordinates (288 / 514 / 747 in EN).
- Pixel diff (exact pixel, threshold 60): EN desktop 1.33 %, ML desktop 2.92 %, EN phone 3.32 %, ML phone 5.93 %. Allowing ±1 px: 0.73 %, 1.42 %, 1.87 %, 2.81 %.
  - Every element box was checked against Figma's coordinates (chain, breadcrumb, hero and its text, blocks, rows, footer): all match, to within a fraction of a pixel for text-width-dependent items.
  - The hero photo matches pixel for pixel (0.00 % in text-free patches).
  - What remains is glyph rasterisation: Chrome on Windows draws ClearType colour fringes and heavier white-on-dark text than Figma's greyscale renderer, baselines round 1 px differently in places, and Malayalam glyphs sit 1 px lower throughout (font metrics, also on 01–03).
  - Images are in `docs/verification/04-assembly/` (plus `app-en-768`, `app-en-1024`, `app-ml-1024`, `app-en-1280`, and `chain-en-1100`, `chain-ml-1100`, `chain-ml-1280`).
- Regression: 02 (`/search?q=Kalamassery`) and 03 (`/browse`) re-shot against their approved screenshots: 0.00–0.01 % difference, same heights.
- Interaction tests all pass: status codes (Kalamassery 200; another constituency, a municipality, a panchayat, projects and `/places/ernakulam` 404), page title, both crumbs → `/browse`, 03 row → 04 → "‹ Back", the ML toggle keeps the route, no overflow at 16 width/language combinations, no runtime errors.
- Chain layout tests (12): tree at 1024 / 1100 / 1200 / 1279, row at 1280 / 1440, every link line 8 px before its pill and centred on it, no overflow.
- Anchor tests (6 viewports): the Local bodies block lands 16 px below the top (390 × 844, 390 × 667, 1440 × 600). Where the page is too short to scroll that far (1440 × 900, 1280 × 720, 1024 × 768) it scrolls to the end with the whole block in view. Browser Back returns to the top.

**Remaining issues and assumptions (04)**
1. **Only Kalamassery has data.** The other six constituencies linked from 03 return 404 until data exists. No data is invented.
2. **Malayalam glyphs sit 1 px lower than in Figma** in every text style. It is a font-metric difference shared by all pages (01–03 included), so it is not changed here. Fixing it would mean overriding Anek Malayalam's ascent/descent globally, which would also move every Malayalam line on the approved pages.
3. **"6 local bodies" is a plain same-page anchor (no JavaScript).** When the page is too short for the block to reach the top (e.g. 1440 × 900), the browser scrolls to the end with the whole block in view. Reaching the top there would need extra space below the content, which would change the Figma page height.
4. **The Kerala crumb differs from 03:** here it goes to `/browse` (Figma go:03); on 03 it goes to Home. Kept as decided.
5. **Home's "Explore Ernakulam" card** links to `/places/ernakulam` (Lok Sabha), the same slug as the Ernakulam assembly constituency on 03. Left unchanged; it returns 404.
6. **Kept as drawn in Figma:** building icon on the Projects row, the Fort Kochi photo and credit, "English" active in the ML desktop toggle, the clipped phone footer, no current nav link.
7. **Placeholder names** ("[MP name]", "[MLA name]") are kept from Figma.
8. **Layout between 1024 and 1279 px is interpolated:** the chain uses the phone tree there.
9. **Shared header:** the language toggle renders 3 px narrower than in Figma (text width), so the header items to its left sit 1–3 px right of Figma. Same on 02/03; not changed here.
10. **Chain pills with Malayalam text are 1–1.5 px narrower** than Figma (text width), so the later ML pills sit 1–2 px left of Figma's positions.

### ✅ B – Places → 05 Municipality — approved

| | |
|---|---|
| Figma frames | `EN · Desktop · 05 Municipality` 194:7307 (1440×1267), `ML · Desktop · 05 Municipality` 194:7586 (1440×1267), `EN · Phone · 05 Municipality` 194:7456 (390×1530), `ML · Phone · 05 Municipality` 194:7735 (390×1590) |
| Route | `/places/kalamassery-municipality` (same `/places/[slug]` route as 04; the page renders the view for the place's kind) |
| Files | `src/app/places/[slug]/page.tsx` (dispatch), `components/sections/place/MunicipalityView.tsx` (renamed `LocalBodyView` in 06); 04 moved unchanged into `AssemblyConstituencyView.tsx`. Mock data in `src/data/places.ts` (`getPlace`) |
| Branch | `feature/b-places-drill-down` (Section B: 04, 05, 06, 07, 23) |

**Sections:** "Chain of representation" (4 pills: MP, MLA, Chairperson = "You are here", 42 Wards), breadcrumb "Kerala › Ernakulam › Kalamassery › Kalamassery Municipality", "Slot · Place" plain header card (eyebrow, Display/H2 title, summary), "Who heads the municipality" (one person row + caption), "Wards" (2 rows, pin icon), "Funds and debt, 2026-27" (head link + 2 money rows, the second with a Verify mark).

**Components**
- New: `MoneyRow` (`components/ui/MoneyRow.tsx`).
- Extended (opt-in; 04 re-checked pixel-identical to its approved screenshots, 02 and 03 to theirs):
  - `PlaceHero`: `photo` and `facts` optional. Without a photo it is the plain card: white, cream border, r 16, no shadow; desktop py 28 / px 32, phone p 16; eyebrow in the label colour, ink title, body text.
  - `Block`: optional `action` link at the right of the Head ("Funds and debt ›").
  - `ChainOfRepresentation`: `rowFrom` — `"xl"` (1280, default, 04) or `"wide"` (1440, 05).
  - `routes.ts`: `placeFunds(slug)` → `/places/<slug>/funds`.
- Reused: `SiteHeader` (`phoneTitle`), `Breadcrumb` (`withHome={false}`, 4-item trail), `PersonRow`, `PartyChip` (BJP), `ListRow`, `TileIcon` (pin), `ChevIcon`, `VerifyMark`, `BackButton`, `LocationPill`, `SearchField`, `LanguageToggle`, `LanguagePill`, `SiteFooter`.
- No new colours, tokens or assets.

**Interactions**

| Interaction | Behaviour |
|---|---|
| Chain: MP / MLA pills | `/people/mp-sample` (go:09) / `/people/mla-sample` (go:08) |
| Chain: Chairperson | "You are here", not a link (`aria-current="page"`) |
| Chain: "42 councillors" | Jumps to the Wards block (`#wards`); Figma's go:05 points at this screen |
| Breadcrumb | Kerala and Ernakulam → `/browse` (go:03), Kalamassery → `/places/kalamassery` (go:04). "‹ Back" / phone back as on 03 and 04 |
| Person row | `/people/chairperson-sample` (go:11; same slug as the 02 search result) |
| Ward 12 | `/wards/ward-12` (go:07; same as 01 and 02) |
| All 42 wards | `/search` (go:02). Since 24 Nov 2026 a bare `/search` redirects to Home, where the search field is ("Find your ward by name or number") |
| Funds and debt › | `/places/kalamassery-municipality/funds` (go:19 Local body funds and debt; 404 until built) |
| Verify mark | The loans figure carries hidden text "(awaiting independent verification)" / "(സ്വതന്ത്ര പരിശോധന കാത്തിരിക്കുന്ന കണക്ക്)" so screen readers announce what the "?" means |
| Incoming | 04 "Kalamassery Municipality" row and the 02 search result now open this page |

**Responsive**
- Phone (<1024): chain tree (indents 0 / 0 / 18 / 36), header card p 16 with H2 title, people and ward rows full width, money rows stacked (label, value, mark; gap 4). Breadcrumb's last item wraps to a second line, as in Figma.
- Desktop (≥1024): header card py 28 / px 32 with Display title, person row full width, ward rows in two columns of up to 520 px, money rows on one line (label fills, value, mark; gap 8).
- Chain: one row only from 1440 px. Four pills need 1298 px (EN) / 1429 px (ML) on one row, so 1024–1439 uses the tree inside the desktop margins (no Figma frame for those widths). 04 keeps its 1280 px switch.
- No horizontal scrolling at 360, 390, 768, 1024, 1100, 1200, 1280, 1298, 1340, 1439, 1440 or 1920 (EN and ML).

**Verification**
- `npm run lint`, `npm run typecheck` and `npm run build`: clean.
- Page height matches Figma exactly in all four variants (1267 / 1267 / 1530 / 1590).
- Element positions checked against Figma's coordinates in EN desktop and ML phone: every block, row, money row, link and the Verify mark lands on Figma's x/y and height; text-dependent widths are within 1–2 px.
- Pixel diff (exact pixel, threshold 60): EN desktop 1.80 %, ML desktop 4.02 %, EN phone 4.51 %, ML phone 8.39 %. Allowing ±1 px: 1.01 %, 2.04 %, 2.67 %, 4.02 %. Line breaks match Figma everywhere; the remainder is glyph rasterisation (as on 04), larger here because the page is mostly text with no photo. Images in `docs/verification/05-municipality/`.
- Interaction tests all pass (56): status codes (05 and 04 200; Eloor Municipality, a panchayat, the funds route and another constituency 404), page title, every link target, chain "you are here", the hidden verification text, crumb → 04 → row → 05 → "‹ Back", "All 42 wards" → Search with its field, 02 result → 05, ML toggle keeps the route, chain row/tree at 24 width/language combinations with lines attached in row mode, wards jump at 3 viewports, no runtime errors.
- Regression: 04 re-shot against its approved screenshots: 0.00 % in all four variants; its chain still switches at 1280. 02 and 03: 0.00–0.01 %.

**Remaining issues and assumptions (05)**
1. **Wards jump lands at the page end.** The page is short, so on every tested viewport (390 × 844, 1440 × 700, 1440 × 900) the browser scrolls to the end with the whole Wards block in view.
2. **Chain layout between 1024 and 1439 px is interpolated** (tree); there is no Figma frame for those widths.
3. **Malayalam chain pills are ~1.3 px narrower** than Figma each (text width), so the last ML pill sits a few px left of Figma's position. Same cause as 04.
4. **Malayalam glyphs sit 1 px lower than Figma** throughout (font metrics, all pages), as recorded for 04.
5. **Unbuilt destinations** return 404: MP, MLA, Chairperson, Ward 12, funds (go:19).
6. **Kept as drawn in Figma:** the "Local body projects are not shown in this phase" caption, "English" active in the ML desktop toggle, the clipped phone footer, no current nav link, placeholder names.

### ✅ B – Places → 06 Corporation — approved

| | |
|---|---|
| Figma frames | `EN · Desktop · 06 Corporation` 194:7865 (1440×1071), `ML · Desktop · 06 Corporation` 194:8070 (1440×1071), `EN · Phone · 06 Corporation` 194:7978 (390×1122), `ML · Phone · 06 Corporation` 194:8181 (390×1218) |
| Route | `/places/kochi-corporation` (same `/places/[slug]` route) |
| Files | `components/sections/place/LocalBodyView.tsx` (05's `MunicipalityView`, renamed and generalised; renders 05 and 06). Mock data in `src/data/places.ts` |
| Branch | `feature/b-places-drill-down` |

**Sections:** "Chain of representation" (3 pills: MP, Mayor = "You are here", 76 Wards — no MLA pill), breadcrumb "Kerala › Ernakulam › Kochi Corporation" (no constituency level), plain header card ("Municipal corporation", "Kochi Corporation", "Council term 2025 to 2030 · 76 wards"), "Who heads the corporation" (one person row, CPI(M), plus the same caption as 05), "Funds and debt, 2026-27" (no Head link; ₹96 Cr released, ₹38 Cr with Verify mark). No Wards block.

**Changes**
- New party: CPI(M) — colour `party-cpim #de0000` (`globals.css`), `parties.ts` entry, dot `public/assets/parties/cpim.svg` (Figma export).
- `places.ts`: 05's `Municipality` type generalised to `LocalBodyPlace` (`parent`, `wards` and `funds.link` optional); `kind: "corporation"` added; Kochi Corporation record.
- `LocalBodyView` (renamed from `MunicipalityView`): renders the constituency crumb, Wards block and funds link only when present. Chain row width from the pill count: 4 pills → 1440 (05), 3 → 1280 (06, as 04).
- `ChainOfRepresentation`: optional `current` on an item. A pill with no link and `current: false` is a plain, non-link pill (06's wards pill); without the flag, a pill with no link is still "You are here" (04, 05 unchanged).
- No route changes (`routes.place`, `routes.person` already exist).

**Interactions**

| Interaction | Behaviour |
|---|---|
| Chain: MP | `/people/mp-sample` (go:09) |
| Chain: Mayor | "You are here", not a link |
| Chain: "76 councillors" | Plain pill, not a link — Figma's go:06 is this screen and there is no Wards block to jump to |
| Breadcrumb | Kerala and Ernakulam → `/browse` (go:03). "‹ Back" / phone back as before |
| Person row | `/people/mayor-sample` (go:10; 404 until 10 Mayor is built) |
| Incoming | 03's "Kochi Corporation" row now opens this page |

**Responsive**
- Chain: one row from 1280 (needs 1019 px EN / ~1163 px ML), tree below — as on 04.
- Everything else as on 05: plain header card, full-width person row, money rows on one line from 1024, stacked below.
- No horizontal scrolling at 360, 390, 768, 1024, 1100, 1200, 1279, 1280, 1440 or 1920 (EN and ML).

**Verification**
- `npm run lint`, `npm run typecheck` and `npm run build`: clean.
- Page height matches Figma exactly in all four variants (1071 / 1071 / 1122 / 1218).
- Element positions checked against Figma's coordinates (EN desktop, EN phone, ML phone): chain pills (288 / 514 / 721), every block, money row, value, Verify mark and the CPI(M) chip (dot 8 px in, as in Figma) match; text-dependent widths within 1–2 px.
- Pixel diff (exact pixel, threshold 60): EN desktop 1.61 %, ML desktop 4.05 %, EN phone 4.53 %, ML phone 8.82 %. Allowing ±1 px: 0.92 %, 2.07 %, 2.69 %, 4.19 %. Line breaks match Figma; the remainder is glyph rasterisation, as on 05. Images in `docs/verification/06-corporation/`.
- Interaction tests all pass (39): status codes, title, link targets, breadcrumb trail, chain states (link / current / plain) and colours, no Wards block or funds link, CPI(M) dot loads, hidden verification text, 03 row → 06 → "‹ Back", ML toggle, chain row/tree and overflow at 20 width/language combinations, no runtime errors.
- Regression: 04 and 05 re-shot against their approved screenshots: 0.00 % in all eight variants; 05's 56 behaviour tests and 04's chain/anchor tests pass. 02 and 03: 0.00–0.01 %.

**Remaining issues and assumptions (06)**
1. **"76 councillors" is not a link.** Figma links it to this same screen, which has no Wards block; a link that goes nowhere was avoided.
2. **Chain layout between 1024 and 1279 px is interpolated** (tree), as on 04.
3. **Malayalam chain pills are ~1–2 px narrower** than Figma (text width); Malayalam glyphs sit 1 px lower (font metrics). Same as 04 and 05.
4. **Unbuilt destinations** return 404: MP, Mayor.
5. **Kept as drawn in Figma:** the "Local body projects are not shown in this phase" caption, "English" active in the ML desktop toggle, the clipped phone footer, no current nav link, placeholder names.

### ✅ B – Places → 07 Ward — approved

| | |
|---|---|
| Figma frames | `EN · Desktop · 07 Ward` 194:8273 (1440×949), `ML · Desktop · 07 Ward` 194:8544 (1440×949), `EN · Phone · 07 Ward` 194:8418 (390×1484), `ML · Phone · 07 Ward` 194:8689 (390×1524) |
| Route | `/wards/[slug]` — `/wards/ward-12` (already linked from 01 Home, 02 Search and 05). Other wards return 404 |
| Files | `src/app/wards/[slug]/page.tsx`, `components/sections/place/WardView.tsx`. Mock data in `src/data/places.ts` (`Ward`, `getWard`) |
| Branch | `feature/b-places-drill-down` |

**Sections:** "Chain of representation" (4 pills: MP, MLA, Chairperson — all links — then Councillor = "You are here", IND), breadcrumb "Kerala › Ernakulam › Kalamassery › Kalamassery Municipality › Ward 12", plain header card ("Ward", "Ward 12", summary), "Who represents Ward 12" (intro line "From your ward up to Parliament." + four person rows: councillor, chairperson, MLA, MP). No funds block or caption.

**Changes**
- New party: IND — `party-ind #85919a`, `parties.ts` entry, dot `public/assets/parties/ind.svg` (Figma export).
- `places.ts`: `Ward` type and the Ward 12 record, reusing 04/05's chain and person entries.
- `WardView` + `/wards/[slug]` page.
- `PersonRow` (shared): text column gets `overflow-wrap: break-word` — Figma's own setting. In 07's four-across ML cards, "[ചെയർപേഴ്സന്റെ" and "[എം.എൽ.എയുടെ" are wider than the 128 px column and were clipped; now they break between letters (never splitting a vowel sign from its consonant). Text that fits is unaffected: 02, 04, 05 and 06 re-shot pixel-identical.
- ML summary: no-break spaces inside "നിയമസഭാ മണ്ഡലം" and "ലോക്സഭാ മണ്ഡലം" (` `), so the phone card wraps to Figma's three lines (Chrome's narrower Malayalam would otherwise use two and move everything below up 24 px). Desktop is unaffected (one line).

**Interactions**

| Interaction | Behaviour |
|---|---|
| Chain: MP / MLA / Chairperson | `/people/mp-sample` (go:09) / `/people/mla-sample` (go:08) / `/people/chairperson-sample` (go:11) |
| Chain: Councillor | "You are here", not a link |
| Breadcrumb | Kerala, Ernakulam → `/browse` (go:03); Kalamassery → `/places/kalamassery` (go:04); Kalamassery Municipality → `/places/kalamassery-municipality` (go:05) |
| Person rows | Councillor → `/people/councillor-sample` (go:12, 404 until built); Chairperson, MLA, MP as in the chain |
| Incoming | 01 Home "Ward 12" chip, 02 search result and 05's "Ward 12" row now open this page |

**Responsive**
- Person rows: phone stacked; 1024–1439 (no Figma frame) 2 × 2 — four across would leave ~40 px of text at 1024; from 1440 four across (258.5 px each), top-aligned with uneven heights as in Figma.
- Chain: one row from 1440 (needs 1319 px EN / ~1448 px ML; at 1440 the ML row runs ~8 px into the right margin, exactly as in Figma), tree below.
- No horizontal scrolling or clipped text at 360, 390, 768, 1024, 1100, 1200, 1280, 1340, 1439, 1440 or 1920 (EN and ML).

**Verification**
- `npm run lint`, `npm run typecheck` and `npm run build`: clean.
- Content height (measured in a short viewport so the page cannot stretch) matches Figma in all four variants: 949 / 949 / 1484 / 1524. The same check passes for 04, 05 and 06.
- Element positions match Figma (EN desktop, EN phone, ML desktop, ML phone): header card, people block, intro line, all four person rows (x 185 / 455.5 / 726 / 996.5 at 1440; ML card heights 174 / 192 / 174 / 174 as in Figma), chain pills, breadcrumb wrap on phone.
- Pixel diff (exact pixel, threshold 60): EN desktop 2.27 %, ML desktop 4.65 %, EN phone 4.04 %, ML phone 7.12 %. Allowing ±1 px: 1.22 %, 2.41 %, 2.33 %, 3.47 %. Remainder is glyph rasterisation; ML names break 1–2 letters later than Figma inside the same two lines. Images in `docs/verification/07-ward/`.
- Interaction tests all pass (42): status codes, title, breadcrumb trail, chain links and "you are here", person-row links, IND dot, intro line, incoming links from 01, 02 and 05, crumbs → 04 and 05, "‹ Back", ML toggle, chain mode / card columns / clipped text / overflow at 22 width-language combinations, no runtime errors.
- Regression: 04, 05 and 06 pixel-identical to their approved screenshots (0.00 % in all twelve variants); 05's 56 and 06's 39 behaviour tests pass; 02 and 03 0.00–0.01 %.

**Remaining issues and assumptions (07)**
1. **ML desktop names break slightly differently** from Figma (e.g. "[ചെയർപേഴ്സ / ന്റെ പേര്]" vs Figma's "[ചെയർപേഴ് / സന്റെ പേര്]"), in the same number of lines; Figma's "[എം.എൽ.എയ / ുടെ പേര്]" split a vowel sign from its letter, which is not reproduced.
2. **Person rows and chain between 1024 and 1439 px are interpolated** (2 × 2 grid, tree).
3. **Malayalam text widths and baseline** differ slightly from Figma (font rendering), as on earlier pages.
4. **Unbuilt destinations** return 404: MP, MLA, Chairperson, Councillor.
5. **Kept as drawn in Figma:** uneven card heights, "English" active in the ML desktop toggle, the clipped phone footer, no current nav link, placeholder names.

### 🟡 B – Places → 23 Grama panchayat — built, awaiting review

| | |
|---|---|
| Figma frames | `EN · Desktop · 23 Grama panchayat` 213:4454 (1440×1267), `ML · Desktop · 23 Grama panchayat` 213:4595 (1440×1267), `EN · Phone · 23 Grama panchayat` 213:4736 (390×1531), `ML · Phone · 23 Grama panchayat` 213:4858 (390×1609) |
| Route | `/places/kunnukara` (same `/places/[slug]` route; linked from 04's "Kunnukara" row) |
| Files | Data only: `src/data/places.ts` (Kunnukara record, `kind: "panchayat"`) and one `case` in `src/app/places/[slug]/page.tsx`. Rendered by `LocalBodyView` unchanged |
| Branch | `feature/b-places-drill-down` |

**Sections:** same as 05 — chain (MP, MLA, President = "You are here" BJP, 15 Wards), breadcrumb "Kerala › Ernakulam › Kalamassery › Kunnukara Grama Panchayat", plain header card, "Who heads the panchayat" (one person row + caption), "Wards" (Ward 12, All 15 wards), "Funds and debt, 2026-27" (Head link; ₹2.1 Cr released, ₹30 L with Verify mark). The phone header is 69 px (the title wraps to two lines next to the language pill), as in Figma.

**No new components, colours, tokens or assets.**

**Interactions**

| Interaction | Behaviour |
|---|---|
| Chain: MP / MLA | `/people/mp-sample` (go:09) / `/people/mla-sample` (go:08) |
| Chain: President | "You are here", not a link |
| Chain: "15 members" | Jumps to the Wards block (`#wards`). Figma names it go:05 — copied from 05, where it meant "this screen" |
| Breadcrumb | Kerala, Ernakulam → `/browse` (go:03); Kalamassery → `/places/kalamassery` (go:04) |
| Person row | `/people/president-sample` — Figma's go:11 is the local-body-head screen; a separate president, not Kalamassery's chairperson (404 until built) |
| Ward 12 | `/wards/kunnukara-ward-12` — Kunnukara's own ward (Figma go:07; `/wards/ward-12` is Kalamassery Municipality's). No data yet → 404 |
| All 15 wards | `/search` (go:02), as on 05 — lands on Home and its search field |
| Funds and debt › | `/places/kunnukara/funds` (go:19, 404 until built) |

**Responsive:** as 05 — chain one row from 1440 (needs 1305 px EN / ~1417 px ML), tree below; ward rows two columns on desktop; money rows inline on desktop, stacked on phone. No horizontal scrolling or clipped text at 360, 390, 768, 1024, 1100, 1280, 1305, 1417, 1439, 1440 or 1920 (EN and ML).

**Verification**
- `npm run lint`, `npm run typecheck` and `npm run build`: clean.
- Content height (short viewport, so the page cannot stretch) matches Figma in all four variants: 1267 / 1267 / 1531 / 1609.
- Element positions match Figma (EN desktop, EN phone, ML phone): 69 px phone header, chain pills (747 / 1016 at 1440), header card (ML phone 218 px with Figma's 2 + 3 lines), people, wards (ML "All 15 wards" row 94 px) and funds blocks.
- Pixel diff (exact pixel, threshold 60): EN desktop 1.80 %, ML desktop 4.21 %, EN phone 4.58 %, ML phone 8.45 %. Allowing ±1 px: 1.02 %, 2.14 %, 2.71 %, 4.06 %. Line breaks match Figma; the remainder is glyph rasterisation, as on 05. Images in `docs/verification/23-grama-panchayat/`.
- Interaction tests all pass (40): status codes (Kunnukara 200; Alangad, Kadungalloor, Karumalloor, funds, Kunnukara Ward 12 and the president 404), title, breadcrumb, chain links and "you are here", every main link, hidden verification text, wards jump, 04 row → 23 → "‹ Back", ML toggle, chain mode / overflow / clipped text at 22 width-language combinations, no runtime errors.
- Regression: 04, 05, 06 and 07 pixel-identical to their approved screenshots (0.00 % in all sixteen variants); 05 (56), 06 (39) and 07 (42) behaviour tests pass; 02 and 03 0.00–0.01 %.

**Remaining issues and assumptions (23)**
1. **Three Figma links were redirected** so they don't open the wrong record: "15 members" (go:05 → the Wards block), the president (go:11 → `president-sample`), Ward 12 (go:07 → `kunnukara-ward-12`).
2. **Chain layout between 1024 and 1439 px is interpolated** (tree), as on 05.
3. **Malayalam text widths and baseline** differ slightly from Figma (font rendering), as on earlier pages.
4. **Unbuilt destinations** return 404: MP, MLA, President, Kunnukara Ward 12, funds.
5. **Kept as drawn in Figma:** the caption, "English" active in the ML desktop toggle, the clipped phone footer, no current nav link, placeholder names.

### 🟡 B – Places → Lok Sabha constituency (04 template) — built, awaiting owner review (3 Dec 2026)

| | |
|---|---|
| Figma frames | None. The Developer guide's template T4 "Place" serves "04 assembly constituency … and Lok Sabha"; built on the 04 view |
| Route | `/places/ernakulam-lok-sabha` (same `/places/[slug]` route; place kind `"lok-sabha"`, shape `AssemblyConstituency`) |
| Files | `src/data/places.ts` (kind + `ernakulamLokSabha` entry), `src/app/places/[slug]/page.tsx` (switch case), `AssemblyConstituencyView.tsx` (optional `withPhoto`, default `true`), `src/data/browse.ts` (`lokSabha.href` only), `src/data/people.ts` (`getLocalBody` also rejects `"lok-sabha"`, needed for the type check) |

**Flow:** 03 Browse → Ernakulam (Lok Sabha) → this page → Kalamassery (04) → Kalamassery Municipality (05) / Kunnukara (23).

**Sections:** chain (MP "You are here", "7 MLAs" pill → this page's Assembly constituencies block), breadcrumb Kerala › Ernakulam › Ernakulam (both → 03), plain hero card (no photo: "photo only for an assembly constituency"), "Who represents Ernakulam" (MP → 09), "Assembly constituencies" (03's seven rows), "MP fund (MPLADS) and its projects" → 24 `/candidate/mp/funds` (projects are stored against the assembly constituency, so no repeated list).

**Data rules followed:** name, eyebrow, block title and assembly rows are read from `browse.ts` (`assemblyConstituencies` imported, not copied); the MP chain pill and MP row from Kalamassery; "7" is computed from the rows. New strings: the people title and the MP fund row title (EN/ML). No figures added.

**Remaining issues / to confirm**
1. **Not drawn in Figma**, and it replaces Figma's go:09 on the 03 row. The 404 page's suggestions reuse the same row, so they open this page too.
2. **Chain is rebuilt, not shared with 09 MP.** `people.ts` imports `places.ts`, so 09's chain cannot be imported here; the "7 MLAs" pill is the same text but links to this page's block (09's links to 03).
3. **ML copy to check:** "എറണാകുളത്തെ ആര് പ്രതിനിധീകരിക്കുന്നു" and "എം.പി ഫണ്ട് (എം.പി.ലാഡ്സ്), പദ്ധതികൾ" are my translations. The MP fund row caption reuses "MP, Ernakulam".
4. Phone header title is "Ernakulam", the same as the Ernakulam assembly constituency would show.

**Verification:** `npm run lint`, `npm run typecheck`, `npm run build` clean. Playwright (Chrome), EN and ML at 1440 and 390: 03 row → this page; MP row → `/candidate/mp`; 7 assembly rows with 03's links; MP fund row → `/candidate/mp/funds`; no hero photo (04 keeps it); page title "Ernakulam · …" / "എറണാകുളം · …"; language switch stays on the page; no horizontal scroll; Kalamassery → Kalamassery Municipality unchanged; no page errors. No `tests/smoke.spec.ts` exists, so no smoke list was updated.

### 🟡 D – Manifestos → 14 Manifesto — built, awaiting review

| | |
|---|---|
| Figma frames | `EN · Desktop · 14 Manifesto` 194:14575 (1440×1418), `ML · Desktop` 194:14836 (1440×1418), `EN · Phone` 194:14715 (390×1539), `ML · Phone` 194:14976 (390×1711) |
| Route | `/candidate/mla/manifesto` (`/candidate/[slug]/manifesto`; only `mla` has data, other people 404). Moved from `/people/mla-sample/manifesto` on 24 Nov 2026 — see Routes |
| Files | `src/app/candidate/[slug]/manifesto/page.tsx`, `src/data/manifestos.ts` (one `ManifestoYear` per tab), new `StatusBadge`, `Tabs` (client), `StatusSplit`, `PromiseRow` |
| Branch | `feature/d-manifestos` (not committed) |

**Sections:** header (phone title "Manifesto"), chain (MP, MLA = "You are here", 6 local bodies), breadcrumb "Kerala › Ernakulam › Kalamassery › [MLA name] › Manifesto", page title, year tabs, then the selected year's panel: summary block "40 promises, 12 completed" (status bar 12 / 15 / 10 / 3 + legend + note) and "Promises" block with "All 40 ›" and four promise rows.

**Year tabs (updated 24 Nov 2026).** Both tabs work. Each holds its own summary title, counts, note, "All N ›" and promise rows; the page title, layout, components and styles are the same for both years. Switching changes the panel in place (client state, no navigation, URL unchanged). Both panels are in the server HTML; the other one is `hidden`. 2026 is selected on load.

**2021 data source — SAMPLE / DEMO DATA.** Checked before building:
- Figma: section D has only the eight 2026 frames; "2021 · past" appears only as the tab label, with no content anywhere on the Kerala first (v5) page. The scope note lists "Manifestos: current and past", without data.
- Project data: no 2021 content.
- Other sources: the MLA and their front are Figma placeholders ("[MLA name]", "the front the MLA contested with"), so no real 2021 manifesto can be matched.

So 2021 (`year2021` in `src/data/manifestos.ts`, `sample: true`) is invented for demonstration: 35 promises — 22 completed, 4 in progress, 3 not started, 6 stalled — and four rows (Education: smart classrooms, Completed; Health: dialysis unit, In progress; Roads: footpaths, Completed; Waste: door-to-door collection, Not started). It is labelled on the page: the summary note reads "Sample data for demonstration only: not taken from an official 2021 manifesto." (ML: "പ്രദർശനത്തിനുള്ള മാതൃകാ ഡാറ്റ മാത്രം: ഔദ്യോഗിക 2021 പ്രകടനപത്രികയിൽ നിന്നുള്ളതല്ല."), and each row's evidence line reads "Sample data · no official record". No row cites an official document or carries a Verify mark. **Replace with the real 2021 manifesto before launch.**

**Interactions**

| Interaction | Behaviour |
|---|---|
| Chain: MP / MLA | `/people/mp-sample` (go:09); MLA "You are here", not a link |
| Chain: "6 local bodies" | `/places/kalamassery#local-bodies` (go:04; the anchor exists on 04 and was tested) |
| Breadcrumb | Kerala, Ernakulam → `/browse` (go:03); Kalamassery → `/places/kalamassery` (go:04); [MLA name] → `/people/mla-sample` (go:08, 404 until built); Manifesto = current |
| Tabs | Click or keyboard (WAI-ARIA tabs: buttons with `aria-selected` / `aria-controls`, panels with `aria-labelledby`; only the selected tab is in the Tab order; Left / Right wrap, Home / End). Content changes in place; the route stays `/people/mla-sample/manifesto`. The selection survives the language switch (same route, refresh) |
| 2021 rows | `/people/mla-sample/manifesto/2021-<slug>` (same promise route as 2026; no detail → 404) |
| "All 40 ›" | Plain text in the Head-link style — Figma gives it no target |
| Water row | 15 Promise, `/people/mla-sample/manifesto/piped-drinking-water` (go:15) |
| Roads / Health / Environment rows | `/people/mla-sample/manifesto/<slug>` (go:15) — no detail in Figma, 404 |
| Health row Verify mark | Mark is decorative (`aria-hidden`); the link text carries visually hidden "(awaiting independent verification)" |

**Verification**
- Content height matches Figma in all four variants: 1418 / 1418 / 1539 / 1711.
- Element positions match Figma (EN desktop, ML phone): title, tabs (123 / 100 px wide), summary card 168 px (ML phone 182), bar and legend, promises card, rows 118 px, verify mark x 1237.
- Pixel diff (exact, threshold 60): EN desktop 1.79 %, ML desktop 3.99 %, EN phone 4.87 %, ML phone 9.09 %. Allowing ±1 px: 1.01 %, 1.97 %, 2.74 %, 4.25 %. Line breaks match Figma; the remainder is glyph rasterisation (as on 05 and 23) and the status bar fill (issue 1). Images in `docs/verification/14-manifesto/`.
- Working tabs: the 2026 view is pixel-identical to the screenshots verified before the change, in all four variants. The 2021 view keeps the same page height (1418 / 1418 / 1539 / 1711) and layout; tab boxes 123 × 44 / 100 × 47 (EN), 179 × 44 / 105 × 47 (ML) with 2021 selected — the 2026 tab's sizes swapped, as the Figma tab component draws them. Images `app-<variant>-2021.png`.
- Tab tests pass in all four variants (EN / ML × desktop / phone): two tabs, 2026 on load, one visible panel, 2026 content unchanged, click → 2021 (summary, legend 22 / 4 / 3 / 6, bar segments, "All 35 ›", sample note, four rows, no Verify mark), no navigation, no horizontal scroll, click back → 2026. Keyboard (roving tabindex, arrows with wrap, Home / End, Tab into the panel), ARIA links, language toggle keeps 2021, 2021 row link, Water row → 15. No overflow or clipped text with 2021 selected at 360, 768, 1024, 1280 and 1920 (EN and ML). No console errors.

**Remaining issues and assumptions (14)**
1. **Status bar fills the whole track** (segments proportional to 12 / 15 / 10 / 3). Figma's desktop bar leaves ~30 px of track empty at the end; the phone bar is full. Approved decision.
2. **"All 40 ›" / "All 35 ›" are plain text**: Figma has no "all promises" screen.
3. **Unbuilt destinations** return 404: the MP, the MLA, the Roads, Health and Environment promises, and the four 2021 promises.
4. **2021 is sample data** (see above) — not from Figma or an official manifesto; it must be replaced before launch. No 2021 frame exists, so the 2021 panel is checked against the 2026 frames' layout, not a Figma drawing.

### 🟡 D – Manifestos → 15 Promise — built, awaiting review

| | |
|---|---|
| Figma frames | `EN · Desktop · 15 Promise` 194:11687 (1440×1289), `ML · Desktop` 194:11902 (1440×1289), `EN · Phone` 194:11808 (390×1386), `ML · Phone` 194:12015 (390×1466) |
| Route | `/candidate/mla/manifesto/piped-drinking-water` (`/candidate/[slug]/manifesto/[promise]`; unknown promise → 404). Moved from `/people/mla-sample/…` on 24 Nov 2026 — see Routes |
| Files | `src/app/candidate/[slug]/manifesto/[promise]/page.tsx`, `src/data/manifestos.ts`, new `RecordCard`, `WorkCard`; assets `public/assets/icons/doc.svg`, `public/assets/icons/status/*`, `public/assets/images/drinking-water-pipeline.jpg` |
| Branch | `feature/d-manifestos` (not committed) |

**Sections:** header (phone title "Promise"), chain, breadcrumb "… › [MLA name] › Manifesto › Piped drinking water", page title "Piped drinking water to every household" with source line and In progress badge, "What the records say" (two record cards + note), "The project behind it" (work card: photo, In progress badge, "Drinking water pipeline, phase 1", "MLA fund · ₹3.5 Cr").

**Interactions**

| Interaction | Behaviour |
|---|---|
| Breadcrumb | as 14, plus Manifesto → 14 (go:14); "Piped drinking water" = current |
| Record cards | `/records/kwa-alv-pr-2026-06`, `/records/kwa-alv-wo-2026-88` (go:20, 404 until built). The whole card is one link. Desktop keeps the "View →" button's look (`aria-hidden`, no nested control); phone has no button, as in Figma |
| Work card | `/projects/drinking-water-pipeline-phase-1` (go:17, 404 until built) |
| Record IDs | IBM Plex Mono 12/16 (`lang="en"` on the pill so the global `[lang="en"]` font rule does not override `font-mono`) |

**Project photo — credit / licence:** the image is the Figma export (720×480 JPEG). Figma gives **no photographer, source or licence** for it. No attribution was invented. **Its rights must be checked before launch** (replace it or add the credit). It is served `unoptimized` (see issue 2).

**Responsive (14 and 15):** chain one row from 1280 (as 04), tree below; record "View" button from 1024. No horizontal scrolling or clipped text in `main` at 360, 390, 768, 1024, 1100, 1280, 1440 or 1920 (EN and ML). The only truncated text is the shared header's site name between 1024 and 1280 (ellipsis), identical on approved 04.

**Verification (14 and 15)**
- `npm run lint`, `npm run typecheck` and `npm run build`: clean.
- 15 content height matches Figma: 1289 / 1289 / 1386 / 1466. Positions match (EN desktop: title 130 px at y 234, records card y 396 h 376, record cards 119 px, project card y 804 h 300; phone record cards 139 / 119 EN, 139 / 139 ML).
- 15 pixel diff (exact): EN desktop 1.69 %, ML desktop 3.79 %, EN phone 4.90 %, ML phone 9.21 %. Allowing ±1 px: 0.86 %, 1.77 %, 2.37 %, 3.74 %. Images in `docs/verification/15-promise/`.
- Interaction tests pass: row links, "All 40" not a link, chain anchor, tabs (`aria-selected`, `aria-disabled`, not focusable, click ignored), hidden verification text on the Health row only, Water row → 15, record / project links, no nested controls, Plex Mono loaded, photo loaded, View button desktop only, phone card tap → record, 15 crumb → 14, Back, language toggle keeps the route on 14 and 15, status codes (14 / 15 200; other promises, unknown person / promise, records, project, MLA 404), no console errors.
- Regression: 03, 04, 05, 06, 07 and 23 pixel-identical to their approved screenshots (all 24 variants). 01 and 02 differ from their 18 Nov images by 0.03–0.07 % (scattered anti-aliasing); a build of the committed HEAD without Section D gives the same result and is pixel-identical to the Section D build, so this predates Section D.

**Remaining issues and assumptions (15)**
1. **Unbuilt destinations** return 404: records, the project, the MLA.
2. **Photo served `unoptimized`.** The Next image optimiser hung (90 s) when asked for WebP/AVIF wider than the 720 px source; the 124 KB JPEG is served as is.
3. **Photo rights unknown** (see above).
4. **Malayalam glyph widths and baseline** differ slightly from Figma (font rendering), as on earlier pages.
5. **Changed shared files** (additive, backward compatible): `globals.css` (tokens, `font-mono`), `layout.tsx` (Plex Mono), `routes.ts` (`manifesto`, `promise`, `record`), `TileIcon` (`doc`, size 44), `Block` (`action.href` optional).

### 🟡 E – Projects → 16 Projects — built, awaiting review

| | |
|---|---|
| Figma frames (v5, section E · Projects 194:15101) | `EN · Desktop · 16 Projects` 194:12109 (1440×1012), `ML · Desktop · 16 Projects` 194:12358 (1440×1012), `EN · Phone · 16 Projects` 194:12238 (390×1289), `ML · Phone · 16 Projects` 194:12485 (390×1465) |
| Route | `/projects?place=kalamassery` (`src/app/projects/page.tsx`; the existing `routes.projectsIn`, already linked from 04). Missing or unknown `place` → 404 |
| Files | `src/app/projects/page.tsx`, `src/data/projects.ts`; new `ProjectRow`; `StatusBadge` gained the Dot kind; assets `public/assets/icons/status/badge-dot-{done,progress,stalled}.svg` (8 px Figma dots) |
| Branch | `feature/e-projects` (not committed) |

**Sections:** header (phone title "Projects"), chain (MP, MLA = "You are here", 6 local bodies), breadcrumb "Kerala › Ernakulam › Kalamassery › Projects", page title ("Projects in Kalamassery", "29 projects, grouped by where the money comes from."), fund tabs ("All 29", "MLA fund 12", "MP fund 7"), a Block (no Head) with four projects:
- Desktop: project rows — title, caption ("fund · amount · who"), Dot status badge in a 200 px column.
- Phone: List rows — works tile, status as Label/Caps, title, caption, chevron (as drawn).

**Interactions**

| Interaction | Behaviour |
|---|---|
| Chain | MP → `/people/mp-sample` (go:09, 404 until built); MLA "You are here"; "6 local bodies" → `/places/kalamassery#local-bodies` (go:04) |
| Breadcrumb | Kerala, Ernakulam → `/browse` (go:03); Kalamassery → `/places/kalamassery` (go:04); Projects = current |
| Fund tabs | The existing `Tabs` (14): switch in place (no navigation), keyboard arrows / Home / End. "All 29" shows the four drawn rows; "MLA fund 12" and "MP fund 7" show the drawn rows of that fund (one each). Figma draws only the "All" state and gives the tabs no target, so filtering the drawn rows is the only content they can show |
| Project rows | Each → `/projects/<slug>` (every row is go:17 in Figma). Only the drinking water pipeline has a 17 frame; bus shelters, HMT road and smart classrooms → 404 |

### 🟡 E – Projects → 17 Project — built, awaiting review

| | |
|---|---|
| Figma frames | `EN · Desktop · 17 Project` 194:12605 (1440×1134), `ML · Desktop · 17 Project` 194:12818 (1440×1134), `EN · Phone · 17 Project` 194:12721 (390×1329), `ML · Phone · 17 Project` 194:12934 (390×1479) |
| Route | `/projects/drinking-water-pipeline-phase-1` (`src/app/projects/[slug]/page.tsx`; already linked from 02's search result and 15's project card). Unknown slug → 404 |
| Files | `src/app/projects/[slug]/page.tsx`, `src/data/projects.ts`; new `Fact` |
| Branch | `feature/e-projects` (not committed) |

**Sections:** header (phone title "Project"), chain, breadcrumb "… › Kalamassery › Projects › Drinking water pipeline", page title (eyebrow "Project", "Drinking water pipeline, phase 1", "Wards 4 to 15, Kalamassery Municipality", Icon status badge "In progress"), Blocks "Who pays and who approved" (four Facts: Fund, Recommended by, Approved by, Carried out by — wrapping, gap 12 / 24 desktop, 12 / 16 phone), "Money" (Sanctioned ₹3.5 Cr, Released ₹2.2 Cr — `MoneyRow`, inline on desktop, stacked on phone), "Source" (`RecordCard`: Work order, KWA/ALV/WO/2026/88; "View →" on desktop only).

**Interactions**

| Interaction | Behaviour |
|---|---|
| Breadcrumb | as 16, plus Projects → `/projects?place=kalamassery` (go:16); "Drinking water pipeline" = current |
| Record card | `/records/kwa-alv-wo-2026-88` (go:20; the same work order as 15's second record; 404 until built). Whole card is one link |
| Chain, header, language | as 16 |

**Verification (16 and 17)** — no screenshots kept (mentor's instruction).
- `npm run lint`, `npm run typecheck`, `npm run build`: clean (build lists `/projects` and `/projects/[slug]`).
- Compared with the eight Figma frames above their footer (the app has none): content heights equal in every variant — 16: 891 / 891 / 1176 / 1334; 17: 1013 / 1013 / 1216 / 1348. Pixel difference allowing ±1 px: 16 — 1.03 % / 2.10 % / 2.36 % / 3.48 %; 17 — 0.90 % / 1.86 % / 2.18 % / 3.25 % (EN desktop / ML desktop / EN phone / ML phone); zoomed comparisons of the rows, facts and phone list show glyph rasterisation only (as on 05, 23, 14, 15).
- Behaviour tests (Playwright, production build): headings, chain and breadcrumb links, four desktop rows with their Dot badges, tab filtering (All / MLA fund / MP fund), tabs not navigating, keyboard, language toggle keeping `/projects?place=kalamassery` and the 17 route, 16 → 17, 17 crumb → 16, Back, four facts, record link and Plex Mono ID, View button desktop only, no nested controls, phone List rows (status labels, works tile) and phone row → 17, entry points (04 row → 16, 15 project card → 17, 02 result links 17), status codes (16 / 17 200; `/projects`, unknown place, the three other projects, unknown slug, the record 404). One check of the Money rows used a selector that also picked up the block heading; its output showed both rows correct.
- No horizontal scroll or clipped text at 360, 390, 768, 1024, 1100, 1280, 1440 and 1920 (EN and ML, both pages). No console errors.
- Regression: `StatusBadge`'s Icon markup is unchanged (14 / 15 render the same); 14's tab tests re-run: 77 / 77 pass.

**Remaining issues and assumptions (16, 17)**
1. **Tab filtering** shows only the drawn rows of each fund (one each), while the tab counts read 12 and 7 — the counts and the four rows are Figma mock data.
2. **ML desktop 16 draws the bus-shelter badge in English ("Completed")**; the app shows പൂർത്തിയായി, as the other ML badges and the ML phone row do.
3. **Unbuilt destinations** return 404: the MP, the three other projects, the work-order record.
4. **Malayalam glyph widths and baseline** differ slightly from Figma (font rendering), as on earlier pages.
5. **Shared files changed** (additive): `globals.css` (two stalled tokens), `StatusBadge` (Dot kind; Icon kind unchanged).

### 🟡 F – Funds and debt → 18 MLA funds, 19 Local body funds and debt, 24 MP fund — built, in review

| | |
|---|---|
| Figma frames (v5, section F · Funds and debt 194:15102) | 18: `EN · Desktop` 194:13031, `ML · Desktop` 194:13212, `EN · Phone` 194:13131, `ML · Phone` 194:13312 · 19: 194:13393 / 194:13610 / 194:13511 / 194:13728 · 24: 213:4980 / 213:5092 / 213:5204 / 213:5296 |
| Routes | 18 `/candidate/mla/funds`, 24 `/candidate/mp/funds` (`routes.personFunds(slug, year?)`); 19 `/places/kalamassery-municipality/funds` (`routes.placeFunds(slug, year?)`). `?year=` picks the year tab. Every other person or place → 404 (incl. `/places/kunnukara/funds`, linked from 23) |
| Files | `src/data/funds.ts` (data, `getPersonFunds`, `getPlaceFunds`, `pickYear`), `src/components/sections/funds/FundsView.tsx` (one view, template T8 "Money"), `src/app/candidate/[slug]/funds/page.tsx`, `src/app/places/[slug]/funds/page.tsx`; `routes.ts`: optional `year` on `personFunds` / `placeFunds` and the `FundYear` type (calls without a year give the same URL as before) |
| Reused unchanged | `SiteHeader`, `ChainOfRepresentation`, `Breadcrumb`, `TabLinks` (C), `Block`, `MoneyRow`, `Fact`, `VerifyMark`, `RecordCard` and its "View" label (D) |
| Branch | `feature/f-funds-and-debt-v2` |

**Sections:** chain, breadcrumb "… › <person or place> › Funds" (19: "Funds and debt"), page title, year tabs, money card (18, 24: no Head, as in Figma; 19: "Money received, 2026-27" with a note inside), 19 also Debt (Facts) and Source (`RecordCard`), page note (18, 24), projects link (18, 24), sample-data notice.

**Data rules followed**
- Money: only allocated, sanctioned, released, received and loans outstanding. Nothing spent or utilised.
- Stored once: chains, names and breadcrumbs come from `people.ts` / `places.ts`. On 19 the plan fund amount and loans outstanding (with its "?" mark) are read from 05's rows in `places.ts`; because 05 keeps "₹6.2 Cr released" as one string, `funds.ts` reuses its amount with the verb "received" (`shortcut:` comment; the build fails if the amount cannot be read).
- Counts are never typed: 18's Figma link reads "See the 12 projects from these funds ›", but 16's data has one MLA-fund row (its "MLA fund 12" tab label is typed), so the link reads "See the projects from these funds ›" until the count can be computed. It opens 16 on its "All" tab (16's fund tabs switch in place).

**Limitations (sample data)**
- **All figures are sample data copied from Figma.** The footer that said so on every page was removed (24 Nov 2026), so each money page ends with the same approved sentence (`site.footer.prototype`, EN/ML): "Prototype: names, parties and figures are sample data."
- **Only 2026-27 has data** (the only year Figma draws). All three year tabs are shown, as in Figma (updated 25 Nov 2026). 2024-25 and 2025-26 open a single card "No records for <year> have been added yet." (ML: "<year>-ലെ രേഖകൾ ഇതുവരെ ചേർത്തിട്ടില്ല." — my translation, needs a check); the page title, note, projects link and sample notice stay. No `?year=` or an unknown year shows the newest year with data (2026-27, whose tab links to the URL without `?year=`). To add a year, add a `FundsYear` to the page's `years` in `funds.ts` (oldest first); its tab then shows the figures.
- **Source record link.** 19's source card opens `/source/ksad-ekm-klm-m-2024-25` (20 Source record, built 25 Nov 2026; was a 404 placeholder). 18 and 24 have no source link in Figma.

**Decisions (owner, 25 Nov 2026)**

| | Figma | Built |
|---|---|---|
| F-1 | 24 copies 18's chain (MLA current) and phone header ("MLA funds") | 09's chain (MP current, "7 MLAs" → 03) and the page title "MP fund" |
| F-2 | 24 "See MP fund projects in Kalamassery ›" | Kept; → `/projects?place=kalamassery` |
| F-3 | 18 link with a typed "12" | Link without the count (see above) |
| F-4 | Tabs 2024-25 / 2025-26 / 2026-27, only 2026-27 drawn | All three tabs; years without figures show "No records for <year> have been added yet." (changed 25 Nov 2026; was: tabs only for years with data) |
| F-6 | 19 "Repaid in 2026-27" (not in the minutes' list) | Shown as drawn, to be confirmed against the minutes |
| F-7 | No source link on 18 and 24 | Built as drawn (design gap) |
| F-8 | No "?" in section F | "?" on 19's loans, as on 05 |
| F-9 | Mixed money wording | Localized strings, as in all data |
| F-11 | Only Kalamassery Municipality drawn | Other local bodies 404; no invented data |

**Verification** — no screenshots kept. `npm run lint`, `npm run typecheck`, `npm run build` clean. Compared with the Figma frames (footer cropped): title, tabs, cards, notes and links at Figma's positions and heights on desktop (EN, ML) and EN phone; 19's heights equal in all four variants. Playwright behaviour tests for all three pages (routes and 404s, links, entry points from 05 / 08 / 09, `?year=` handling, language switch keeping `?year=`, EN/ML text, "?" mark, no spent / None, no overflow at 360–1920 px).

**Remaining issues (18, 19, 24)**
1. **Page heights differ from Figma** by the sample-data notice (added), and on 24's phone the two-pill chain (54 px shorter than Figma's copied three-pill chain).
2. **ML phone 24:** the money row fits on one line in Chrome (Figma wraps it), so the card is 24 px shorter — font rendering, as on earlier pages.
3. **18's projects link has no count**, and **19's source link is a placeholder**, as described above.

### ✅ G – Trust and help → 20 Source record — approved (25 Nov 2026)

| | |
|---|---|
| Figma frames (v5, section G · Trust and help 194:15103) | `EN · Desktop` 194:13827, `ML · Desktop` 194:13978, `EN · Phone` 194:13912, `ML · Phone` 194:14063 — template T7 "Record detail" |
| Route | `/source/[id]` (`routes.record(id)`; the helper changed from `/records/` to the Developer guide's `/source/`, so every source link on 08–19, 22 follows without page changes). Unknown id → 404 |
| Files | new `src/app/source/[id]/page.tsx`, `src/data/records.ts` (record store, `getRecord`, `usedOn`, `recordCopy`), `src/lib/dates.ts` (`formatDate`) |
| Shared files changed (additive) | `routes.ts` (`record` → `/source/`); `RecordCard` (`href` optional: without it a plain card, no "View"); `Breadcrumb` (optional `lastUpdated` text; other pages keep the site date); `manifestos.ts`, `projects.ts`, `funds.ts` (one read-only export each: `promiseRecordCitations`, `projectRecordCitations`, `fundsRecordCitations`) |
| Branch | `feature/g-trust-and-help` |

**Sections:** header (phone title "Source record"), breadcrumb "‹ Back · Home › Source record" (phone: "Home › Source record"), no chain (the page is opened from many places), page title, Block with the Record card, Facts (Issued, Added here, Used on) and the "Open the original document" button, Block "What the ? means" (Verify mark + explanation).

**Data rules followed**
- **Record store.** `records.ts` holds each record once: URL-safe `id` (`kwa-alv-wo-2026-88`) and the official `recordId` as printed (`KWA/ALV/WO/2026/88`), dates as ISO strings, optional `url`. Only the three records already cited in code are stored (work order — Figma's sample, cited by 15 and 17; KWA progress report — 15; audit report — 19). Nothing invented.
- **Computed, never typed:** "Used on N pages" counts the distinct pages whose data cites the id (one page per funds owner, whatever the year tab); 0 hides the fact. "Last updated" is the record's "Added here" date; a record without one falls back to the site date, like every other page.
- **Dates:** `formatDate` uses `Intl` month names and puts the parts in Figma's order ("4 Oct 2026", "4 ഒക്ടോ 2026"; Intl's Malayalam order would be "2026 ഒക്ടോ 4").
- **Empty slots hidden:** a record without dates shows only "Used on"; without `url` the button is not rendered.

**Decisions (owner, 25 Nov 2026)**

| | Figma | Built |
|---|---|---|
| G-0 | Developer guide `/source/:id`; code had `/records/:id` | `/source/:id` (one line in `routes.ts`) |
| G-1 | Record card with its own "View" plus "Open the original document" | On 20 the card is not a link and has no "View" |
| G-2 | Button fixed 120 px; label clipped and arrow outside in all four frames | Button hugs its label (min 120, h 46, px 20): 247 px EN, 254 px ML |
| G-3 | Record ID with slashes | URL-safe `id` + official `recordId` |
| G-4 | "Used on 3 pages" | Computed: 2 pages for the work order; ML singular "1 പേജിൽ" (ours, needs a native check) |
| G-6 | "Last updated 12 Oct 2026" | Computed from "Added here" |
| G-7 | "What the ? means" block | Always shown (it explains the mark, it does not claim this record is unverified) |
| G-9 | Button to the original | Hidden without an official URL — no sample record has one, so the sample page shows no button |

**Verification** — no screenshots kept. `npm run lint`, `npm run typecheck`, clean `npm run build`. Heights equal Figma's in all four variants once the removed footer (121 / 113 / 131 px) and the hidden button (62 desktop / 58 phone) are taken off: 720 / 744 / 661 / 783. Pixel compare with Figma above and below the button slot: 0.4–2.2 % (±1 px), font anti-aliasing only. Playwright (60 checks): status codes, EN/ML text, computed dates and plurals, hidden empty facts, no "None" / "0", entry points from 15, 17, 19 and 08, card text on 15 / 17 / 19 equal to the store (EN, ML), 17 → 20 → Back, language switch (desktop and phone), no overflow or clipping at 360–1920 px, no console errors. The button was tested with a temporary URL in a scratch copy only: new tab, `rel="noopener noreferrer"`, label not clipped. Regression: 08, 13, 15, 16, 17, 19 and Browse pixel-identical to before (0.00 %) in all four variants; F's tests pass (the 19 source-link check now expects `/source/`).

**Remaining issues (20)**
1. **Record text is still copied** in `manifestos.ts` (15), `projects.ts` (17) and `funds.ts` (19) (`shortcut:` note in `records.ts`); the tests check the copies match. Move them to read from `records.ts` when those sections are next changed.
2. **Source links without record data** (08–12 profile sources, 13 cases, 22 questions in `people.ts`) still return 404; no record was invented.
3. **ML "1 പേജിൽ"** needs a native check (Figma shows only the plural).
4. **Not tested:** Back on a direct link with no history (falls back to Home; unchanged `BackButton`, the test browser always has a history entry), screen readers.

### 🟡 G – Trust and help → 21 About — built; PR #9 review changes applied (26 Nov 2026)

| | |
|---|---|
| Figma frames (v5, section G · Trust and help 194:15103) | `EN · Desktop` 194:14129, `ML · Desktop` 194:14352, `EN · Phone` 194:14250, `ML · Phone` 194:14473 — template T9 "Static" (the only page that uses it) |
| Route | `/about` (`routes.about`; go:21 from the desktop top bar on every inner page) |
| Files | new `src/app/about/page.tsx` (markup in the page, like 03 Browse), `src/data/about.ts` (Localized copy: title block, four rows, three text sections) |
| Shared files changed | None. Reuses `SiteHeader` (`current="about"`, as Browse uses `current="browse"`), `Breadcrumb`, `Block`, `ListRow`; phone title and last breadcrumb item reuse `site.nav.about` |
| Branch | `feature/g-trust-and-help` (PR #9) |

**Sections:** header (phone title "About"), breadcrumb "‹ Back · Home › About" (phone: "Home › About") with the site "Last updated" date, page title, Block "What it shows" (four List rows: Candidate profiles, Manifestos, Projects, Funds and debt — user, ballot, works, rupee tiles), Blocks "Where the data comes from", "Same rules for every party", "Pilot area", then the sample-data notice.

**Data rules followed**
- **Counts are computed:** the "7" in "Pilot area" (EN and ML) is `assemblyConstituencies.length` from `browse.ts`, not typed.
- **No money figures, no scores.** All copy is from the Figma frames, EN and ML.
- **Sample-data notice (PR #9 review, 26 Nov 2026).** The page says the platform uses "only official public records", but all names and figures in this prototype are sample data. The page therefore ends with the approved sentence `site.footer.prototype` ("Prototype: names, parties and figures are sample data." / ML), in the same style as 18, 19 and 24 (Caption, muted). The footer that carried it was removed on 24 Nov 2026.

**Decisions (owner, 25 Nov 2026)**

| | Figma | Built |
|---|---|---|
| G-6 | "Last updated 12 Oct 2026" on a page with no records | Site date (`site.lastUpdated`), as every other page |
| G-11 | Four rows with a chevron, no target (no go: layer) and no index page for each topic | **All four rows open 03 Browse by place** (`routes.browse`). Approved by the owner in Part A ("go with your recommendations"): neutral (no single representative or party), keeps Figma's chevron, no shared component change. Re-confirmed in the PR #9 review |
| G-12 | "7 assembly constituencies" typed | Computed from `browse.ts` |
| G-15 | Top bar "About" drawn as plain text | Stays a link with `aria-current="page"` (existing `SiteHeader`, same as Browse); looks the same |
| G-17 | Funds row "What was allocated, sanctioned and borrowed" | Kept as drawn (description, no figure) |

**Verification** — no screenshots kept. `npm run lint`, `npm run typecheck`, clean `npm run build`. Before the notice, heights equalled Figma's minus the removed footer in all four variants (1209 / 1233 / 1278 / 1514); pixel compare 0.35–1.55 % (±1 px), font anti-aliasing only, every row wrapping line-for-line as in Figma. With the notice the page is 50 px taller on desktop (1259 / 1283) and 38 / 56 px on phone (1316 / 1570); everything above it is pixel-identical to before (0.00 %). Playwright (47 checks, five clean runs): EN/ML text, icons, rows → Browse (click), computed 7, breadcrumb and date, current header link, notice last in `main` (EN, ML), entry from Browse, 08 and 20 and Back, language switch on desktop and phone, no overflow or clipping at 360–1920 px, no console errors.

**Remaining issues (21)**
1. **Phones have no link to About.** The only phone link was in the footer, removed on 24 Nov 2026; the phone header has Back, title and language pill, and 01 Home (v3) has only the language switch. Checked at 390 px on Home, Browse, 08 and 20: no visible `/about` link. Needs an owner decision (leave, add a link in a shared header or Home, or bring back the footer's About line on phone).
2. **Not tested:** screen readers.

## Footer removal (24 Nov 2026)

- `SiteFooter` was rendered once, in `src/app/layout.tsx`; that usage and its import were removed. `SiteFooter.tsx` and its data in `site.ts` are kept. No other footer exists (checked every page and layout).
- Every route (01, 02, 03, 04, 05, 06, 07, 23, 14, 15 and the 404 page) was checked at 1440 and 390: no `footer` / `contentinfo` element, no footer text, and the page ends with its `main` (no leftover space; each page keeps its own Figma bottom padding).
- Regression against the approved screenshots: pages are exactly the footer shorter (121 px desktop, 113 px EN phone, 131 px ML phone) and identical above it — 03, 04, 05, 06, 07, 23, 14 and 15 in all four variants (05, 06, 23 and 14 differ by 2 anti-aliased pixels of the dashed Verify mark). 02 keeps its earlier 0.03 % difference from its 18 Nov images (present before Section D).
- The approved screenshots in `docs/verification/` still show the old footer; they were not regenerated.
- Notes in the page sections below that mention the footer (e.g. "the clipped phone footer") describe the approved versions and no longer apply.

## Global remaining issues
- Links to screens not yet built return 404: `/places/*` (except `/places/kalamassery`, `/places/kalamassery-municipality`, `/places/kochi-corporation` and `/places/kunnukara`), `/places/*/funds` (except `/places/kalamassery-municipality/funds`), `/projects?place=…` (except `kalamassery`), `/wards/*` (except `/wards/ward-12`), `/candidate/*` pages without data (built: the five people, `/candidate/mla/declaration`, `/candidate/mla/questions`, `/candidate/mla/manifesto` and its `piped-drinking-water` promise, `/candidate/mla/funds`, `/candidate/mp/funds`), `/projects/*` (except `drinking-water-pipeline-phase-1`), `/source/*` (except the three records in `src/data/records.ts`; the ids in `people.ts` for forms, cases and questions have no record data).
- No tablet frames exist. 1024 px is the switch between the phone and desktop layouts.
