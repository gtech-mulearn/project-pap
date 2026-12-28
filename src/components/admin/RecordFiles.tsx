"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";
import { formText, parseValue, recordPath, staff, type KindSpec } from "@/lib/staff/client";
import { codeLabel } from "./catalogue";
import { optionLabel } from "./FieldInput";
import { Badge, ErrorNote, Labelled, Loading, REASON_MAX, inputClass, useKinds } from "./parts";
import { Box, RowEdit, RowReason, readable } from "./RecordSections";
import { SourceBox, emptySource, readSource } from "./SourceBox";

/**
 * Files that hang on a record (admin notes N31, N36, N39, N47; API §33): its photos, a place's boundary versions and a
 * field observation's documents. Each is uploaded with a reason, checked first (?check=1, nothing stored) and then saved.
 */

type Counts = { verified: number; not_verified: number };
/** One image of GET /records/{id}/sections `images`: role, file, source, description, credit, licence, withdrawn, counts. */
export type ImageRow = {
  id?: string;
  label?: string | null;
  role?: unknown;
  role_label?: string;
  file?: string | null;
  url?: string | null;
  description?: unknown;
  credit?: unknown;
  licence?: unknown;
  licence_code?: unknown;
  withdrawn?: boolean;
  verification?: Counts;
} & Record<string, unknown>;

/** The kinds that take photos, and the image role each may use first (`card` and `hero` fit any). */
export const PHOTO_ROLES: Record<string, string> = {
  person: "portrait",
  party: "party_symbol",
  front: "party_symbol",
  work: "work_photo",
  field_observation: "work_photo",
  constituency: "card",
  district: "card",
  local_body: "card",
  ward: "card",
};
/** The places that have boundary versions (POST /records/{id}/boundaries). */
export const BOUNDARY_KINDS = new Set(["constituency", "district", "local_body", "ward"]);

const IMAGE_MAX = 5 * 1024 * 1024;
const BOUNDARY_MAX = 20 * 1024 * 1024;
const ML: Parameters<typeof parseValue>[0] = { key: "alt.ml", type: "text", language: "ml", label: "", required: false };
const DATE: Parameters<typeof parseValue>[0] = { key: "version_on", type: "date", label: "", required: false };

/** A code from a value that is either the code or `{code, label}`. */
const codeOf = (v: unknown): string => (v && typeof v === "object" && "code" in v ? String((v as { code: unknown }).code) : formText(v));
/** A list from an answer that is the list itself or holds it under one of `keys`. */
const listOf = <T,>(d: unknown, keys: string[]): T[] => {
  if (Array.isArray(d)) return d as T[];
  const o = d as Record<string, unknown> | null;
  return (keys.map((k) => o?.[k]).find(Array.isArray) as T[] | undefined) ?? [];
};
const recordHref = (id: string) => `/admin/record?id=${encodeURIComponent(id)}`;

/** The licence in words; an unknown licence is never shown publicly (§33). */
export function licenceWords(code: string): string {
  if (!code || code === "unknown" || code === "not_recorded") return "Unknown: not shown publicly";
  return codeLabel(code);
}

/** Checked first, then saved: the shared buttons and messages of an upload form. */
function useUpload(onSaved: () => Promise<void>) {
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const run = async (send: (check: boolean) => Promise<unknown>, check: boolean) => {
    setBusy(true);
    setError(null);
    try {
      await send(check);
      if (check) setChecked(true);
      else {
        setChecked(false);
        await onSaved();
      }
    } catch (e) {
      setChecked(false);
      setError(e);
    } finally {
      setBusy(false);
    }
  };
  return { checked, setChecked, busy, error, run };
}

