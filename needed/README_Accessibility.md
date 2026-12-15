# Accessibility notes

Target: WCAG 2.2 AA in English and Malayalam, on phone and desktop. These notes come from checking the prototype (version 38) with a keyboard, its markup, and the colour tokens.

## Keep what the prototype already does

- Language toggle: a group labelled "Language" with two buttons and `aria-pressed`. The page sets `lang="ml"` when Malayalam is on. Keep both, and also set `lang` on any English text left inside a Malayalam page (and the reverse) so screen readers switch voice.
- Person tabs: `role="tablist"` with `role="tab"` and `aria-selected`. In the build, add arrow-key movement between tabs, `aria-controls` to each panel, and `role="tabpanel"`.
- Term selector: a button with `aria-haspopup="listbox"` and `aria-expanded`, options with `role="option"` and `aria-selected`. Add arrow keys, Enter to choose, Escape to close and return focus to the button. The district master selector opens a small dialog (`aria-haspopup="dialog"`): trap focus inside it while open.
- At a glance cards are buttons with `aria-pressed` for the flipped state and a full label ("8 representatives: 1 MP, 7 MLAs"). Keep the label in sync with the visible figure.
- Map districts are links with names ("Kasaragod district").

## Fix in the build

1. **One visible focus ring everywhere.** The prototype relies on the browser default, and glyphs only scale on focus with no outline. Use a 3 px ink outline with a 2 px cream offset (`outline: 3px solid #1b1a14; outline-offset: 2px`) on every link, button, tab, option, card and glyph, on cream, white and ink backgrounds (on the ink footer use the gold #e0b12a).
2. **Glyphs off the tab order.** Glyph and landmark taps only animate; they never change a record. In the prototype each one is a focusable button, so a person page has several extra tab stops before the content (the In charge here strip, the Kathakali, the sky). Recommended: keep the tap for pointer and touch, and mark them `aria-hidden="true"` with no `tabindex`. If you keep them focusable, use the labels below, translated.
3. **Skip link and one heading per page.** Add "Skip to content" as the first focusable item. Each page has exactly one `h1` (the place or person name); section titles are `h2`, card titles `h3`.
4. **Sideways rows** (tabs, In charge here ladder, Explore the record, district and seat lists) must be reachable by Tab, scroll the focused card into view, and not trap focus. Do not rely on swipe alone.
5. **Status is never colour alone.** Status badges carry the word (Completed, In progress, Not started, Stalled). The promise status bar segments are below 3:1 against the track (see the table), so keep the legend with counts next to every bar and give the bar a text alternative, for example "40 promises: 12 completed, 9 in progress, 15 not started, 4 stalled".
6. **The ? mark** (figure awaiting independent verification) is a button with the label "Awaiting independent verification" and opens its explanation on Enter and on tap, not only on hover.
7. **Live tag** (white on pink #e8336d) is 4.1:1, below 4.5:1 for its 13 px text. Darken the pink to #c8245a (5.4:1 with white), or use ink text.
8. **Gold #e0b12a is not a text colour on cream** (1.85:1). Use gold-dark #8a6a00 for links and labels on cream; gold is fine as a fill, underline or on the ink footer.
9. **Party chip text:** white on LDF red and UDF blue, ink on NDA saffron and on the neutral chip (white on saffron fails at 2.59:1). `party-colours.json` already picks the better of white or ink; keep that rule for new parties.
10. **Loading screens** announce themselves: `role="status"` with "Loading public records" (and "Searching the records") in the current language, and move focus to the page heading when content arrives. A page change moves focus to the new `h1`.
11. **Reduced motion:** when the system asks for it, stop every loop and entrance animation, the running Maveli included (show him still), Lottie glyphs included. Count-up figures show their final value at once. The prototype now does this for CSS animations; Lottie and script animations need the same check.
12. **Touch targets** at least 44 × 44 px on phone, including the language toggle halves, term options and chips that are links.
13. **Images:** landmark scenes and glyphs are decorative (empty alt or `aria-hidden`); a person photo has the person's name as alt; the μLearn badge has "Powered by μLearn Foundation".
14. **Malayalam:** never fake bold or italic; use Anek Malayalam weights. Line height at least 1.5 for Malayalam body text. Do not letter-space Malayalam.

## Labels for glyphs (if kept focusable)

English labels from the prototype. Each needs a Malayalam version; they are in `../i18n/strings_review.csv` marked NEEDS TRANSLATION.

| Glyph | Means | Label |
|---|---|---|
| chaaya | attendance | Chaaya: tap for a sip |
| kathakali | candidate profiles | Kathakali: tap for a head movement |
| chenda | projects | Chenda: tap to play |
| jackfruit | funds | Chakka: tap to cut it open |
| pookalam | places | Pookalam: tap to add petals |
| sadya | promises | Sadya: tap to serve |
| elathalam | wards | Elathalam: tap to clash |
| appam | MP manifesto, earlier years | Appam: tap to toss |
| sticker | μLearn badge | Badge: tap to spin |
| cloud | sky decoration | Cloud: tap for rain |
| thaliyola | sources | Thaliyola, palm-leaf record: tap to lift the leaf |
| kannadi | transparency (what the ? means) | Aranmula kannadi: tap for a glint |
| maveli_welcome | equality (About) | Maveli, arms open: tap |
| maveli_walk | the constituency (Lok Sabha seat list) | Maveli, walking: tap |
| maveli_laugh | nothing found | Maveli, laughing: tap |
| thullal1 | the office and its power (MLA, MP) | Ottamthullal 1: tap |
| thullal2 | the office and its power (local heads) | Ottamthullal 2: tap |
| mohini1 | the place (About) | Mohiniyattam 1: tap |
| mohini2 | pilot area | Mohiniyattam 2: tap |
| puttu_steam | status: in progress, awaiting answer | Puttu kutti, steaming: tap |
| puttu_served | status: completed | Puttu kutti, served: tap |
| puttu_thumbs | link copied | Puttu kutti, thumbs up: tap |

## Labels for district landmark scenes

| District | Label |
|---|---|
| Kasaragod | Bekal Fort: tap to send a wave |
| Kannur | Handloom weaving: tap to throw the shuttle |
| Wayanad | Chembra peak and its heart lake: tap to clear the mist |
| Kozhikode | Halwa on SM Street, by the old pier: tap to cut a slice |
| Malappuram | Nilambur teak and sevens football: tap to take a shot |
| Palakkad | Paddy, palmyra and the Palakkad gap: tap to call the wind |
| Thrissur | Athirappilly falls: tap to find the rainbow |
| Ernakulam | Chinese fishing nets, Fort Kochi: tap to bring in the catch |
| Idukki | Arch dam and tea estates: tap to clear the mist |
| Kottayam | Rubber tapping and drying sheets: tap to tap the rubber |
| Alappuzha | Houseboat and Kuttanad ducks: tap to hurry the ducks |
| Pathanamthitta | Palliyodam on the Pampa, Aranmula: tap to race the palliyodam |
| Kollam | Cashew by Ashtamudi lake: tap to drop a cashew |
| Thiruvananthapuram | Kovalam lighthouse: tap to flash the lighthouse |
| Person page sky | Tap to play |
| Kalamassery palm | Tap to play |

## Contrast of the colour tokens

Ratios against WCAG 2.2: text needs 4.5:1 (3:1 for 18 px, or 14 px bold); interface parts and graphics need 3:1.

| Use | Foreground | Background | Ratio | Result |
|---|---|---|---|---|
| Body text | lively/ink #1b1a14 | lively/bg #fbf6e8 | 16.15:1 | pass |
| Body text on cards | lively/ink #1b1a14 | lively/surface #ffffff | 17.44:1 | pass |
| Secondary text | lively/body #3d3828 | lively/bg #fbf6e8 | 10.84:1 | pass |
| Muted text (captions, labels) | lively/muted #6b6553 | lively/bg #fbf6e8 | 5.39:1 | pass |
| Muted text on cards | lively/muted #6b6553 | lively/surface #ffffff | 5.81:1 | pass |
| Gold link text | lively/gold-dark #8a6a00 | lively/bg #fbf6e8 | 4.7:1 | pass |
| Gold (accent) used as text | lively/gold #e0b12a | lively/bg #fbf6e8 | 1.85:1 | FAIL |
| Footer text | lively/chip #fff3cf | lively/footer #1b1a14 | 15.75:1 | pass |
| Footer gold link | lively/gold #e0b12a | lively/footer #1b1a14 | 8.71:1 | pass |
| Footer muted text | lively/line #e8dfc4 | lively/footer #1b1a14 | 13.1:1 | pass |
| Topic tag | lively/ink #1b1a14 | lively/chip #fff3cf | 15.75:1 | pass |
| Status: Completed | status/done-fg #21653a | status/done-bg #e2f4e6 | 6.13:1 | pass |
| Status: In progress | status/progress-fg #1d4f91 | status/progress-bg #e3f0ff | 7.05:1 | pass |
| Status: Not started | status/notstarted-fg #6b6553 | status/notstarted-bg #f1ecdd | 4.92:1 | pass |
| Status: Stalled | status/stalled-fg #9a3d12 | status/stalled-bg #fde6d9 | 5.74:1 | pass |
| Live tag (white on pink) | #ffffff  | lively/pink #e8336d | 4.1:1 | large text only (18 px, or 14 px bold) |
| Party chip LDF (white) | #ffffff  | alliance/ldf #d7263d | 4.96:1 | pass |
| Party chip UDF (white) | #ffffff  | alliance/udf #1f63d6 | 5.51:1 | pass |
| Party chip NDA (ink) | lively/ink #1b1a14 | alliance/nda #f58220 | 6.72:1 | pass |
| Party chip NDA (white) | #ffffff  | alliance/nda #f58220 | 2.59:1 | FAIL |
| Party chip none (ink) | lively/ink #1b1a14 | alliance/none #ece7d8 | 14.1:1 | pass |
| Ink outline on cream (controls) | lively/ink #1b1a14 | lively/bg #fbf6e8 | 16.15:1 | pass |
| Card edge line | lively/line #e8dfc4 | lively/bg #fbf6e8 | 1.23:1 | below 3:1, needs a second cue (label, pattern or outline) |
| Bar: completed | status/bar-done #7fd05a | lively/track #f3eedd | 1.63:1 | below 3:1, needs a second cue (label, pattern or outline) |
| Bar: in progress | status/bar-progress #7fb8ff | lively/track #f3eedd | 1.77:1 | below 3:1, needs a second cue (label, pattern or outline) |
| Bar: stalled | status/bar-stalled #ff9c6e | lively/track #f3eedd | 1.77:1 | below 3:1, needs a second cue (label, pattern or outline) |
| Bar: not started | status/bar-notstarted #efe8d4 | lively/track #f3eedd | 1.05:1 | below 3:1, needs a second cue (label, pattern or outline) |

## Keyboard order on a person page (expected)

Skip link, site name, English, മലയാളം, page title area (Share), term selector, tabs (arrow keys between tabs), tab panel content in reading order, sideways rows card by card, footer links (Why this exists, About), μLearn.

## How to test

- `../qa/check.js` covers link and button names, `lang`, reduced motion and leftover English.
- Run axe (for example `@axe-core/playwright`) on every route in both languages.
- Manual: keyboard only on each template; NVDA with Firefox and TalkBack on Android in Malayalam; zoom to 200% and 400% (reflow at 320 px wide).