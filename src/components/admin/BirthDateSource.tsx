"use client";

import { useQuery } from "@tanstack/react-query";
import { CheckIcon, FileTextIcon } from "lucide-react";
import { recordPath, staff, type RecordDetail } from "@/lib/staff/client";
import { Button } from "./Button";
import { recordTitle } from "./parts";
import { usePerson, type PersonRecord } from "./PeopleList";
import { emptySource, type SourceState } from "./SourceBox";

/** A person's date of birth: kept only for an MP or MLA, and only from their own affidavit (the server refuses anything else). */
export const BIRTH_DATE = "birth_date";

type Affidavit = { id: string; title: string };

/** Whether the person has, or had, an MP or MLA term. A merged person's older terms may hang on the retired ID, so those count as yes. */
const heldSeat = (p: PersonRecord) =>
  p.merges.merged_from.length > 0 ||
  p.sections.some((s) => s.kind === "office_term" && s.rows.some((r) => !r.withdrawn && /#(mp|mla)$/.test(String(r.values?.post_id?.value ?? ""))));

/** The 12-character IDs of the sources the person's affidavits cite, each once. */
const affidavitSources = (p: PersonRecord) => [
  ...new Set(p.affidavits.filter((a) => !a.withdrawn).flatMap((a) => Object.values(a.values ?? {}).flatMap((v) => (v.source ? [v.source] : [])))),
];

/** What the person's edit form needs to know: whether to show the date of birth, and the affidavits it may cite once one is typed. */
export function useBirthDate(personId: string | undefined, typed: boolean) {
  const person = usePerson(personId ?? "");
  const ids = person.data ? affidavitSources(person.data) : [];
  const documents = useQuery({
    queryKey: ["staff", "affidavit-sources", ...ids],
    enabled: typed && ids.length > 0,
    queryFn: async (): Promise<Affidavit[]> => {
      const found = await Promise.all(ids.map((id) => staff<RecordDetail>(recordPath(id))));
      // An affidavit's values can also cite other documents, such as a results page.
      return found.flatMap((d, i) => (!d.withdrawn && d.fields.find((f) => f.key === "record_type_code")?.shown?.value === "affidavit_form_26" ? [{ id: ids[i], title: recordTitle(d) }] : []));
    },
  });
  return {
    // When the person cannot be read the field stays: the server has the last word.
    allowed: !!personId && (person.isError || (!!person.data && heldSeat(person.data))),
    failed: person.isError || documents.isError,
    affidavits: person.data && !ids.length ? [] : documents.data,
  };
}

/** Beside a typed date of birth: the person's affidavits, each one click to cite, and a reminder when the save changes other fields too. */
export function BirthDateSource({
  affidavits,
  failed,
  source,
  others,
  onPick,
}: {
  affidavits: Affidavit[] | undefined;
  failed: boolean;
  source: SourceState;
  /** The labels of the other fields this save would change. */
  others: string[];
  onPick: (next: SourceState) => void;
}) {
  return (
    <div role="group" aria-label="Source of the date of birth" className="notice-warn flex flex-col gap-2 p-3 text-note">
      <p>
        <strong>A date of birth needs this person’s own affidavit as its source.</strong> Enter it only if the affidavit prints the full date; never work it out from an age.
      </p>
      {failed ? (
        <p>Their affidavits could not be read. Choose “Already in PAP” below and search for the affidavit.</p>
      ) : !affidavits ? (
        <p role="status">Looking for their affidavits…</p>
      ) : affidavits.length === 0 ? (
        <p>PAP has no affidavit document on this person’s record. Add the affidavit to their candidacy first.</p>
      ) : (
        <div className="flex flex-col items-start gap-2">
          {affidavits.map((a) => {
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
          <strong>Save the date of birth by itself.</strong> One save has one source, so {others.join(", ")} would cite the affidavit too.
        </p>
      )}
    </div>
  );
}
