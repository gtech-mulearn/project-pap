"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MapIcon, PlusIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { consoleRoutes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { StaffError, canAdmin, canEdit, parseValue, staff, type SourceInput } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { Button } from "./Button";
import { DataTable, WIDE, WIDEST, rowClick } from "./DataTable";
import { DateInput } from "./DateInput";
import { PageHeader, Panel } from "./kit";
import { LeaveGuard } from "./LeaveGuard";
import { LEVELS, levelLabel, type MapProblem, type MapUploadRow, type UploadAnswer } from "./mapData";
import { MapReport } from "./MapReport";
import { Picker } from "./Picker";
import { Badge, Empty, ErrorNote, Labelled, REASON_MAX, fileClass, inputClass } from "./parts";
import { rememberSource } from "./remember";
import { TableLoading } from "./Skeleton";
import { SourceBox, emptySource, readSource } from "./SourceBox";

const PAGE = 25;
const FILE_MAX = 20 * 1024 * 1024;
const VERSION = /^[a-z0-9][a-z0-9._-]{0,39}$/;
const num = (n: number) => n.toLocaleString("en-IN");
export const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "–");

export function UploadStatus({ status }: { status: string }) {
  if (status === "published") return <Badge tone="ok">Published</Badge>;
  if (status === "taken_back") return <Badge tone="muted">Taken back</Badge>;
  return <Badge tone="warn">Waiting for an admin</Badge>;
}

/** Every file of map shapes sent so far, newest first, and the form for a new one. */
export function MapShapes() {
  const me = useMe();
  const router = useRouter();
  const [offset, setOffset] = useState(0);
  const [adding, setAdding] = useState(false);
  const list = useQuery({
    queryKey: ["staff", "map-uploads", offset],
    queryFn: () => staff<{ uploads: MapUploadRow[]; next_offset: number | null }>(`map-uploads?limit=${PAGE}&offset=${offset}`),
    placeholderData: keepPreviousData,
  });
  const rows = list.data?.uploads ?? [];
  const next = list.data?.next_offset;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Map shapes" description="The outlines of seats, local bodies and wards. An editor uploads a file; nobody outside sees it until an admin publishes it.">
        {canAdmin(me) && (
          <Button asChild variant="outline">
            <Link href={consoleRoutes.mapSettings}>Map settings</Link>
          </Button>
        )}
        {canEdit(me) && !adding && (
          <Button type="button" onClick={() => setAdding(true)}>
            <PlusIcon aria-hidden className="size-4" />
            Upload shapes
          </Button>
        )}
      </PageHeader>
      {adding && <UploadForm onClose={() => setAdding(false)} onSaved={(id) => router.push(consoleRoutes.mapUpload(id))} />}
      <ErrorNote error={list.error} onRetry={list.refetch} />
      {list.isPending && <TableLoading label="Loading the uploads…" />}
      {list.data && rows.length === 0 && <Empty icon={MapIcon} title="No shapes uploaded yet" hint="The map can be turned on once at least one file of shapes is published." />}
      {rows.length > 0 && (
        <DataTable
          busy={list.isPlaceholderData}
          footer={
            (offset > 0 || next != null) && (
              <div className="flex gap-2">
                <Button type="button" size="sm" variant="outline" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - PAGE))}>
                  Newer
                </Button>
                <Button type="button" size="sm" variant="outline" disabled={next == null} onClick={() => next != null && setOffset(next)}>
                  Older
                </Button>
              </div>
            )
          }
        >
          <thead>
            <tr>
              <th scope="col">Shapes</th>
              <th scope="col">Status</th>
              <th scope="col" className={cn(WIDE, "text-right")}>
                New or changed
              </th>
              <th scope="col" className={cn(WIDE, "text-right")}>
                Left out
              </th>
              <th scope="col" className={WIDEST}>
                Uploaded
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id} className="cursor-pointer" onClick={rowClick(() => router.push(consoleRoutes.mapUpload(u.id)))}>
                <th scope="row">
                  <Link className="font-bold hover:underline" href={consoleRoutes.mapUpload(u.id)}>
                    {levelLabel(u.level)}, version {u.version_key}
                  </Link>
                  <span className="block text-row-meta break-all text-muted-foreground">{u.file_name}</span>
                </th>
                <td>
                  <UploadStatus status={u.status} />
                </td>
                <td className={cn(WIDE, "text-right tabular-nums")}>{num(u.counts.ready)}</td>
                <td className={cn(WIDE, "text-right tabular-nums")}>{num(u.counts.refused)}</td>
                <td className={cn(WIDEST, "text-muted-foreground")}>
                  {when(u.uploaded_at)}
                  <span className="block text-row-meta">{u.uploaded_by}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}
    </div>
  );
}

