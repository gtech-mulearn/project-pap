"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { consoleRoutes } from "@/lib/routes";
import { StaffError, canAdmin, isoToDmy, staff } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { Button } from "./Button";
import { PageHeader, Panel } from "./kit";
import { fitPaths, levelLabel, type MapUpload } from "./mapData";
import { MapReport } from "./MapReport";
import { UploadStatus, when } from "./MapShapes";
import { ErrorNote, Popup, ReasonAction, withAccepted } from "./parts";
import { DetailSkeleton, LinesSkeleton } from "./Skeleton";

type Effect = { earlier_shape_shown: number; no_shape: number; unchanged: number };
const num = (n: number) => n.toLocaleString("en-IN");
const places = (n: number) => `${num(n)} ${n === 1 ? "place" : "places"}`;

/** One file of shapes: its report, its preview, and for an admin the way to publish it or take it back. */
export function MapUploadView({ id }: { id: string }) {
  const me = useMe();
  const [asking, setAsking] = useState<"publish" | "take-back" | null>(null);
  const path = `map-uploads/${encodeURIComponent(id)}`;
  const q = useQuery({ queryKey: ["staff", "map-upload", id], queryFn: () => staff<MapUpload>(path) });
  const crumbs = [{ label: "Map shapes", href: consoleRoutes.mapShapes }];
  if (q.isPending) return <DetailSkeleton />;
  if (!q.data)
    return (
      <div className="flex flex-col gap-4">
        <PageHeader crumbs={crumbs} title="Map shapes" />
        <ErrorNote error={q.error} onRetry={q.refetch} />
      </div>
    );
  const u = q.data;
  const published = u.status === "published";
  const facts: [string, React.ReactNode][] = [
    ["File", u.file_name],
    ["Boundaries", u.is_provisional ? "Provisional" : "Final"],
    ...(u.version_on ? [["Version date", isoToDmy(u.version_on)] as [string, string]] : []),
    [
      "Source",
      u.source.id ? (
        <Link key="source" className="underline underline-offset-4" href={consoleRoutes.record(u.source.id)}>
          {u.source.title?.en ?? u.source.id}
        </Link>
      ) : (
        "–"
      ),
    ],
    ["Uploaded", `${when(u.uploaded_at)} by ${u.uploaded_by}`],
    ["Reason", u.reason?.en ?? "–"],
    ...(u.decided_at ? ([[published ? "Published" : "Taken back", `${when(u.decided_at)} by ${u.decided_by}: ${u.decision_reason?.en ?? "–"}`]] as [string, string][]) : []),
  ];

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        crumbs={crumbs}
        title={
          <>
            {levelLabel(u.level)}, version {u.version_key} <UploadStatus status={u.status} />
          </>
        }
      >
        {canAdmin(me) &&
          (published ? (
            <Button type="button" variant="danger" onClick={() => setAsking("take-back")}>
              Take back
            </Button>
          ) : (
            <Button type="button" disabled={!u.source.publishable} onClick={() => setAsking("publish")}>
              {u.status === "taken_back" ? "Publish again" : "Publish"}
            </Button>
          ))}
      </PageHeader>
      {!u.source.publishable && <p className="notice-warn p-3 text-note">The source is link-only, so these shapes cannot be published until the owner clears it.</p>}
      {u.status === "waiting" && !canAdmin(me) && <p className="text-note text-muted-foreground">Only an admin can publish these shapes. Readers do not see them yet.</p>}

      <Panel title="Details">
        <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-[10rem_1fr]">
          {facts.map(([name, value]) => (
            <div key={name} className="contents">
              <dt className="text-muted-foreground">{name}</dt>
              <dd className="min-w-0 break-words">{value}</dd>
            </div>
          ))}
        </dl>
      </Panel>
      <Panel title="Report">
        <MapReport counts={u.counts} problems={u.problems} />
      </Panel>
      <Panel title="Preview">
        <Preview path={path} id={id} />
      </Panel>
      {asking && <Decide upload={u} path={`${path}/${asking}`} what={asking} onClose={() => setAsking(null)} />}
    </div>
  );
}

type Layer = { features: { id: string; properties: { label: string }; geometry: unknown }[] };
type ShapesPage = { new: Layer; shown_now: Layer; next_offset: number | null };
const SIZE = 600;

