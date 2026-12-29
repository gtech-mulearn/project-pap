import { Crumbs } from "./parts";

/** The Help link's target for each console page: /admin/help#<id>. */
export const HELP_FOR: Record<string, string> = {
  "/admin": "dashboard",
  "/admin/queue": "to-verify",
  "/admin/reports": "reader-feedback",
  "/admin/coverage": "coverage",
  "/admin/record": "record",
  "/admin/new": "adding",
  "/admin/people": "people",
  "/admin/accounts": "accounts",
};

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
      "Use the buttons (New, Checked, Closed) and the type list to narrow the messages, then click one to read it with its replies.",
      "Editors and admins reply by email to the reader's verified address, after a preview. A failed email can be tried again.",
      "Mark a message as checked once you have compared it with the record. Press Close message to end it as answered or rejected (nothing public), or as corrected or explained, which puts your dated note on the record's public page. For corrected, pick the edit that fixed the record. A comment is only answered or rejected.",
    ],
  },
  {
    id: "tables",
    title: "A kind's table (from the side menu)",
    points: [
      "Search, filter and sort; the address keeps them, so you can share or bookmark a filtered table.",
      "Click a row to view the record, or Edit to open it ready to change.",
      "Export CSV downloads every row that matches the filters. Import CSV checks a file first and saves nothing until you confirm.",
      "Checkers can tick rows and verify them together, after a preview.",
    ],
  },
  {
    id: "record",
    title: "A record",
    points: [
      "View shows the record and its tabs: its own sections, photos, history, and where a source is cited.",
      "Edit opens the form. Every change asks for a reason and shows a preview first; nothing is saved until you confirm.",
      "Records added inside this one (an office term inside a person) are added from its tabs.",
      "Withdraw hides a record from the public site; it is kept and can be restored.",
    ],
  },
  {
    id: "adding",
    title: "Adding a record",
    points: [
      "Fill in the required fields, give a source and a reason, then Preview. The preview lists any warnings; tick that you have read them to save.",
      "A form you leave is kept as a draft in this browser, and offered when you open it again.",
      "Dates are typed day first: 31-03-2026.",
    ],
  },
  {
    id: "to-verify",
    title: "To verify",
    points: [
      "Each row is a record with values a checker has not yet confirmed. The buttons at the top show how many values wait for each kind; choose one to see only that kind.",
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
      "The buttons at the top list the people who need work, such as those with details missing or without a Malayalam name.",
      "Click a person to see what is missing, which values wait for a checker, and every record linked to them. Edit record opens the form.",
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
  return (
    <div className="flex flex-col gap-6">
      <Crumbs items={[{ label: "Help" }]} />
      <h1 className="text-panel-title font-bold">Help</h1>
      <nav aria-label="On this page" className="text-note">
        <ul className="flex flex-wrap gap-x-4 gap-y-1">
          {PAGES.map((p) => (
            <li key={p.id}>
              <a className="underline" href={`#${p.id}`}>
                {p.title}
              </a>
            </li>
          ))}
          <li>
            <a className="underline" href="#words">
              Words used
            </a>
          </li>
        </ul>
      </nav>
      {PAGES.map((p) => (
        <section key={p.id} id={p.id} aria-labelledby={`${p.id}-title`} className="scroll-mt-4">
          <h2 id={`${p.id}-title`} className="font-bold">
            {p.title}
          </h2>
          <ul className="mt-2 list-disc pl-5 text-note">
            {p.points.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
      ))}
      <section id="words" aria-labelledby="words-title" className="scroll-mt-4">
        <h2 id="words-title" className="font-bold">
          Words used
        </h2>
        <dl className="mt-2 grid gap-x-6 gap-y-2 text-note sm:grid-cols-[12rem_1fr]">
          {WORDS.map(([w, d]) => (
            <div key={w} className="contents">
              <dt className="font-bold">{w}</dt>
              <dd className="mb-2 sm:mb-0">{d}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
