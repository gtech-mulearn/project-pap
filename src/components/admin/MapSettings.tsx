"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { consoleRoutes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { StaffError, canAdmin, parseValue, staff } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { Button } from "./Button";
import { kindLabel } from "./catalogue";
import { PageHeader, Panel } from "./kit";
import { LeaveGuard } from "./LeaveGuard";
import { changedSettings, levelLabel, settingValues, type MapSettingsAnswer, type MapValues } from "./mapData";
import { when } from "./MapShapes";
import { Badge, ErrorNote, Labelled, Popup, ReasonAction, choiceClass, inputClass, searchRecords, useKinds, useRecordTitle } from "./parts";
import { SearchSelect } from "./SearchSelect";
import { PanelsSkeleton } from "./Skeleton";

const PATH = "settings/map";
const NOTICE_MAX = 300;
const START_KINDS = ["constituency", "district"];
/** shortcut: the home page map reads only the switch and the notice so far. Take a line out when it uses that setting. */
const NOT_USED = "The home page map does not use this yet.";
const LEVELS_FIXED = "The home page map needs all three levels for now: leave them ticked.";
const num = (n: number) => n.toLocaleString("en-IN");
const onOff = (v: boolean) => (v ? "On" : "Off");

function noticeProblem(notice: MapValues["notice"]): string | null {
  for (const [tag, name] of [["en", "English"], ["ml", "Malayalam"]] as const) {
    const text = notice[tag].trim();
    if (!text) return `The notice in ${name} is empty.`;
    const { error } = parseValue({ key: "notice", type: "text", language: tag, label: "", required: true }, text);
    if (error) return `The notice in ${name}: ${error}`;
  }
  return null;
}