/** GET /map-uploads/{id}/shapes: the file's shapes as solid lines over the ones shown when it was checked, dashed. */
function Preview({ path, id }: { path: string; id: string }) {
  const q = useQuery({
    queryKey: ["staff", "map-upload", id, "shapes"],
    staleTime: Infinity, // an upload never changes
    queryFn: async () => {
      const [fresh, old]: [Layer["features"], Layer["features"]] = [[], []];
      for (let offset: number | null = 0; offset !== null; ) {
        const page: ShapesPage = await staff<ShapesPage>(`${path}/shapes?limit=500&offset=${offset}`);
        fresh.push(...page.new.features);
        old.push(...page.shown_now.features);
        offset = page.next_offset;
      }
      return { fresh, old };
    },
  });
  const drawn = useMemo(() => {
    if (!q.data) return null;
    const { fresh, old } = q.data;
    const paths = fitPaths([...fresh, ...old].map((f) => f.geometry), SIZE);
    return { fresh: fresh.map((f, i) => ({ id: f.id, label: f.properties.label, d: paths[i] })), old: old.map((f, i) => ({ id: f.id, d: paths[fresh.length + i] })) };
  }, [q.data]);
  if (q.isPending) return <LinesSkeleton label="Loading the shapes…" />;
  if (!drawn) return <ErrorNote error={q.error} onRetry={q.refetch} />;
  return (
    <div className="flex flex-col gap-2">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={`Preview: ${num(drawn.fresh.length)} shapes in the file, ${num(drawn.old.length)} shown before it`} className="w-full max-w-2xl rounded-sm border border-border bg-background">
        {drawn.fresh.map((s) => (
          <path key={s.id} d={s.d} fillRule="evenodd" vectorEffect="non-scaling-stroke" strokeWidth={1} className="fill-foreground/10 stroke-foreground hover:fill-foreground/30">
            <title>{s.label}</title>
          </path>
        ))}
        {drawn.old.map((s) => (
          <path key={s.id} d={s.d} vectorEffect="non-scaling-stroke" strokeWidth={1.5} strokeDasharray="4 3" className="pointer-events-none fill-none stroke-destructive" />
        ))}
      </svg>
      <p className="text-row-meta text-muted-foreground">
        Solid lines: this file. Point at a shape to see its name.{drawn.old.length > 0 && " Dashed lines: the shapes shown when it was checked."}
      </p>
    </div>
  );
}

/** POST /map-uploads/{id}/publish or /take-back: a preview with each warning to tick, then the change. */
function Decide({ upload, path, what, onClose }: { upload: MapUpload; path: string; what: "publish" | "take-back"; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [effect, setEffect] = useState<Effect | null>(null);
  const publish = what === "publish";
  const save = useMutation({
    mutationFn: ({ reason, accept }: { reason: string; accept: string[] }) => staff(path, { method: "POST", body: withAccepted({ reason }, accept) }),
    onSuccess: () => {
      toast.success(publish ? "Shapes published." : "Shapes taken back.");
      onClose();
    },
    // After a failure too: a slow answer can be lost although the server finished.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["staff"] }),
  });
  const lost = save.error instanceof StaffError && (save.error.status === 0 || save.error.status >= 502);
  return (
    <Popup
      title={publish ? "Publish these shapes?" : "Take these shapes back?"}
      description={`${levelLabel(upload.level)}, version ${upload.version_key}`}
      busy={save.isPending}
      onClose={onClose}
    >
      {lost && <p className="notice-warn p-3 text-note">The answer did not arrive, but the change may have been made. Close this box and look at the status before you try again.</p>}
      <ReasonAction
        label={publish ? "Publish" : "Take back"}
        busyLabel={publish ? "Publishing…" : "Taking back…"}
        danger={!publish}
        tickEach
        busy={save.isPending}
        error={save.error}
        onCancel={onClose}
        effect={
          publish ? (
            <p>{upload.counts.ready === 1 ? "1 shape becomes" : `${num(upload.counts.ready)} shapes become`} the ones the public map uses. Readers see them only while the map is on.</p>
          ) : (
            effect && (
              <ul className="list-disc pl-5">
                <li>{places(effect.no_shape)} will have no shape.</li>
                <li>{places(effect.earlier_shape_shown)} will show an earlier shape again.</li>
                <li>{places(effect.unchanged)} will not change.</li>
              </ul>
            )
          )
        }
        onPreview={async (reason) => {
          save.reset();
          const answer = await staff<{ effect?: Effect }>(path, { method: "POST", body: { reason }, check: true });
          setEffect(answer.effect ?? null);
          return answer;
        }}
        onSubmit={(reason, accept) => save.mutate({ reason, accept })}
      />
    </Popup>
  );
}
