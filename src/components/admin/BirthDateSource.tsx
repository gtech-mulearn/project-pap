"use client";

import { useQuery } from "@tanstack/react-query";
import { CheckIcon, FileTextIcon } from "lucide-react";
import { recordPath, staff, type RecordDetail } from "@/lib/staff/client";
import { Button } from "./Button";
import { recordTitle } from "./parts";
import { usePerson, type PersonRecord } from "./PeopleList";
import { emptySource, type SourceState } from "./SourceBox";

/** A person's date of birth: kept only for an MP or MLA, and only from their own affidavit or official member profile (the server refuses anything else). */
export const BIRTH_DATE = "birth_date";

type Choice = { id: string; title: string };

/** Where the Lok Sabha and the Kerala Assembly publish their member profiles. */
const PROFILE_SITE = /^https?:\/\/(www\.)?(sansad\.in|niyamasabha\.org)\//i;
/** The person's own records, whose sources can include their member profile. */
const OWN = new Set(["person_link", "office_term", "candidacy", "party_position"]);

/** Whether the person has, or had, an MP or MLA term. A merged person's older terms may hang on the retired ID, so those count as yes. */
const heldSeat = (p: PersonRecord) =>
  p.merges.merged_from.length > 0 ||
  p.sections.some((s) => s.kind === "office_term" && s.rows.some((r) => !r.withdrawn && /#(mp|mla)$/.test(String(r.values?.post_id?.value ?? ""))));

/** The 12-character IDs of the sources the person's affidavits, details and own records cite, each once. */
const citedSources = (p: PersonRecord) => {
  const rows = [...p.affidavits, p.record, ...p.sections.filter((s) => OWN.has(s.kind)).flatMap((s) => s.rows)];
  return [...new Set(rows.filter((r) => !r.withdrawn).flatMap((r) => Object.values(r.values ?? {}).flatMap((v) => (v.source ? [v.source] : []))))];
};

/** Whether a date of birth may cite this document (the server's rule: pap/ingest/birth_date.py). */
const accepted = (d: RecordDetail) => {
  const shown = (key: string) => d.fields.find((f) => f.key === key)?.shown?.value;
  const type = shown("record_type_code");
  return !d.withdrawn && (type === "affidavit_form_26" || (type === "member_profile" && PROFILE_SITE.test(String(shown("url") ?? ""))));
};

/** What the person's edit form needs to know: whether to show the date of birth, and the documents it may cite once one is typed. */
export function useBirthDate(personId: string | undefined, typed: boolean) {
  const person = usePerson(personId ?? "");
  const ids = person.data ? citedSources(person.data) : [];
  const documents = useQuery({
    queryKey: ["staff", "birth-date-sources", ...ids],
    enabled: typed && ids.length > 0,
    queryFn: async (): Promise<Choice[]> => {
      const found = await Promise.all(ids.map((id) => staff<RecordDetail>(recordPath(id))));
      return found.flatMap((d, i) => (accepted(d) ? [{ id: ids[i], title: recordTitle(d) }] : []));
    },
  });
  return {
    // When the person cannot be read the field stays: the server has the last word.
    allowed: !!personId && (person.isError || (!!person.data && heldSeat(person.data))),
    failed: person.isError || documents.isError,
    choices: person.data && !ids.length ? [] : documents.data,
  };
}

/** Beside a typed date of birth: the person's affidavits and official profile, each one click to cite, and a reminder when the save changes other fields too. */
export function BirthDateSource({
  choices,
  failed,
  source,
  others,
  onPick,
}: {
  choices: Choice[] | undefined;
  failed: boolean;
  source: SourceState;
  /** The labels of the other fields this save would change. */
  others: string[];
  onPick: (next: SourceState) => void;
}) {
  return (
    <div role="group" aria-label="Source of the date of birth" className="notice-warn flex flex-col gap-2 p-3 text-note">
      <p>
        <strong>A date of birth needs this person’s own affidavit, or their member profile on sansad.in or niyamasabha.org, as its source.</strong> Enter it only as that document prints it; never work it out from an age.
      </p>
      {failed ? (
        <p>Their documents could not be read. Choose “Already in PAP” below and search for the affidavit or profile.</p>
      ) : !choices ? (
        <p role="status">Looking for their documents…</p>
      ) : choices.length === 0 ? (
        <p>No affidavit or member profile is cited on this person’s record yet. Choose “A web link” below, give the link of their profile, and pick “Member profile” as its type under More details.</p>
      ) : (
        <div className="flex flex-col items-start gap-2">
          {choices.map((a) => {
            const picked = source.mode === "existing" && source.id === a.id;
            const Icon = picked ? CheckIcon : FileTextIcon;
            return (
              <Button
                key={a.id}
                type="button"
                variant="outline"
                aria-pressed={picked}
                className="h-auto min-h-control max-w-full py-1.5 text-left whitespace-normal"
                onClick={() => !picked && onPick({ ...emptySource("existing"), id: a.id, idLabel: a.title })}
              >
                <Icon aria-hidden className="size-4 shrink-0" />
                <span className="min-w-0 break-words">
                  {picked ? "Using" : "Use"}: {a.title}
                </span>
              </Button>
            );
          })}
        </div>
      )}
      {others.length > 0 && (
        <p>
          <strong>Save the date of birth by itself.</strong> One save has one source, so {others.join(", ")} would cite this document too.
        </p>
      )}
    </div>
  );
}