/** GET and PATCH /settings/map: everyone reads what the public map shows; admins change it. */
export function MapSettings() {
  const admin = canAdmin(useMe());
  const queryClient = useQueryClient();
  const kinds = useKinds();
  const q = useQuery({ queryKey: ["staff", "map-settings"], queryFn: () => staff<MapSettingsAnswer>(PATH) });
  /** Only what this person changed, so that a colleague's newer change is kept. */
  const [draft, setDraft] = useState<Partial<MapValues>>({});
  const [startLabel, setStartLabel] = useState<string>();
  const [problem, setProblem] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [stale, setStale] = useState(false);

  const now = q.data && settingValues(q.data);
  const value = now && { ...now, ...draft };
  const savedStart = useRecordTitle(now?.start_place ?? undefined);

  if (q.isPending) return <PanelsSkeleton panels={3} label="Loading the map settings…" />;
  if (!q.data || !now || !value)
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Map settings" />
        <ErrorNote error={q.error} onRetry={q.refetch} />
      </div>
    );

  const answer = q.data;
  const changes = changedSettings(now, draft);
  const dirty = Object.keys(changes).length > 0;
  const set = (patch: Partial<MapValues>) => (setDraft({ ...draft, ...patch }), setProblem(null));
  const startName = (id: string | null) => (id === null ? "The whole mapped area" : id === now.start_place ? (savedStart ?? id) : (startLabel ?? id));
  const backgroundName = (code: string) => answer.choices.backgrounds.find((b) => b.code === code)?.label ?? code;
  const words: { [K in keyof MapValues]: (v: MapValues[K]) => string } = {
    enabled: onOff,
    levels: (v) => answer.choices.levels.filter((l) => v.includes(l)).map(levelLabel).join(", "),
    background: backgroundName,
    use_location: onOff,
    pin_search: onOff,
    start_place: startName,
    notice: (v) => `${v.en} / ${v.ml}`,
  };
  const say = <K extends keyof MapValues>(code: K, v: MapValues[K]) => words[code](v);

  const review = () => {
    if (!value.levels.length) return setProblem("Leave at least one level ticked. To hide everything, turn the map off.");
    const bad = changes.notice && noticeProblem(changes.notice);
    if (bad) return setProblem(bad);
    setStale(false);
    setAsking(true);
  };

  /** A setting's box: its control, and who changed it last. */
  const box = (code: keyof MapValues, title: string, note: string | undefined, children: ReactNode) => {
    const s = answer.settings.find((x) => x.code === code);
    return (
      <Panel title={title} note={note} aside={code in changes && <Badge tone="warn">Not saved</Badge>}>
        <fieldset disabled={!admin} aria-label={title} className="flex min-w-0 flex-col gap-3">
          {children}
        </fieldset>
        <p className="text-row-meta text-muted-foreground">
          {s?.changed_at ? `Changed ${when(s.changed_at)} by ${s.changed_by ?? "–"}${s.reason?.en ? `: ${s.reason.en}` : ""}` : "Never changed."}
        </p>
      </Panel>
    );
  };
  const tick = (code: "enabled" | "use_location" | "pin_search", label: string, blocked = false) => (
    <label className="flex items-center gap-2">
      <input type="checkbox" className="size-4 shrink-0 accent-foreground" checked={value[code]} disabled={blocked && !value[code]} onChange={(e) => set({ [code]: e.target.checked })} />
      {label}
    </label>
  );
  const pins = answer.pin_coverage;
  const noShapes = answer.places_with_a_shape === 0;

  return (
    <div className="flex flex-col gap-4">
      <LeaveGuard dirty={dirty} />
      <PageHeader
        title={
          <>
            Map settings <Badge tone={now.enabled ? "ok" : "muted"}>{now.enabled ? "The map is on" : "The map is off"}</Badge>
          </>
        }
        description={admin ? "What readers see on the public map. Nothing changes until you review and confirm." : "What readers see on the public map. Only an admin can change it."}
      >
        <Button asChild variant="outline">
          <Link href={consoleRoutes.mapShapes}>Map shapes</Link>
        </Button>
      </PageHeader>
      {stale && (
        <p role="alert" className="notice-warn p-3 text-note">
          Someone else changed the map settings, so nothing of yours was saved. The page now shows the newest settings with your changes on top. Check them and review again.
        </p>
      )}

      {box(
        "enabled",
        "Public map",
        undefined,
        <>
          {tick("enabled", "Show the map to readers", noShapes)}
          <p className="text-muted-foreground">
            {noShapes ? "It can be turned on once shapes are published on the Map shapes page." : `${num(answer.places_with_a_shape)} places have a published shape.`}
            {answer.places_with_hidden_shapes > 0 && ` ${num(answer.places_with_hidden_shapes)} more have only shapes that are withdrawn or cite a link-only source.`}
          </p>
        </>,
      )}
      {box(
        "pin_search",
        "PIN code search",
        "Has its own switch: it works while the map is off.",
        <>
          {tick("pin_search", "Let readers find their ward by PIN code", pins.pin_codes === 0)}
          <p className="text-muted-foreground">
            {num(pins.pin_codes)} PIN codes loaded; {num(pins.wards_with_a_pin)} of {num(pins.wards)} wards have one.
          </p>
        </>,
      )}
      {box(
        "notice",
        "Notice on provisional boundaries",
        "Shown beside the map while a shape is provisional.",
        <div className="grid gap-3 md:grid-cols-2">
          {(["en", "ml"] as const).map((tag) => (
            <Labelled key={tag} id={`notice-${tag}`} label={tag === "en" ? "English" : "Malayalam"}>
              <textarea id={`notice-${tag}`} lang={tag} maxLength={NOTICE_MAX} className={cn(inputClass, "h-20 py-2")} value={value.notice[tag]} onChange={(e) => set({ notice: { ...value.notice, [tag]: e.target.value } })} />
            </Labelled>
          ))}
        </div>,
      )}
      {box(
        "levels",
        "Levels shown",
        LEVELS_FIXED,
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {answer.choices.levels.map((level) => (
            <label key={level} className="flex items-center gap-2">
              <input
                type="checkbox"
                className="size-4 shrink-0 accent-foreground"
                checked={value.levels.includes(level)}
                onChange={(e) => set({ levels: e.target.checked ? [...value.levels, level] : value.levels.filter((l) => l !== level) })}
              />
              {levelLabel(level)}
            </label>
          ))}
        </div>,
      )}
      {box(
        "background",
        "Street background",
        NOT_USED,
        <div className="grid gap-2 sm:grid-cols-3">
          {answer.choices.backgrounds.map((b) => (
            <label key={b.code} className={cn(choiceClass(value.background === b.code), !b.set_up && "cursor-not-allowed opacity-60")}>
              <input type="radio" name="map-background" className="mt-0.5 size-4 shrink-0 accent-foreground" checked={value.background === b.code} disabled={!b.set_up} onChange={() => set({ background: b.code })} />
              <span>
                {b.label}
                {!b.set_up && <span className="block text-row-meta text-muted-foreground">Not set up on this server</span>}
              </span>
            </label>
          ))}
        </div>,
      )}
      {box("use_location", "Use my location", "The pin in the home page search box. It also needs the map to be on.", tick("use_location", "Offer readers a button that finds their ward from their position"))}
      {box(
        "start_place",
        "Starting place",
        NOT_USED,
        admin ? (
          <Labelled id="map-start" label="Open the map on" hint="A seat or a district with a published shape. Empty: the whole mapped area.">
            <SearchSelect
              id="map-start"
              value={value.start_place ?? ""}
              selectedLabel={value.start_place ? startName(value.start_place) : undefined}
              searchKey={START_KINDS}
              search={(text) => searchRecords(START_KINDS, text, (c) => kindLabel(kinds.data, c))}
              placeholder="The whole mapped area"
              onChange={(id, option) => (setStartLabel(option?.label), set({ start_place: id || null }))}
            />
          </Labelled>
        ) : (
          <p>{startName(value.start_place)}</p>
        ),
      )}

      {problem && (
        <p role="alert" className="text-note text-destructive">
          {problem}
        </p>
      )}
      {admin && (
        <div className="flex flex-wrap gap-2">
          <Button type="button" disabled={!dirty} onClick={review}>
            Review changes
          </Button>
          <Button type="button" variant="outline" disabled={!dirty} onClick={() => (setDraft({}), setProblem(null))}>
            Undo my changes
          </Button>
        </div>
      )}
      {asking && (
        <Confirm
          version={answer.version}
          changes={changes}
          lines={(Object.keys(changes) as (keyof MapValues)[]).map((code) => ({
            label: answer.settings.find((s) => s.code === code)?.label ?? code,
            from: say(code, now[code] as never),
            to: say(code, value[code] as never),
          }))}
          onClose={() => setAsking(false)}
          onSaved={() => {
            setDraft({});
            setAsking(false);
            void queryClient.invalidateQueries({ queryKey: ["staff"] });
          }}
          onStale={() => {
            setAsking(false);
            setStale(true);
            void q.refetch();
          }}
        />
      )}
    </div>
  );
}

