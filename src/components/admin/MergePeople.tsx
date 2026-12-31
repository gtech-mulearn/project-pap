"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowLeftRightIcon, MergeIcon, UsersIcon } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { consoleRoutes } from "@/lib/routes";
import { canEdit, formText, staff } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { Button } from "./Button";
import { splitLabel } from "./catalogue";
import { ConfirmWrite } from "./ConfirmWrite";
import { PageHeader, Panel } from "./kit";
import { Badge, Empty, ErrorNote, Labelled, Loading, choiceClass, searchRecords } from "./parts";
import { RecordRows, personLine, readPerson, shortId, usePerson } from "./PeopleList";
import { SearchSelect, type Option } from "./SearchSelect";
import { TableLoading } from "./Skeleton";

/** One "maybe the same person" question (GET /merge-queue, §34): the first person is the one the loader added. */
type Case = { id: string; people: { id: string; name: string | null }[]; queued_at: string; signals: string[] };

const signalText = (code: string) => code.charAt(0).toUpperCase() + code.slice(1).replace(/_/g, " ");

/**
 * People by name, each with what the API says of them and the end of their ID. The API's list names no office, so the
 * people who share a name with another are read too (#253): only those, as a list has up to 50.
 */
async function searchPeople(q: string): Promise<Option[]> {
  const found = await searchRecords(["person"], q, () => "Person");
  const name = (o: Option) => o.label.trim().toLowerCase();
  return Promise.all(
    found.map(async (o) => {
      const twin = found.some((x) => x !== o && name(x) === name(o));
      const line = twin ? await readPerson(o.value).then(personLine, () => null) : null;
      return { ...o, hint: line ?? [o.hint, shortId(o.value)].filter(Boolean).join(" · ") };
    }),
  );
}

/**
 * Merging people stored twice (§34, issue #69): the loaders' open questions, and any two people an editor picks. The
 * picks are in the address (?keep=, ?from=), so a person's page can open this with one chosen and Back keeps both.
 */
export function MergePeople() {
  const editor = canEdit(useMe());
  return (
    <section className="flex flex-col gap-4">
      <PageHeader
        crumbs={[{ label: "Merge people" }]}
        title="Merge people"
        description="For one person stored twice. Everything on the duplicate then shows under the person you keep. Nothing is deleted, and a merge can be undone."
      />
      {editor ? <PickTwo /> : <p className="text-note text-muted-foreground">Only editors can merge people. You can read the open cases below.</p>}
      <Cases editor={editor} />
    </section>
  );
}

