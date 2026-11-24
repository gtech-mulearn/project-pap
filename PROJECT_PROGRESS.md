# Project progress — Political Accountability Platform

Frontend-only Next.js build of the Figma file **Political Accountability Platform (MVP design)**, page **Kerala first (v5)** (node `191:77`). That page is the only visual source; older pages are never used.

| # | Screen | Route | Status |
|---|---|---|---|
| 01 | A – Find → Home | `/` | ✅ Approved (18 Nov 2026) |
| 02 | A – Find → Search results | `/search?q=…` | ✅ Approved (18 Nov 2026) |
| 03 | B – Places → Browse by place | `/browse` | ✅ Approved (23 Nov 2026) |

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
  - Parties: `party-iuml #1b8a3a`, `party-bjp #ff9933`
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
| `SiteHeader` (variants `home` / `page`; `current`, `phoneTitle`) | `components/layout/SiteHeader.tsx` | Top bar, Phone header (46:63) | 01, 02, 03 |
| `SiteFooter` | `components/layout/SiteFooter.tsx` | Footer | all |
| `LanguageToggle` (client) | `components/navigation/LanguageToggle.tsx` | v5/Language toggle (145:47) | 01, 02, 03 |
| `LanguagePill` (client) | `components/navigation/LanguagePill.tsx` | Phone header `go:lang` | 01, 02, 03 |
| `BackButton` (client) | `components/navigation/BackButton.tsx` | Breadcrumb "‹ Back", Phone header `go:back` | 02, 03 |
| `Breadcrumb` (`withHome`) | `components/navigation/Breadcrumb.tsx` | Breadcrumb / "You are in" | 02, 03 |
| `TileIcon` | `components/ui/TileIcon.tsx` | Tile icon (35:17): landmark, pin, building, user, works, rupee | 01, 02, 03 |
| `ChevIcon` | `components/ui/ChevIcon.tsx` | Icon/chev (33:65), rotated per instance | 02, 03 |
| `Chip` | `components/ui/Chip.tsx` | `go:NN` pill chips | 01 |
| `LocationPill` | `components/ui/LocationPill.tsx` | `go:03` "Ernakulam ▾" | 01, 02, 03 |
| `SearchField` (client) | `components/ui/SearchField.tsx` | Search field (46:70) | 01, 02, 03 |
| `VerifyMark` | `components/ui/VerifyMark.tsx` | Verify mark | footer |
| `Block` | `components/ui/Block.tsx` | Block (card with Head) | 02, 03 |
| `ListRow` (label optional, `className`) | `components/ui/ListRow.tsx` | List row (46:75) | 02, 03 |
| `StatTile` | `components/ui/StatTile.tsx` | Stat tile (35:49) used as "Glance tile" | 03 |
| `PersonRow` | `components/ui/PersonRow.tsx` | Person row (46:87) | 02 |
| `PartyChip` | `components/ui/PartyChip.tsx` | Party chip (34:66) | 02 |

Data: `src/data/site.ts` (header, footer, breadcrumb, shared strings), `src/data/home.ts`, `src/data/search.ts`, `src/data/parties.ts`, `src/data/browse.ts`.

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
| Header search (desktop) | Enter runs a new search on the same route |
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
  - Also there: `app-en-desktop-empty.png` (`/search` with no query) and `app-*-1024.png` (narrow header).
- Interaction tests all pass (24/24):
  - Queries: `Kalamassery`, `kalamasseri`, `കളമശ്ശേരി`, `Ward 12`, `water`, `zzz`, and an empty query.
  - Navigation: header search, toggle keeping the query, Home chip → results → Back, breadcrumb Home, phone back.

**Remaining issues and assumptions (02)**
1. **Empty query (`/search`) has no Figma frame.** It shows the title "Search" / "തിരയൽ" (the breadcrumb label) and the Home search field.
2. **No results has no Figma frame.** It shows the title and "0 results" / "0 ഫലങ്ങൾ" with no blocks.
3. **Header search field starts empty**, as drawn in Figma. It is not pre-filled with the current query.
4. **Phone has no way to search again from this screen.** The Figma phone frame has no search field.
5. **Result targets are unbuilt screens.** The routes listed above return 404 until those screens are built. The slugs are placeholders.
6. **Back with no history.** "Back" falls back to Home only when the tab has no history. If the page was opened from another site, Back returns there (normal browser behaviour).
7. **Mock data is limited.** It contains only the six Figma records. Other searches return "0 results".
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

## Global remaining issues
- Links to screens not yet built return 404: `/about`, `/places/*`, `/wards/*`, `/people/*`, `/projects/*`.
- No tablet frames exist. 1024 px is the switch between the phone and desktop layouts.