const isStale = (e: unknown) => e instanceof StaffError && e.code === "changed_meanwhile";

/** The changes, before and after, with a reason; PATCH sends the `version` read, so nobody's change is undone unseen. */
function Confirm({
  version,
  changes,
  lines,
  onClose,
  onSaved,
  onStale,
}: {
  version: string;
  changes: Partial<MapValues>;
  lines: { label: string; from: string; to: string }[];
  onClose: () => void;
  onSaved: () => void;
  onStale: () => void;
}) {
  const body = (reason: string) => ({ version, reason, settings: changes });
  const save = useMutation({
    mutationFn: (reason: string) => staff(PATH, { method: "PATCH", body: body(reason) }),
    onSuccess: () => {
      toast.success("Map settings saved.");
      onSaved();
    },
    onError: (e) => isStale(e) && onStale(),
  });
  return (
    <Popup title="Change the map settings?" description="Readers see the change within a few minutes." busy={save.isPending} onClose={onClose}>
      <ReasonAction
        label="Save the settings"
        busyLabel="Saving…"
        danger
        busy={save.isPending}
        error={save.error}
        onCancel={onClose}
        effect={
          <ul className="flex flex-col gap-1">
            {lines.map((l) => (
              <li key={l.label}>
                <strong>{l.label}</strong>: {l.from} → {l.to}
              </li>
            ))}
          </ul>
        }
        onPreview={async (reason) => {
          save.reset();
          try {
            return await staff(PATH, { method: "PATCH", body: body(reason), check: true });
          } catch (e) {
            if (isStale(e)) onStale();
            throw e;
          }
        }}
        onSubmit={(reason) => save.mutate(reason)}
      />
    </Popup>
  );
}