/** POST /map-uploads: checked first (?check=1, nothing kept), then sent to wait for an admin. */
function UploadForm({ onClose, onSaved }: { onClose: () => void; onSaved: (id: string) => void }) {
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [level, setLevel] = useState("");
  const [year, setYear] = useState("");
  const [version, setVersion] = useState("");
  const [versionOn, setVersionOn] = useState("");
  const [provisional, setProvisional] = useState(true);
  const [source, setSource] = useState(() => emptySource("link"));
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const dated = LEVELS.find((l) => l.value === level)?.dated ?? false;

  const send = useMutation({
    mutationFn: ({ body, check }: { body: FormData; check: boolean }) => staff<UploadAnswer>("map-uploads", { method: "POST", body, check }),
    onSuccess: (answer, { check }) => {
      if (check || !answer.created) return;
      rememberSource(source);
      toast.success("Shapes sent. They wait for an admin.");
      void queryClient.invalidateQueries({ queryKey: ["staff"] });
      onSaved(answer.id);
    },
  });
  const report = send.data;
  // "No shape in this file can be used" comes as a refusal, with the same list of problems.
  const refused = send.error instanceof StaffError && send.error.code === "nothing_usable" ? ((send.error.details?.problems ?? []) as MapProblem[]) : null;
  const ready = !!report?.created && send.variables?.check;

  /** Any change makes the last check old. */
  const change = (f: () => void) => {
    f();
    setProblem(null);
    if (!send.isIdle) send.reset();
  };

  const submit = (check: boolean) => {
    if (!file) return setProblem("Choose the GeoJSON file.");
    if (file.size > FILE_MAX) return setProblem("The file is larger than 20 MB.");
    if (!level) return setProblem("Choose what the shapes are.");
    if (dated && !/^\d{4}$/.test(year.trim())) return setProblem("Give the delimitation year of these seats or wards, such as 2025.");
    if (!VERSION.test(version.trim())) return setProblem("Name the version in lower case letters, digits, dots, hyphens or underscores, such as ksmart-2025.");
    const on = parseValue({ key: "version_on", type: "date", label: "", required: false }, versionOn);
    if (on.error) return setProblem(`Version date: ${on.error}`);
    const src: { source?: SourceInput; error?: string } = readSource(source);
    if (src.error) return setProblem(src.error);
    if (!reason.trim()) return setProblem("Give a reason: it is stored with the shapes.");
    setProblem(null);
    const body = new FormData();
    body.append("file", file);
    body.append("level", level);
    if (dated) body.append("delimitation_year", year.trim());
    body.append("version_key", version.trim());
    if (on.value) body.append("version_on", String(on.value));
    body.append("is_provisional", String(provisional));
    body.append("source", JSON.stringify(src.source));
    body.append("reason", reason.trim());
    send.mutate({ body, check });
  };

  return (
    <Panel
      title="Upload shapes"
      note="One GeoJSON file for one level. It is checked first, and nothing is kept until you send it."
      aside={
        <Button type="button" size="sm" variant="outline" disabled={send.isPending} onClick={onClose}>
          Cancel
        </Button>
      }
    >
      <LeaveGuard dirty={(!!file || !!reason) && !(report?.created && !send.variables?.check)} />
      <fieldset disabled={send.isPending} className="grid min-w-0 gap-4 md:grid-cols-2">
        <div className="md:col-span-2">
          <Labelled id="map-file" label="GeoJSON file (required)" hint="A FeatureCollection, up to 20 MB and 5,000 shapes. Each shape names its place by ID or official code.">
            <input id="map-file" type="file" accept=".geojson,.json,application/geo+json,application/json" className={fileClass} onChange={(e) => change(() => setFile(e.target.files?.[0] ?? null))} />
          </Labelled>
        </div>
        <Labelled id="map-level" label="What the shapes are (required)">
          <Picker id="map-level" value={level} options={LEVELS} onChange={(v) => change(() => setLevel(v))} />
        </Labelled>
        {dated && (
          <Labelled id="map-year" label="Delimitation year (required)" hint="The year in the places' IDs: 2008 for seats, 2025 for wards.">
            <input id="map-year" inputMode="numeric" maxLength={4} className={inputClass} placeholder="2025" value={year} onChange={(e) => change(() => setYear(e.target.value))} />
          </Labelled>
        )}
        <Labelled id="map-version" label="Version name (required)" hint="A name for this set, such as ksmart-2025. A corrected shape needs a new name.">
          <input id="map-version" className={inputClass} placeholder="ksmart-2025" maxLength={40} value={version} onChange={(e) => change(() => setVersion(e.target.value))} />
        </Labelled>
        <Labelled id="map-date" label="Version date" hint="Optional: 31-03-2026.">
          <DateInput id="map-date" value={versionOn} onChange={(typed) => change(() => setVersionOn(typed))} />
        </Labelled>
        <label className="flex items-start gap-2 text-note md:col-span-2">
          <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-foreground" checked={provisional} onChange={(e) => change(() => setProvisional(e.target.checked))} />
          Provisional: not the final, notified boundary. Readers see a notice beside the map.
        </label>
        <div className="md:col-span-2">
          <SourceBox value={source} editing={false} reason={reason} onChange={(s) => change(() => setSource(s))} />
        </div>
        <div className="md:col-span-2">
          <Labelled id="map-reason" label="Reason (required)" hint="Stored with the shapes.">
            <textarea id="map-reason" className={cn(inputClass, "h-20 py-2")} maxLength={REASON_MAX} value={reason} onChange={(e) => change(() => setReason(e.target.value))} />
          </Labelled>
        </div>
      </fieldset>

      {problem && (
        <p role="alert" className="text-destructive">
          {problem}
        </p>
      )}
      {refused ? (
        <div role="alert" className="flex flex-col gap-3">
          <p className="font-bold text-destructive">No shape in this file can be used. Nothing was kept.</p>
          <MapReport problems={refused} />
        </div>
      ) : (
        <ErrorNote error={send.error} />
      )}
      {report && (
        <div role="status" className="flex flex-col gap-3">
          <p className="font-bold">{report.created ? "Checked. Nothing is kept yet." : "Every shape in this file is already shown. There is nothing to send."}</p>
          <MapReport counts={report.counts} problems={report.problems} />
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant={ready ? "outline" : "default"} disabled={send.isPending} onClick={() => submit(true)}>
          {send.isPending && send.variables.check ? "Checking…" : ready ? "Check again" : "Check the file"}
        </Button>
        {(ready || (send.isPending && !send.variables.check)) && (
          <Button type="button" disabled={send.isPending} onClick={() => submit(false)}>
            {send.isPending ? "Sending…" : "Send to an admin"}
          </Button>
        )}
      </div>
    </Panel>
  );
}