function UploadButtons({ busy, checked, problem, error, onCheck, onSave, saveLabel }: { busy: boolean; checked: boolean; problem: string | null; error: unknown; onCheck: () => void; onSave: () => void; saveLabel: string }) {
  return (
    <div className="flex flex-col gap-2 md:col-span-2">
      {problem && (
        <p role="alert" className="text-row-meta text-destructive">
          {problem}
        </p>
      )}
      <ErrorNote error={error} />
      {checked && <p className="text-note">Checked: the server accepts it. Nothing is stored until you save.</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant={checked ? "outline" : "default"} disabled={busy} onClick={onCheck}>
          {busy && !checked ? "Checking…" : checked ? "Check again" : "Check"}
        </Button>
        <Button type="button" disabled={busy || !checked} onClick={onSave}>
          {busy && checked ? "Saving…" : saveLabel}
        </Button>
      </div>
    </div>
  );
}

function ReasonBox({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
  return (
    <Labelled id={id} label="Reason (required)" hint="Stored with the upload and shown in the record's history.">
      <textarea id={id} className={cn(inputClass, "h-20 py-2")} maxLength={REASON_MAX} value={value} onChange={(e) => onChange(e.target.value)} />
    </Labelled>
  );
}

/** "Faces are blurred": required wherever a photo may show private people (N47). */
function FacesTick({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-start gap-2 text-note md:col-span-2">
      <input type="checkbox" className="mt-1" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        The faces of private people in it are blurred, and it shows no phone number, address or vehicle number. <span className="text-destructive">Required</span>
      </span>
    </label>
  );
}

/** A thumbnail when the image comes with a web link; else the stored file's name. */
function Thumb({ img, alt }: { img: ImageRow; alt: string }) {
  const src = [img.url, img.file].find((v): v is string => typeof v === "string" && v.startsWith("https://"));
  if (!src) return <span className="flex size-20 items-center justify-center rounded-md border-2 border-border text-row-meta text-muted-foreground">No preview</span>;
  // A staff-only page showing the media server's own files; Next's image optimiser is not set up for that host.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className="size-20 rounded-md border-2 border-border object-cover" />;
}

/** The Photos tab (N31): every image of the record with its licence and status, and, in edit mode, upload, correct and withdraw. */
export function PhotosPanel({ parent, parentKind, images, editing }: { parent: string; parentKind: string; images: ImageRow[]; editing: boolean }) {
  const kinds = useKinds();
  const queryClient = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<{ img: ImageRow & { id: string }; what: "edit" | "withdraw" | "restore" } | null>(null);
  const spec = kinds.data?.find((k) => k.kind === "entity_image");
  const reload = () => queryClient.invalidateQueries({ queryKey: ["staff"] });
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-note text-muted-foreground">
          {images.length} {images.length === 1 ? "image" : "images"}. A photo with an unknown licence is kept but not shown publicly.
        </p>
        {editing && !adding && (
          <Button type="button" onClick={() => (setAdding(true), setOpen(null))}>
            + Upload a photo
          </Button>
        )}
      </div>
      {adding && (
        <Box title="Upload a photo" onClose={() => setAdding(false)}>
          <ImageUpload parent={parent} parentKind={parentKind} spec={spec} onSaved={async () => (toast.success("Photo added. It shows a ? until a checker verifies it."), setAdding(false), await reload())} />
        </Box>
      )}
      {open?.what === "edit" && spec && (
        <Box title="Correct the photo's details" onClose={() => setOpen(null)}>
          <RowEdit id={open.img.id} spec={spec} onSaved={async () => (toast.success("Saved."), setOpen(null), await reload())} />
        </Box>
      )}
      {open && open.what !== "edit" && (
        <RowReason row={{ id: open.img.id, label: open.img.label ?? "this photo" }} what={open.what} onCancel={() => setOpen(null)} onDone={async () => (toast.success("Saved."), setOpen(null), await reload())} />
      )}
      {images.length === 0 ? (
        <p className="text-note text-muted-foreground">No photos yet.</p>
      ) : (
        <ul className="flex flex-col divide-y-2 divide-border rounded-md border-2 border-border bg-card">
          {images.map((img, i) => {
            const description = readable(img.description) || img.label || "Image";
            const role = img.role_label ?? (codeOf(img.role) ? codeLabel(codeOf(img.role)) : "");
            const licence = codeOf(img.licence_code ?? img.licence);
            return (
              <li key={img.id ?? i} className="flex flex-wrap items-start gap-3 p-3 text-note">
                <Thumb img={img} alt={description} />
                <div className="flex flex-1 flex-col gap-1">
                  <span className="font-bold">{img.id ? <Link className="underline" href={recordHref(img.id)}>{description}</Link> : description}</span>
                  <span className="text-row-meta text-muted-foreground">
                    {[role, readable(img.credit) && `Credit: ${readable(img.credit)}`, `Licence: ${licenceWords(licence)}`].filter(Boolean).join(" · ")}
                  </span>
                  <span className="flex flex-wrap gap-1">
                    {img.withdrawn && <Badge tone="bad">Withdrawn</Badge>}
                    {img.verification?.not_verified ? <Badge tone="warn">? {img.verification.not_verified} not verified yet</Badge> : img.verification?.verified ? <Badge tone="ok">✓ Verified</Badge> : null}
                  </span>
                </div>
                {editing && img.id && (
                  <div className="flex gap-1">
                    {img.withdrawn ? (
                      <Button variant="ghost" size="back" onClick={() => setOpen({ img: { ...img, id: img.id! }, what: "restore" })}>
                        Restore
                      </Button>
                    ) : (
                      <>
                        {spec && (
                          <Button variant="ghost" size="back" onClick={() => setOpen({ img: { ...img, id: img.id! }, what: "edit" })}>
                            Edit
                          </Button>
                        )}
                        <Button variant="ghost" size="back" onClick={() => setOpen({ img: { ...img, id: img.id! }, what: "withdraw" })}>
                          Withdraw
                        </Button>
                      </>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** POST /records/{id}/images (§33): a jpg, png or webp up to 5 MB with its role, description, credit, licence and source. */
function ImageUpload({ parent, parentKind, spec, onSaved }: { parent: string; parentKind: string; spec?: KindSpec; onSaved: () => Promise<void> }) {
  const first = PHOTO_ROLES[parentKind] ?? "card";
  const roles = [...new Set([first, "card", "hero"])];
  const licenceField = spec?.fields.find((f) => f.key === "licence_code");
  const [file, setFile] = useState<File | null>(null);
  const [role, setRole] = useState(first);
  const [alt, setAlt] = useState("");
  const [altMl, setAltMl] = useState("");
  const [credit, setCredit] = useState("");
  const [licence, setLicence] = useState("unknown");
  const [faces, setFaces] = useState(false);
  const [withSource, setWithSource] = useState(false);
  const [source, setSource] = useState(() => emptySource("link"));
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const up = useUpload(onSaved);
  // A portrait or a party symbol shows no private people; any other photo may.
  const needsFaces = role !== "portrait" && role !== "party_symbol";
  const change = (f: () => void) => (f(), up.setChecked(false));

  const send = async (check: boolean) => {
    if (!file) return setProblem("Choose the photo.");
    if (file.size > IMAGE_MAX) return setProblem("The photo is larger than 5 MB. Upload a smaller copy.");
    if (!alt.trim()) return setProblem("Describe the photo in English, for people who cannot see it.");
    const ml = parseValue(ML, altMl);
    if (ml.error) return setProblem(`Description in Malayalam: ${ml.error}`);
    if (needsFaces && !faces) return setProblem("Blur the faces of private people first, then tick the box.");
    const src = withSource ? readSource(source) : {};
    if (src.error) return setProblem(src.error);
    if (!reason.trim()) return setProblem("Give a reason: it is stored with the photo.");
    setProblem(null);
    const form = new FormData();
    form.append("file", file);
    form.append("reason", reason.trim());
    form.append("image_role", role);
    form.append("alt.en", alt.trim());
    if (ml.value) form.append("alt.ml", String(ml.value));
    if (credit.trim()) form.append("credit", credit.trim());
    form.append("licence_code", licence);
    if (src.source) form.append("source", JSON.stringify(src.source));
    await up.run(() => staff(recordPath(parent, "/images"), { method: "POST", body: form, check }), check);
  };

  return (
    <div className="grid gap-3 md:grid-cols-2">
      <Labelled id="image-file" label="Photo (required)" hint="jpg, png or webp, up to 5 MB.">
        <input id="image-file" type="file" accept=".jpg,.jpeg,.png,.webp" className="text-note" onChange={(e) => change(() => setFile(e.target.files?.[0] ?? null))} />
      </Labelled>
      <Labelled id="image-role" label="What it is (required)">
        <select id="image-role" className={inputClass} value={role} onChange={(e) => change(() => setRole(e.target.value))}>
          {roles.map((r) => (
            <option key={r} value={r}>
              {codeLabel(r)}
            </option>
          ))}
        </select>
      </Labelled>
      <Labelled id="image-alt" label="Description in English (required)" hint="What the photo shows, for people who cannot see it.">
        <input id="image-alt" className={inputClass} placeholder="Hibi Eden, portrait" value={alt} onChange={(e) => change(() => setAlt(e.target.value))} />
      </Labelled>
      <Labelled id="image-alt-ml" label="Description in Malayalam" hint="Optional. In Malayalam script.">
        <input id="image-alt-ml" lang="ml" className={inputClass} value={altMl} onChange={(e) => change(() => setAltMl(e.target.value))} />
      </Labelled>
      <Labelled id="image-credit" label="Credit" hint="Optional. Who took or made it.">
        <input id="image-credit" className={inputClass} placeholder="Kerala Legislative Assembly" value={credit} onChange={(e) => change(() => setCredit(e.target.value))} />
      </Labelled>
      <Labelled id="image-licence" label="Licence" hint="Unknown: the photo is kept but not shown publicly.">
        <select id="image-licence" className={inputClass} value={licence} onChange={(e) => change(() => setLicence(e.target.value))}>
          {(licenceField?.codes ?? ["unknown"]).map((c) => (
            <option key={c} value={c}>
              {c === "unknown" ? "Unknown (not shown publicly)" : optionLabel(licenceField, c)}
            </option>
          ))}
        </select>
      </Labelled>
      {needsFaces && <FacesTick checked={faces} onChange={(v) => change(() => setFaces(v))} />}
      <label className="flex items-center gap-2 text-note md:col-span-2">
        <input type="checkbox" checked={withSource} onChange={(e) => change(() => setWithSource(e.target.checked))} />
        Say where the photo comes from (optional)
      </label>
      {withSource && (
        <div className="md:col-span-2">
          <SourceBox value={source} editing={false} reason={reason} onChange={(s) => change(() => setSource(s))} />
        </div>
      )}
      <div className="md:col-span-2">
        <ReasonBox id="image-reason" value={reason} onChange={(v) => change(() => setReason(v))} />
      </div>
      <UploadButtons busy={up.busy} checked={up.checked} problem={problem} error={up.error} onCheck={() => void send(true)} onSave={() => void send(false)} saveLabel="Save the photo" />
    </div>
  );
}

type BoundaryRow = { id: string; label?: string | null; version_key?: string; version_on?: string | null; is_provisional?: boolean; area_km2?: number; area?: number; shown?: boolean; withdrawn?: boolean } & Record<string, unknown>;

/**
 * A GeoJSON shape (one Polygon or MultiPolygon, bare, as a Feature or a FeatureCollection with one feature) as an SVG
 * path fitted to a `size` square, for a preview before upload. Longitude is narrowed by the cosine of the latitude, so
 * the shape keeps its proportions. Null when the file is not such a shape.
 */
export function shapePath(geo: unknown, size = 200): string | null {
  let g = geo as { type?: string; geometry?: unknown; features?: unknown[]; coordinates?: unknown } | null;
  if (g?.type === "FeatureCollection") g = g.features?.length === 1 ? (g.features[0] as typeof g) : null;
  if (g?.type === "Feature") g = g.geometry as typeof g;
  const polygons = g?.type === "Polygon" ? [g.coordinates] : g?.type === "MultiPolygon" ? (g.coordinates as unknown[]) : null;
  const rings = (polygons ?? []).flatMap((p) => (Array.isArray(p) ? p : [])).filter((r): r is number[][] => Array.isArray(r) && r.length >= 3 && r.every((pt) => Array.isArray(pt) && pt.length >= 2 && pt.every(Number.isFinite)));
  if (!rings.length) return null;
  const points = rings.flat();
  const lats = points.map((p) => p[1]);
  const k = Math.cos(((Math.min(...lats) + Math.max(...lats)) / 2) * (Math.PI / 180));
  const xs = points.map((p) => p[0] * k);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...lats), Math.max(...lats)];
  const scale = (size - 10) / Math.max(maxX - minX, maxY - minY, 1e-9);
  const at = (p: number[]) => `${(5 + (p[0] * k - minX) * scale).toFixed(1)} ${(5 + (maxY - p[1]) * scale).toFixed(1)}`;
  return rings.map((r) => `M${r.map(at).join("L")}Z`).join("");
}

/** The Boundaries tab of a place (N36): its versions (GET /records/{id}/boundaries) and, in edit mode, a new version from a GeoJSON file. */
export function BoundariesPanel({ place, editing }: { place: string; editing: boolean }) {
  const queryClient = useQueryClient();
  const q = useQuery({ queryKey: ["staff", "record", place, "boundaries"], queryFn: () => staff<unknown>(recordPath(place, "/boundaries")) });
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<{ row: BoundaryRow; what: "withdraw" | "restore" } | null>(null);
  const reload = () => queryClient.invalidateQueries({ queryKey: ["staff"] });
  if (q.isPending) return <Loading />;
  if (q.error) return <ErrorNote error={q.error} />;
  const rows = listOf<BoundaryRow>(q.data, ["boundaries", "versions", "rows"]);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-note text-muted-foreground">The place shows its newest live boundary that cites a publishable source.</p>
        {editing && !adding && (
          <Button type="button" onClick={() => (setAdding(true), setOpen(null))}>
            + Upload a boundary version
          </Button>
        )}
      </div>
      {adding && (
        <Box title="Upload a boundary version" onClose={() => setAdding(false)}>
          <BoundaryUpload place={place} onSaved={async () => (toast.success("Boundary added."), setAdding(false), await reload())} />
        </Box>
      )}
      {open && <RowReason row={{ id: open.row.id, label: open.row.label ?? `Boundary ${open.row.version_key ?? ""}` }} what={open.what} onCancel={() => setOpen(null)} onDone={async () => (toast.success("Saved."), setOpen(null), await reload())} />}
      {rows.length === 0 ? (
        <p className="text-note text-muted-foreground">No boundary yet.</p>
      ) : (
        <ul className="flex flex-col divide-y-2 divide-border rounded-md border-2 border-border bg-card">
          {rows.map((b) => {
            const area = b.area_km2 ?? b.area;
            return (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-note">
                <span className="flex flex-col">
                  <Link className="font-bold underline" href={recordHref(b.id)}>
                    {b.label ?? `Version ${b.version_key ?? b.id}`}
                  </Link>
                  <span className="text-row-meta text-muted-foreground">
                    {[b.version_on && `dated ${formText(b.version_on)}`, b.is_provisional && "provisional", typeof area === "number" && `area ${area.toLocaleString("en-IN", { maximumFractionDigits: 2 })}${b.area_km2 !== undefined ? " km²" : ""}`]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                <span className="flex flex-wrap items-center gap-2">
                  {b.shown && <Badge tone="ok">Shown on the site</Badge>}
                  {b.withdrawn && <Badge tone="bad">Withdrawn</Badge>}
                  {editing && (
                    <Button variant="ghost" size="back" onClick={() => setOpen({ row: b, what: b.withdrawn ? "restore" : "withdraw" })}>
                      {b.withdrawn ? "Restore" : "Withdraw"}
                    </Button>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** POST /records/{id}/boundaries (§33): a GeoJSON file up to 20 MB, its version key and date, provisional or not, and its source. */
function BoundaryUpload({ place, onSaved }: { place: string; onSaved: () => Promise<void> }) {
  const [file, setFile] = useState<File | null>(null);
  const [shape, setShape] = useState<string | null | undefined>(undefined);
  const [versionKey, setVersionKey] = useState("");
  const [versionOn, setVersionOn] = useState("");
  const [provisional, setProvisional] = useState(false);
  const [source, setSource] = useState(() => emptySource("link"));
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const up = useUpload(onSaved);
  const change = (f: () => void) => (f(), up.setChecked(false));

  const pick = async (f: File | null) => {
    change(() => setFile(f));
    setShape(undefined);
    if (!f || f.size > BOUNDARY_MAX) return;
    try {
      setShape(shapePath(JSON.parse(await f.text())));
    } catch {
      setShape(null);
    }
  };

  const send = async (check: boolean) => {
    if (!file) return setProblem("Choose the GeoJSON file.");
    if (file.size > BOUNDARY_MAX) return setProblem("The file is larger than 20 MB.");
    if (shape === null) return setProblem("The file is not one Polygon or MultiPolygon in GeoJSON.");
    if (!versionKey.trim()) return setProblem("Give the version, such as 2025.");
    const on = parseValue(DATE, versionOn);
    if (on.error) return setProblem(`Version date: ${on.error}`);
    const src = readSource(source);
    if (src.error) return setProblem(src.error);
    if (!reason.trim()) return setProblem("Give a reason: it is stored with the boundary.");
    setProblem(null);
    const form = new FormData();
    form.append("file", file);
    form.append("reason", reason.trim());
    form.append("version_key", versionKey.trim());
    if (on.value) form.append("version_on", String(on.value));
    if (provisional) form.append("is_provisional", "true");
    form.append("source", JSON.stringify(src.source));
    await up.run(() => staff(recordPath(place, "/boundaries"), { method: "POST", body: form, check }), check);
  };

  return (
    <div className="grid gap-3 md:grid-cols-2">
      <Labelled id="boundary-file" label="GeoJSON file (required)" hint="One Polygon or MultiPolygon in longitude and latitude, up to 20 MB. Shapes are never repaired.">
        <input id="boundary-file" type="file" accept=".geojson,.json,application/geo+json,application/json" className="text-note" onChange={(e) => void pick(e.target.files?.[0] ?? null)} />
      </Labelled>
      <div className="flex items-center gap-3">
        {shape ? (
          <svg viewBox="0 0 200 200" role="img" aria-label="Preview of the boundary's shape" className="size-40 rounded-md border-2 border-border bg-card">
            <path d={shape} fillRule="evenodd" className="fill-foreground/20 stroke-foreground" strokeWidth={1.5} />
          </svg>
        ) : (
          shape === null && <p className="text-row-meta text-destructive">This file is not one Polygon or MultiPolygon in GeoJSON.</p>
        )}
      </div>
      <Labelled id="boundary-version" label="Version (required)" hint="Such as the delimitation year: 2025. Each version is used once.">
        <input id="boundary-version" className={inputClass} placeholder="2025" value={versionKey} onChange={(e) => change(() => setVersionKey(e.target.value))} />
      </Labelled>
      <Labelled id="boundary-date" label="Version date" hint="Optional: 31-03-2026.">
        <input id="boundary-date" inputMode="numeric" className={inputClass} placeholder="31-03-2026" value={versionOn} onChange={(e) => change(() => setVersionOn(e.target.value))} />
      </Labelled>
      <label className="flex items-center gap-2 text-note md:col-span-2">
        <input type="checkbox" checked={provisional} onChange={(e) => change(() => setProvisional(e.target.checked))} />
        Provisional: not yet the final, notified boundary
      </label>
      <div className="md:col-span-2">
        <SourceBox value={source} editing={false} reason={reason} onChange={(s) => change(() => setSource(s))} />
      </div>
      <div className="md:col-span-2">
        <ReasonBox id="boundary-reason" value={reason} onChange={(v) => change(() => setReason(v))} />
      </div>
      <UploadButtons busy={up.busy} checked={up.checked} problem={problem} error={up.error} onCheck={() => void send(true)} onSave={() => void send(false)} saveLabel="Save the boundary" />
    </div>
  );
}

type ObservationDoc = { id?: string; source?: unknown; label?: string | null; title?: unknown; url?: string | null } & Record<string, unknown>;

/** The Documents tab of a field observation (N47): its extra photos and notes (GET/POST /records/{id}/observation-sources). */
export function ObservationDocs({ id, editing }: { id: string; editing: boolean }) {
  const queryClient = useQueryClient();
  const q = useQuery({ queryKey: ["staff", "record", id, "observation-sources"], queryFn: () => staff<unknown>(recordPath(id, "/observation-sources")) });
  const [adding, setAdding] = useState(false);
  if (q.isPending) return <Loading />;
  if (q.error) return <ErrorNote error={q.error} />;
  const docs = listOf<ObservationDoc>(q.data, ["sources", "documents", "rows"]);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-note text-muted-foreground">Photos and notes from the visit. Photos are not shown publicly until faces are blurred.</p>
        {editing && !adding && (
          <Button type="button" onClick={() => setAdding(true)}>
            + Add a photo or note
          </Button>
        )}
      </div>
      {adding && (
        <Box title="Add a photo or note" onClose={() => setAdding(false)}>
          <ObservationUpload
            id={id}
            onSaved={async () => {
              toast.success("Document added.");
              setAdding(false);
              await queryClient.invalidateQueries({ queryKey: ["staff"] });
            }}
          />
        </Box>
      )}
      {docs.length === 0 ? (
        <p className="text-note text-muted-foreground">No documents yet.</p>
      ) : (
        <ul className="flex flex-col gap-1 text-note">
          {docs.map((d, i) => {
            const src = typeof d.source === "string" ? d.source : codeOf((d.source as { id?: unknown } | undefined)?.id);
            const text: ReactNode = d.label ?? (readable(d.title) || d.url || src || "Document");
            return (
              <li key={d.id ?? src ?? i}>
                {src ? (
                  <a className="underline" href={`/source/${encodeURIComponent(src)}`} target="_blank" rel="noreferrer">
                    {text}
                  </a>
                ) : (
                  text
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** One document for a field observation: a source (link, file or one in PAP) and a reason; the faces tick is required (N47). */
function ObservationUpload({ id, onSaved }: { id: string; onSaved: () => Promise<void> }) {
  const [source, setSource] = useState(() => emptySource("upload"));
  const [faces, setFaces] = useState(false);
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const up = useUpload(onSaved);
  const change = (f: () => void) => (f(), up.setChecked(false));
  const send = async (check: boolean) => {
    const src = readSource(source);
    if (src.error || !src.source) return setProblem(src.error ?? "Give the photo or note.");
    if (!faces) return setProblem("Blur the faces of private people first, then tick the box.");
    if (!reason.trim()) return setProblem("Give a reason: it is stored with the document.");
    setProblem(null);
    await up.run(() => staff(recordPath(id, "/observation-sources"), { method: "POST", body: { source: src.source, reason: reason.trim() }, check }), check);
  };
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <div className="md:col-span-2">
        <SourceBox value={source} editing={false} reason={reason} onChange={(s) => change(() => setSource(s))} />
      </div>
      <FacesTick checked={faces} onChange={(v) => change(() => setFaces(v))} />
      <div className="md:col-span-2">
        <ReasonBox id="observation-reason" value={reason} onChange={(v) => change(() => setReason(v))} />
      </div>
      <UploadButtons busy={up.busy} checked={up.checked} problem={problem} error={up.error} onCheck={() => void send(true)} onSave={() => void send(false)} saveLabel="Save the document" />
    </div>
  );
}