function PickTwo() {
  const router = useRouter();
  const address = useSearchParams();
  const keepId = address.get("keep") ?? "";
  const fromId = address.get("from") ?? "";
  const [open, setOpen] = useState(false);
  const pick = (keep: string, from: string) => {
    const next = new URLSearchParams({ ...(keep && { keep }), ...(from && { from }) });
    window.history.replaceState(null, "", `/admin/merges${next.size ? `?${next}` : ""}`);
  };
  const keepData = usePerson(keepId).data;
  const fromData = usePerson(fromId).data;
  const keep = keepData?.record;
  const from = fromData?.record;
  // An ID that was merged earlier answers with the person kept, so two different IDs can already be one person.
  const same = !!keep && keep.id === from?.id;
  const name = (p: typeof keep) => p?.label || p?.id || "";
  const full = (d: typeof keepData) => (d ? `${name(d.record)} (${personLine(d)})` : "");

  return (
    <Panel title="Merge two records" note="The same name is not enough: compare the father's name and age in both affidavits first.">
      <div className="grid items-start gap-4 md:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-3">
          <Labelled id="merge-keep" label="Person to keep">
            <SearchSelect id="merge-keep" value={keepId} selectedLabel={name(keep) || undefined} searchKey="person" search={searchPeople} onChange={(id) => pick(id, fromId)} placeholder="Type a name" />
          </Labelled>
          {keepId && <PersonCard id={keepId} />}
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <Labelled id="merge-from" label="Duplicate to merge into them">
            <SearchSelect id="merge-from" value={fromId} selectedLabel={name(from) || undefined} searchKey="person" search={searchPeople} onChange={(id) => pick(keepId, id)} placeholder="Type a name" />
          </Labelled>
          {fromId && <PersonCard id={fromId} />}
        </div>
      </div>
      {same && (
        <p role="status" className="notice-warn p-3">
          Both choices are the same person. Pick two different records.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={!keep || !from || same} onClick={() => setOpen(true)}>
          <MergeIcon aria-hidden className="size-4" />
          Merge
        </Button>
        <Button type="button" variant="outline" disabled={!keepId && !fromId} onClick={() => pick(fromId, keepId)}>
          <ArrowLeftRightIcon aria-hidden className="size-4" />
          Swap
        </Button>
      </div>
      {open && keep && from && (
        <ConfirmWrite
          title={`Keep ${full(keepData)}. Merge in ${full(fromData)}?`}
          description="Say in the reason what shows they are one person, such as both affidavits. Leave out addresses, phone numbers and PAN."
          path="merges"
          body={{ from_person_id: from.id, into_person_id: keep.id }}
          label="Merge"
          effect={<MergeEffect from={full(fromData)} into={full(keepData)} />}
          saved="Merged. The duplicate now opens the person you kept."
          onSaved={() => router.push(consoleRoutes.person(keep.id))}
          onClose={() => setOpen(false)}
        />
      )}
    </Panel>
  );
}

const MergeEffect = ({ from, into }: { from: string; into: string }) => (
  <>
    The separate page of <strong>{from}</strong> goes, and its old address opens <strong>{into}</strong>, who also gets its offices, elections, affidavits, works and promises.
  </>
);

/** What is recorded about one person, to compare with another. */
function PersonCard({ id }: { id: string }) {
  const q = usePerson(id);
  if (q.isPending) return <Loading label="Loading the person…" />;
  if (!q.data) return <ErrorNote error={q.error} onRetry={q.refetch} />;
  const { record: p, sections, affidavits, published } = q.data;
  const ml = formText(p.values?.["name.ml"]?.value);
  const groups = [...sections.map((s) => ({ key: `${s.kind}/${s.via}`, title: splitLabel(s.label).name, rows: s.rows })), { key: "affidavits", title: "Affidavit", rows: affidavits }].filter((g) => g.rows.length > 0);
  return (
    <div className="flex flex-col gap-3 rounded-sm border border-border p-3">
      <div>
        <p className="text-row-meta text-muted-foreground">{personLine(q.data)}</p>
        <Link href={consoleRoutes.person(p.id)} target="_blank" rel="noreferrer" className="text-row-title font-bold break-words underline underline-offset-4">
          {p.label || p.id}
          <span className="sr-only"> (opens in a new tab)</span>
        </Link>
        {ml && (
          <p lang="ml" className="text-muted-foreground">
            {ml}
          </p>
        )}
        <p className="mt-1 flex flex-wrap gap-1">
          <Badge tone={published ? "ok" : "muted"}>{published ? "On the public site" : "Not on the public site"}</Badge>
          {p.withdrawn && <Badge tone="bad">Withdrawn</Badge>}
        </p>
      </div>
      {groups.map((g) => (
        <div key={g.key}>
          <h3 className="mb-1 font-bold">{g.title}</h3>
          <RecordRows rows={g.rows} />
        </div>
      ))}
      {groups.length === 0 && <p className="text-muted-foreground">No linked records.</p>}
    </div>
  );
}

function Cases({ editor }: { editor: boolean }) {
  const q = useQuery({ queryKey: ["staff", "merge-queue"], queryFn: () => staff<{ items: Case[] }>("merge-queue").then((r) => r.items) });
  const [open, setOpen] = useState<Case | null>(null);
  return (
    <Panel title="Possible duplicates" count={q.data?.length} note="People the data loaders added who may already be on record.">
      {q.isPending && <TableLoading />}
      <ErrorNote error={q.error} onRetry={q.refetch} />
      {q.data?.length === 0 && <Empty icon={UsersIcon} title="No open cases" />}
      {!!q.data?.length && (
        <ul className="divide-y divide-line">
          {q.data.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
              <div className="min-w-0">
                <p className="flex flex-wrap gap-x-2 font-bold break-words">
                  {c.people.map((p, i) => (
                    <span key={p.id}>
                      {i > 0 && <span className="mr-2 font-normal text-muted-foreground">and</span>}
                      <Link href={consoleRoutes.person(p.id)} className="underline-offset-4 hover:underline">
                        {p.name || p.id}
                      </Link>
                      {p.name && <span className="ml-1 font-normal text-muted-foreground">({shortId(p.id)})</span>}
                    </span>
                  ))}
                </p>
                <p className="text-row-meta text-muted-foreground">{c.signals.map(signalText).join(", ")}</p>
              </div>
              {editor && (
                <Button size="sm" variant="outline" aria-label={`Compare ${c.people[0]?.name ?? "these people"}`} onClick={() => setOpen(c)}>
                  Compare
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {open && <Decide item={open} onClose={() => setOpen(null)} />}
    </Panel>
  );
}

/** Decides one case (POST /merge-queue/{id}/resolve): the added person is one of the others, or is not. */
function Decide({ item, onClose }: { item: Case; onClose: () => void }) {
  const [added, ...others] = item.people;
  const [choice, setChoice] = useState("");
  const nameOf = (p: Case["people"][number]) => (p.name ? `${p.name} (${shortId(p.id)})` : p.id);
  const match = others.find((p) => p.id === choice);
  const options = [
    ...others.map((p, i) => ({ value: p.id, label: others.length > 1 ? `Same person as ${nameOf(p)} (already on record, ${i + 1})` : "Same person: merge them" })),
    { value: "mint_new", label: "Different people: keep both" },
    { value: "reject", label: "The question is wrong: close it" },
  ];
  return (
    <ConfirmWrite
      title="Are these one person?"
      description="The same name is not enough: compare the father's name and age in the affidavits first."
      path={`merge-queue/${encodeURIComponent(item.id)}/resolve`}
      body={match ? { resolution: "match_existing", person_id: match.id } : choice ? { resolution: choice } : null}
      label={match ? "Merge" : choice === "reject" ? "Close the question" : "Keep both"}
      effect={match ? <MergeEffect from={nameOf(added)} into={nameOf(match)} /> : "Both people stay as they are, and this question is closed."}
      saved={match ? "Merged. The duplicate now opens the person already on record." : "Question closed. Both people stay."}
      onClose={onClose}
    >
      <div className="grid items-start gap-4 text-note md:grid-cols-2">
        {item.people.map((p, i) => (
          <div key={p.id} className="flex min-w-0 flex-col gap-1">
            <p className="font-bold">{i === 0 ? "Added by the loader" : `Already on record${others.length > 1 ? ` (${i})` : ""}`}</p>
            <PersonCard id={p.id} />
          </div>
        ))}
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-row-title font-bold">Your decision</legend>
        {options.map((o) => (
          <label key={o.value} className={choiceClass(choice === o.value)}>
            <input type="radio" name="merge-decision" className="mt-0.5 size-4 shrink-0 accent-foreground" checked={choice === o.value} onChange={() => setChoice(o.value)} />
            {o.label}
          </label>
        ))}
      </fieldset>
    </ConfirmWrite>
  );
}
