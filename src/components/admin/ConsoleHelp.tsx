"use client";

import { SearchIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "./Button";
import { HELP_FOR } from "./helpFor";
import { PageHeader, SearchBox } from "./kit";
import { Empty } from "./parts";

/** Pages that open only with a record or kind chosen, so Help cannot lead to them. */
const NO_LINK = new Set(["/admin/record", "/admin/new"]);

const PAGES: { id: string; title: string; points: string[] }[] = [
  {
    id: "dashboard",
    title: "Dashboard",
    points: [
      "The figures count every record you can see. Pick a state at the top to narrow them; 30 or 90 days changes the activity chart only.",
      "Click a figure or a line with an arrow to open the records behind it. Each ring shows how much of a group is verified; “left” is the values still waiting for a checker.",
      "Every chart prints its numbers; the larger ones also have “Show as a table”. The table “Every kind of record” lists each kind with its counts and opens its records.",
    ],
  },
  {
    id: "reader-feedback",
    title: "Reader feedback",
    points: [
      "Comments, error reports and rights of reply from the public site. They are private: only staff see them, never the public.",
      "Use the tabs (New, Checked, Closed) and the type list to narrow the messages, then click one to read it with its replies.",
      "Editors and admins reply by email to the reader's verified address, after a preview. A failed email can be tried again.",
      "Mark a message as checked once you have compared it with the record. Press Close message to end it as answered or rejected (nothing public), or as corrected or explained, which puts your dated note on the record's public page. For corrected, pick the edit that fixed the record. A comment is only answered or rejected.",
    ],
  },
  {
    id: "tables",
    title: "A kind's table (from the side menu)",
    points: [
      "Use the tabs (To verify, Verified, Withdrawn), search, filter, or click a column heading to sort. The table narrows as you type. The address keeps your choices, so you can share or bookmark a filtered table.",
      "Back, and the kind’s name at the top of a record, return to the table as you left it: same filters, same page. The side menu opens it afresh.",
      "Click a row to view the record, or its pencil to open it ready to change.",
      "Export CSV downloads every row that matches the filters. Import takes an Excel or CSV file: download the template from its pop-up, fill it in, and preview it. You see each value before and after; nothing is saved until you approve and then confirm.",
      "Checkers press Verify on a row to see its waiting values beside their source, or tick several rows and verify them together, after a preview. “Then next” goes to the next waiting row without closing the box; Skip leaves one waiting.",
    ],
  },
  {
    id: "record",
    title: "A record",
    points: [
      "The page opens to read only. Details lists each value with its status and source; the other tabs hold linked records, photos and the history.",
      "Checkers press Verify to compare the waiting values with their sources. Untick a value you are not sure of; it stays waiting.",
      "Edit turns Details into a form. Every change asks for a reason and shows a preview first; nothing is saved until you confirm. Press Remove value to take an optional value off.",
      "While editing, the other tabs let you add, correct or withdraw the records that belong to this one, such as an office term of a person.",
      "Withdraw (while editing) hides a record from the public site. It is kept, and Restore brings it back.",
    ],
  },
  {
    id: "adding",
    title: "Adding a record",
    points: [
      "Fill in the required fields, say where they come from and why, then press Preview. The preview lists any warnings; tick that you have read them to save.",
      "A long form starts with its main fields. “Show more optional fields” opens the rest.",
      "Adding several from one document? In the preview press “Save and add another”: the source and the reason stay filled in. “Use the last source again” brings back the source of your last save.",
      "Leaving a form with unsaved changes asks first. The form is also kept as a draft in this browser, and offered when you open it again.",
      "Dates are typed day first (31-03-2026) or picked with the calendar button.",
    ],
  },
  {
    id: "to-verify",
    title: "To verify",
    points: [
      "Each row is a record with values a checker has not yet confirmed. The tabs at the top show how many values wait for each kind; choose one to see only that kind.",
      "Press Verify to see a record's waiting values, what each one replaced and its source. Compare them, then confirm; nothing is saved before that.",
      "To verify several records you have already compared, tick them and press Verify selected.",
      "A record changed after you loaded the page is skipped, not verified.",
      "The table shows 10 records at a time. Change “Rows per page” under it; this browser remembers your choice.",
      "With a kind chosen, Filters shows only the records linked to one person, seat, election or other record.",
    ],
  },
  {
    id: "people",
    title: "People",
    points: [
      "The tabs at the top list the people who need work, such as those with details missing or without a Malayalam name.",
      "Click a person to see what is missing, which values wait for a checker, and every record linked to them. Edit record opens the form.",
    ],
  },
  {
    id: "merge-people",
    title: "Merge people",
    points: [
      "For one person stored twice. Pick the person to keep and the duplicate, or press “Merge a duplicate” on a person's page, and compare what is recorded about each.",
      "The same name is not enough. Compare the father's name and age in both affidavits, and name the affidavits in the reason. Never copy addresses, phone numbers or PAN.",
      "After a merge, the duplicate's old address opens the person you kept, who also gets its offices, elections and affidavits.",
      "Possible duplicates lists people the data loaders were unsure about. Compare them, then merge them or keep both.",
      "Merged the wrong people? Open the person you kept and press Undo under Merges.",
    ],
  },
  {
    id: "coverage",
    title: "Coverage register",
    points: [
      "One row per place: the bar shows how many datasets we hold, and “Still to add” counts the ones not added yet or not recorded.",
      "Choose a dataset to see its state at every place. Editors can then tick places and update them together.",
      "Click a place to see all its datasets. Press Update on one, or tick several, to set their state after a preview.",
      "A lighter state comes from a bigger place around it, because this place has no entry of its own.",
      "“Requested by RTI” needs an RTI request; file a new one from the form when you update one place.",
    ],
  },
  {
    id: "map-shapes",
    title: "Map shapes",
    points: [
      "Editors upload one GeoJSON file for one level: Assembly seats, local bodies, wards, Lok Sabha seats or districts. Press Check the file first; nothing is kept until you send it.",
      "The report lists every shape that is left out and why, and what an admin should look at. A corrected shape needs a new version name.",
      "Uploaded shapes wait. An admin opens the upload, reads the report and the preview, and publishes all of its shapes together.",
      "Take back removes a published file from the map. Each place shows its earlier shape again, or none; the preview counts them first.",
    ],
  },
  {
    id: "map-settings",
    title: "Map settings",
    points: [
      "Admins turn the public map on or off here. It can be turned on only once shapes are published.",
      "Change what you need, press Review changes, give a reason and confirm. Under each setting you see who changed it last, when and why.",
      "PIN code search has its own switch and works while the map is off.",
    ],
  },
  {
    id: "live-import",
    title: "Live data import (admins)",
    points: [
      "Load data reads the latest version of a connected spreadsheet and compares it with the database. The status bar shows the step, the percentage and the tab being read. It saves nothing, and you can leave the page while it works.",
      "The tabs sort every record: New, Updated (the value now beside the new one), Unchanged, Invalid (with the reason and how to fix it), Duplicates, Missing fields and Missing records. A missing record is only listed; an import never deletes anything.",
      "First confirmation: review the records, tick the box and press Approve and continue. Second confirmation: check the final counts, tick the box and press Import. Do both within an hour.",
      "The data is checked again before saving. If someone changed a record after your review, nothing is saved: load again and review the new preview.",
      "Past imports keeps who imported what and when. Report downloads the full list of what was added, changed and left out.",
    ],
  },
  {
    id: "accounts",
    title: "Staff accounts (admins)",
    points: [
      "Click an account to see its roles, sign-in details and history, and to change them.",
      "Add account gives you a temporary password, shown once. Hand it over privately; the person chooses their own at the first sign-in.",
      "Every change is previewed first. You cannot deactivate your own account or remove your own admin role, and the last admin cannot be removed.",
    ],
  },
];

const WORDS: [string, string][] = [
  ["Record", "One thing PAP holds: a person, a seat, a work, a source…"],
  ["Kind", "The type of a record, such as Person or Office term."],
  ["Value", "One fact on a record, such as a date of birth. Each value cites a source."],
  ["Source", "The document a value comes from: a web link, an uploaded file, or a source already in PAP."],
  ["Verified (✓)", "A checker compared the value with its source and confirmed it."],
  ["Not verified yet (?)", "The value is entered but no checker has confirmed it."],
  ["Preview", "Shows what a change would do, with any warnings. Nothing is saved."],
  ["Reason", "Why you made the change. It is kept in the record's history."],
  ["Withdraw", "Hide a record from the public site. It is kept and can be restored. Nothing is deleted."],
  ["Restore", "Bring a withdrawn record back."],
  ["Warning", "Something the server wants you to know before saving, such as changing a verified value."],
  ["Coverage", "Whether PAP holds a dataset for a place: available, partly, missing, requested by RTI, not added yet, or later."],
  ["RTI request", "A request for information under the Right to Information Act."],
  ["Session", "You stay signed in for 12 hours from sign-in; then you sign in again."],
];

export function ConsoleHelp() {
  // The Help link of a page names its part; the part is not there yet when the router looks for it.
  useEffect(() => {
    if (window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, []);
  const [typed, setTyped] = useState("");
  const q = typed.trim().toLowerCase();
  const has = (...texts: string[]) => !q || texts.some((t) => t.toLowerCase().includes(q));
  const pages = PAGES.flatMap((p) => {
    const points = has(p.title) ? p.points : p.points.filter((t) => has(t));
    return points.length ? [{ ...p, points }] : [];
  });
  const words = WORDS.filter(([w, d]) => has(w, d));
  return (
    <div className="flex flex-col gap-4">
      <PageHeader crumbs={[{ label: "Help" }]} title="Help" description="How each page works, and what the words mean.">
        <SearchBox label="Search the help" placeholder="Search, such as withdraw" value={typed} onSearch={setTyped} delay={0} />
      </PageHeader>
      <div className="grid items-start gap-4 desk:grid-cols-[14rem_minmax(0,1fr)]">
        <nav aria-label="On this page" className="hidden text-note desk:sticky desk:top-0 desk:block">
          <ul className="flex flex-col">
            {[...pages, ...(words.length ? [{ id: "words", title: "Words used" }] : [])].map((p) => (
              <li key={p.id}>
                <a className="block rounded-md px-3 py-2 hover:bg-accent" href={`#${p.id}`}>
                  {p.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex min-w-0 flex-col gap-4">
          {pages.map((p) => {
            const href = Object.keys(HELP_FOR).find((path) => HELP_FOR[path] === p.id && !NO_LINK.has(path));
            return (
              <section key={p.id} id={p.id} aria-labelledby={`${p.id}-title`} className="scroll-mt-4 rounded-md border border-border bg-card p-4 target:border-foreground">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 id={`${p.id}-title`} className="text-panel-title">
                    {p.title}
                  </h2>
                  {href && (
                    <Button size="sm" asChild variant="outline">
                      <Link href={href}>Open the page</Link>
                    </Button>
                  )}
                </div>
                <ul className="mt-3 flex max-w-3xl list-disc flex-col gap-2 pl-5 text-note">
                  {p.points.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </section>
            );
          })}
          {words.length > 0 && (
            <section id="words" aria-labelledby="words-title" className="scroll-mt-4 rounded-md border border-border bg-card p-4 target:border-foreground">
              <h2 id="words-title" className="text-panel-title">
                Words used
              </h2>
              <dl className="mt-3 divide-y divide-line text-note">
                {words.map(([w, d]) => (
                  <div key={w} className="grid gap-x-6 py-2.5 last:pb-0 sm:grid-cols-[12rem_1fr]">
                    <dt className="font-bold">{w}</dt>
                    <dd>{d}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          {pages.length === 0 && words.length === 0 && (
            <Empty icon={SearchIcon} title="Nothing in the help matches" hint="Try one word, such as source or preview.">
              <Button type="button" variant="outline" onClick={() => setTyped("")}>
                Show all
              </Button>
            </Empty>
          )}
        </div>
      </div>
    </div>
  );
}
