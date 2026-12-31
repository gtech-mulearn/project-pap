# Home page map: zoom from Keralam to a ward

Issue: #113 · Status: being built · Pilot area: Ernakulam

## 1. What we are building, and why

A reader opens the home page, zooms into Ernakulam on the map, keeps zooming to their ward, and opens its page.
They do not need to know the name of their seat or their ward number. Zooming out goes back the same way.

```
Keralam → Ernakulam → 7 Assembly seats → local bodies → wards → ward page
```

## 2. Decisions

| Topic | Decision | By |
|---|---|---|
| Place | The home page map itself, no separate `/map` page | Akshay |
| Zoom | Pinch only: trackpad on a laptop, two fingers on a phone or tablet. No + / − buttons | Akshay |
| Tapping | One tap chooses an area, then a pinch looks inside it. A double tap opens it directly | Akshay |
| Shapes | From the backend map API, not from the folder's files | Akshay |
| Voter numbers | Not in this version | Akshay |
| Background | Plain, no streets | Akshay |
| Library | Leaflet 1.9.4, loaded only when the map is opened | Proposed |
| Colour | One neutral colour for every area. The backend's map rules require it, so that no area looks like a party | Backend rule |
| Opening effect | The area lifts up and enlarges in the same place. The title, the search box and the rest of the page do not move | Akshay |

## 3. What the reader sees

| Level | On the map | In the card |
|---|---|---|
| Keralam | Today's drawing of the 14 districts | Today's prompt card |
| Ernakulam | The 7 Assembly seats | The list of seats, a link to the district page, and a note that the rest of the district is not added yet |
| Seat | Its local bodies | The list of local bodies, a link to the seat's page |
| Local body | Its wards, with numbers | The list of wards, a link to the local body's page |
| Ward | The chosen ward, highlighted | Its number and name, and **Open ward page** |

The card always starts with the path, such as `Keralam › Ernakulam › Paravur › Chendamangalam`.
Each part of the path can be tapped to go back.

### The lift-up effect

1. The reader taps Ernakulam on the drawing and pinches, or double-taps it.
2. Ernakulam lifts off the map: it grows from where it is, with a soft shadow under it.
3. The rest of Keralam stays behind it, faded, so the reader still sees where they are.
4. The real shapes of the 7 seats fade in on the lifted district. The drawing and the real boundaries do not match
   exactly, so the drawn Ernakulam fades out as they appear.

Each next level does the same: the chosen area lifts and enlarges, and its neighbours fade behind it.
Pinching out puts the area back down into its place.

**Other districts** keep today's "not live yet" card, for a tap or a pinch.

## 4. How zooming works

| Device | Zoom in / out | Move the map | Scroll the page |
|---|---|---|---|
| Laptop, trackpad | Pinch | Click and drag | Two-finger scroll, as usual |
| Laptop, mouse | Click an area, then Ctrl + wheel; or double-click it. The path goes back | Click and drag | Wheel, as usual |
| Phone, tablet | Two-finger pinch | Two fingers | One finger, as usual |

- One tap chooses an area and marks it. The next pinch looks inside it, wherever the fingers are. With nothing chosen,
  the pinch opens the area under the fingers.
- The map follows the fingers. Past a set point, the area opens and glides to fit. Pinching out past a set
  point opens the level above.
- One pinch moves one level at most, so nobody jumps from Keralam to a ward by accident.
- A double tap opens an area too. A ward has nothing inside it, so one tap shows it in the card.
- **Changed on 31 December 2026 (Akshay):** the card no longer shows the list. It shows the place chosen on the map, with an
  "Explore …" button to its page. The list stays for the keyboard and screen readers, and is seen only while the keyboard is in it.
- **Also changed that day (Akshay):** the card shows only once a place is tapped. A tap anywhere outside the map takes it away.
- **And (Akshay):** of the card only the "Explore …" button is seen, with a dotted arrow from it to the tapped area. It is near the area: at its
  height just off the map on a laptop, and under it on a phone. The path, the
  notes and the source are there for the keyboard and screen readers.
- The names in the card's list open with one click, and Ernakulam's card has a "Look inside on the map" button. They are
  the way for people who cannot pinch, or who use a keyboard or a screen reader. An accessible page needs this because there are no zoom buttons.
- Readers who ask their device for less motion get a direct change with no animation.
- Safari on a Mac reports a trackpad pinch differently from Chrome, Edge and Firefox. Both ways are handled.

## 5. Layout

The map keeps the space it has on the home page today. Nothing else on the page moves.

```
Laptop                                               Phone
┌───────────────────────┬──────────────────────────┐ ┌──────────────┐
│                       │  ╭─────────╮             │ │ Title, search│
│ Who runs your street? │  │ERNAKULAM│  Card:      │ │ ╭──────────╮ │
│                       │  │ lifted, │  path, name,│ │ │  lifted  │ │
│ [ Search            ] │  │ 7 seats │  link, list │ │ │   area   │ │
│                       │  ╰─────────╯             │ │ ╰──────────╯ │
└───────────────────────┴──────────────────────────┘ │ Card         │
                                                     └──────────────┘
```

On a laptop the card is beside the map, as today's district card is: the areas are tall, so they get more room.

| Screen | Size of the lifted area |
|---|---|
| Phone, and tablet under 900 px | The full width of the page column |
| Tablet and laptop, 900 px and wider | The map's space on the right: 572 px, of which the card takes 256 px |

