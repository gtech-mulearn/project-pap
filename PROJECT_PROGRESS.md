# Project progress — Political Accountability Platform

Frontend-only Next.js build of the Figma file **Political Accountability Platform (MVP design)**, page **Kerala first (v5)** (node `191:77`). That page is the only visual source; older pages are never used.

| # | Screen | Route | Status |
|---|---|---|---|
| 01 | A – Find → Home | `/` | ✅ Approved (18 Nov 2026) |
| 02 | A – Find → Search results | `/search?q=…` | ✅ Approved (18 Nov 2026) |
| 03 | B – Places → Browse by place | `/browse` | ✅ Approved (23 Nov 2026) |
| 04 | B – Places → Assembly constituency | `/places/[slug]` | ✅ Approved (24 Nov 2026) |
| 05 | B – Places → Municipality | `/places/[slug]` | ✅ Approved (24 Nov 2026) |
| 06 | B – Places → Corporation | `/places/[slug]` | ✅ Approved (24 Nov 2026) |
| 07 | B – Places → Ward | `/wards/[slug]` | ✅ Approved (24 Nov 2026) |
| 23 | B – Places → Grama panchayat | `/places/[slug]` | 🟡 Built, awaiting review (24 Nov 2026) |

## Stack

| Item | Version / choice |
|---|---|
| Framework | Next.js 15.5 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS v4 (tokens in `src/app/globals.css` `@theme`) |
| Fonts | `next/font/google`: Anek Latin and Anek Malayalam (400 / 700 / 800), the exact Figma families |
| Icons | Original Figma SVG exports (no Lucide icons needed so far) |
| Verification | Playwright (`@playwright/test`, Chromium) |

Run: `npm install`, then `npm run dev` (or `npm run build` + `npm start`). Then open http://localhost:3000.

## Shared foundations

**Design tokens** (`src/app/globals.css`), taken from the Figma variables:
- Colours:
  - `page #fbf3dc`, `surface #fff`, `inverse #14171a`, `track #f1ecdf`, `highlight #f2c230`
  - Borders: `cream-500 #d9cfb2`, `line rgba(20,23,26,.12)`, `line-mid rgba(…,.10)`, `line-soft rgba(…,.08)`
  - Text: `ink #14171a`, `body #2a3036`, `muted #5a636c`, `label #7c5b0e`, `done #0f7a63`, `map-label #15502f`
  - Parties: `party-iuml #1b8a3a`, `party-bjp #ff9933`, `party-inc #19aaed`, `party-cpim #de0000`, `party-ind #85919a`
  - Place hero (04): `zari-500 #d4a72c` (eyebrow), `hero-overlay rgba(13,15,13,.55)`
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

**Routes** (`src/lib/routes.ts`) follow the Figma prototype link names (`go:NN`).

**Header per page.** `layout.tsx` renders only the footer. Each page renders `<SiteHeader variant="home" | "page">`, because Home and inner screens use different top bars.

## Shared components

| Component | File | Figma source | Used by |
|---|---|---|---|
| `SiteHeader` (variants `home` / `page`; `current`, `phoneTitle`) | `components/layout/SiteHeader.tsx` | Top bar, Phone header (46:63) | 01, 02, 03, 04, 05, 06, 07, 23 |
| `SiteFooter` | `components/layout/SiteFooter.tsx` | Footer | all |
| `LanguageToggle` (client) | `components/navigation/LanguageToggle.tsx` | v5/Language toggle (145:47) | 01, 02, 03, 04, 05, 06, 07, 23 |
| `LanguagePill` (client) | `components/navigation/LanguagePill.tsx` | Phone header `go:lang` | 01, 02, 03, 04, 05, 06, 07, 23 |
| `BackButton` (client) | `components/navigation/BackButton.tsx` | Breadcrumb "‹ Back", Phone header `go:back` | 02, 03, 04, 05, 06, 07, 23 |
| `Breadcrumb` (`withHome`) | `components/navigation/Breadcrumb.tsx` | Breadcrumb / "You are in" | 02, 03, 04, 05, 06, 07, 23 |
| `TileIcon` | `components/ui/TileIcon.tsx` | Tile icon (35:17): landmark, pin, building, user, works, rupee | 01, 02, 03, 04, 05, 23 |
| `ChevIcon` | `components/ui/ChevIcon.tsx` | Icon/chev (33:65), rotated per instance | 02, 03, 04, 05, 06, 07, 23 |
| `Chip` | `components/ui/Chip.tsx` | `go:NN` pill chips | 01 |
| `LocationPill` | `components/ui/LocationPill.tsx` | `go:03` "Ernakulam ▾" | 01, 02, 03, 04, 05, 06, 07, 23 |
| `SearchField` (client) | `components/ui/SearchField.tsx` | Search field (46:70) | 01, 02, 03, 04, 05, 06, 07, 23 |
| `VerifyMark` | `components/ui/VerifyMark.tsx` | Verify mark | footer, 05, 06, 23 |
| `Block` (`title` optional, `id`, `action`) | `components/ui/Block.tsx` | Block (card with Head) | 02, 03, 04, 05, 06, 07, 23 |
| `ListRow` (label optional, `className`) | `components/ui/ListRow.tsx` | List row (46:75) | 02, 03, 04, 05, 23 |
| `StatTile` | `components/ui/StatTile.tsx` | Stat tile (35:49) used as "Glance tile" | 03 |
| `PersonRow` (text breaks long words, as in Figma) | `components/ui/PersonRow.tsx` | Person row (46:87) | 02, 04, 05, 06, 07, 23 |
| `PartyChip` | `components/ui/PartyChip.tsx` | Party chip (34:66) | 02, 04, 05, 06, 07, 23 |
| `Pill` | `components/ui/Pill.tsx` | Pill (non-link fact) | 04 |
| `PlaceHero` (`photo` optional) | `components/sections/place/PlaceHero.tsx` | Slot · Place (photo: 04; plain card: 05, 06, 07, 23) | 04, 05, 06, 07, 23 |
| `ChainOfRepresentation` (`rowFrom`; item `current`) | `components/sections/place/ChainOfRepresentation.tsx` | Chain of representation | 04, 05, 06, 07, 23 |
| `MoneyRow` | `components/ui/MoneyRow.tsx` | Money row | 05, 06, 23 |
| `AssemblyConstituencyView`, `LocalBodyView`, `WardView` | `components/sections/place/` | 04; 05, 06 and 23 under `/places/[slug]`; 07 under `/wards/[slug]` | 04, 05, 06, 07, 23 |

Data: `src/data/site.ts` (header, footer, breadcrumb, shared strings), `src/data/home.ts`, `src/data/search.ts`, `src/data/parties.ts`, `src/data/browse.ts`, `src/data/places.ts`.

## Pages

### ✅ A – Find → 01 Home — approved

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

## Global remaining issues
- Links to screens not yet built return 404: `/about`, `/places/*` (except `/places/kalamassery`, `/places/kalamassery-municipality`, `/places/kochi-corporation` and `/places/kunnukara`), `/places/*/funds`, `/projects?place=…`, `/wards/*` (except `/wards/ward-12`), `/people/*`, `/projects/*`.
- No tablet frames exist. 1024 px is the switch between the phone and desktop layouts.