900 px is the site's existing breakpoint. The list in the card scrolls inside the card, so the page does not grow.
Small wards: the reader can pinch further inside a local body, and ward numbers that would overlap are hidden until
there is room.

## 6. Special cases

| Case | What happens |
|---|---|
| The map is switched off in the backend, or its settings cannot be read | The home page works exactly as today |
| A place has no shape (15 Thrippunithura wards and the municipality's outline) | It stays in the list with "Shape not added yet" and can still be opened |
| Kochi Corporation | It is in four seats, and the API sends it whole. Inside a seat, only the wards in that seat are shown, the rest of the city is faded, and the card says so. The 12 wards split between two seats are shown in both (#99) |
| Rest of Ernakulam district | Grey if a district shape is uploaded; until then, only the note in the card |
| Shapes are loading | The current level stays, with a small loading sign |
| Shapes fail to load | The current level stays, with a message and "Try again" |
| Shapes change while the map is open | The API's `map_version` changes, and all shapes are loaded again. The settings are read every 5 minutes while the map is open, and at once when a shape answer has another version |
| The map is switched off while it is open | It closes, and the drawing of Keralam comes back |

Under the map: the "provisional boundary" notice from the API, and credit for every source. No download is offered.
All text is in English and Malayalam.

## 7. How it is built

The browser asks our own server, which calls the API, as the search box does. This keeps the site's rule that the
API's address never reaches the browser.

| Part | Work |
|---|---|
| `src/app/api/map/[part]/route.ts` | New read-only routes: `/api/map/config` and `/api/map/shapes`. They accept only known levels and place IDs |
| `src/lib/api/types.ts` | Types for the two answers |
| `src/components/sections/home/HomeMap.tsx` | Keeps the drawing and cards; opens the new map when the backend switch is on |
| `src/components/sections/home/` | New: the Leaflet map, the card, and the zoom rules as plain functions |
| `src/components/art/KeralaMap.tsx` | Pinch on a district, and the lift-up effect |
| `src/messages/en.json`, `ml.json` | New texts |
| `e2e/` | Sample shapes in the fake API, and tests |
| `package.json` | `leaflet` and its types |

API calls, each made once per map version and then kept:
1. `map/config` when the home page opens
2. `map/shapes?level=ac&within=<Ernakulam Lok Sabha>` when Ernakulam opens
3. `map/shapes?level=local_body&within=<seat>` when a seat opens
4. `map/shapes?level=ward&within=<local body>` when a local body opens

### What the API answered on 30 December 2026

| Call | Answer | What it means for us |
|---|---|---|
| `map/config` | 200, `enabled: false` | The switch is off, so the home page must look as it does today |
| `map/shapes`, all levels | 404 `map_off` | No shapes can be read yet. We build with sample shapes in the documented format |
| `places`, seats in Ernakulam Lok Sabha | 200, 7 seats | Matches the map folder |
| `places`, local bodies of each seat | 200, 31 in total; Kochi Corporation is in 4 seats | Matches the map folder |
| `places/{id}/wards`, three local bodies | 200: Thripunithura 53, Kochi 76, Chendamangalam 19 | Ward numbers and IDs are ready for the links |

Names come in English and Malayalam. All calls but one answered in 0.6 seconds or less; the district took 1.3.

The site's security rules do not change: a plain map loads nothing from other websites.

## 8. Approaches considered

| | Good | Bad |
|---|---|---|
| **Leaflet (chosen)** | Pinch, drag and fitting are ready; streets can be added later | One new library, about 43 KB compressed, loaded on demand |
| Our own SVG code | No library; same style as the drawing | We write and maintain pinch, drag and map projection; streets mean starting again |
| The folder's `ernakulam-map.js` as it is | Works today | Mostly English, + / − buttons, wheel zoom that traps scrolling, seven colours, reads files instead of the API |

## 9. Build order

Branch from `dev`: `feature/issue-113-home-map`. Each step ends with its checks passing.

1. **Data:** the two routes, the types and the sample shapes.
2. **Map by tapping:** all levels, card, path, list and page links.
3. **Pinch:** trackpad and touch, with the one-level rule.
4. **Lift-up effect and layout:** phone, tablet and laptop.
5. **Special cases and both languages:** everything in section 6.
6. **Checks:** automatic tests, then real devices.

## 10. Backend work needed before readers see it

1. Run `prepare_map_shapes` on the seats, local bodies and wards files in `needed/ernakulam-ls-map/data/`.
2. Upload the three results as provisional, with their source.
3. An admin publishes them and turns the map on.

Our staff console has no screen for map uploads or map settings, so this is done through the staff API.
DevWithPranav confirmed on 30 December 2026 that the K-SMART boundary data may be shown publicly.

## 11. Done when

- Pinching in goes from Keralam to a ward, and pinching out goes back, on a trackpad, a phone and a tablet.
- The area lifts and enlarges in place, and the title and search box do not move.
- The page still scrolls normally over the map on every device.
- Every level also works by tapping and by keyboard.
- With the switch off, the home page is the same as today.
- Checked in Chrome, Safari and Firefox, in English and Malayalam, at phone, tablet and laptop sizes.

## 12. Not in this version

Voter numbers, streets, PIN search and "My area" (#112), "use my location", other districts, a console screen for map
uploads, and a link that reopens the map at the same place.
