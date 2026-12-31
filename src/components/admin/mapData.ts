import type { SaveWarning } from "./parts";

/** The map pages' shapes of data (API reference §39) and the plain functions behind them. */

/** The levels a file of shapes can hold, in words. `dated`: its places belong to a delimitation year. */
export const LEVELS: { value: string; label: string; dated: boolean }[] = [
  { value: "ac", label: "Assembly seats", dated: true },
  { value: "local_body", label: "Local bodies", dated: false },
  { value: "ward", label: "Wards", dated: true },
  { value: "pc", label: "Lok Sabha seats", dated: true },
  { value: "district", label: "Districts", dated: false },
];
export const levelLabel = (code: string) => LEVELS.find((l) => l.value === code)?.label ?? code;

/** A reason or notice as the API keeps it, by language. */
type Words = { en?: string; ml?: string } | null;

export type MapProblem = { row: number | null; label: string; place: string | null; code: string; message: string; refused: boolean };

export type MapCounts = { read: number; ready: number; same: number; refused: number };

export type MapUploadRow = {
  id: string;
  level: string;
  version_key: string;
  version_on: string | null;
  is_provisional: boolean;
  source: { id: string | null; title: Words; publishable: boolean };
  file_name: string;
  reason: Words;
  uploaded_at: string;
  uploaded_by: string;
  status: "waiting" | "published" | "taken_back" | (string & {});
  decided_at: string | null;
  decided_by: string | null;
  decision_reason: Words;
  counts: MapCounts;
};

export type MapUpload = MapUploadRow & { problems: MapProblem[]; warnings: SaveWarning[] };

/** POST /map-uploads: a report, or `unchanged` when every shape in the file is already shown. */
export type UploadAnswer = (MapUpload & { created: true }) | { created: false; status: "unchanged"; counts: MapCounts; problems: MapProblem[] };

export type MapValues = {
  enabled: boolean;
  levels: string[];
  background: string;
  use_location: boolean;
  pin_search: boolean;
  start_place: string | null;
  notice: { en: string; ml: string };
};

type Setting = { [K in keyof MapValues]: { code: K; label: string; value: MapValues[K]; changed_at: string | null; changed_by: string | null; reason: Words } }[keyof MapValues];

export type MapSettingsAnswer = {
  version: string;
  settings: Setting[];
  choices: { levels: string[]; backgrounds: { code: string; label: string; set_up: boolean }[] };
  places_with_a_shape: number;
  places_with_hidden_shapes: number;
  pin_coverage: { pin_codes: number; wards_with_a_pin: number; wards: number };
};

export const settingValues = (answer: MapSettingsAnswer) => Object.fromEntries(answer.settings.map((s) => [s.code, s.value])) as MapValues;

/** The settings a draft really changes; the order in which levels were ticked is no change. */
export function changedSettings(now: MapValues, draft: Partial<MapValues>): Partial<MapValues> {
  const plain = (v: unknown) => (Array.isArray(v) ? [...v].sort().join() : v && typeof v === "object" ? JSON.stringify(Object.entries(v).sort()) : v);
  return Object.fromEntries(Object.entries(draft).filter(([code, value]) => plain(value) !== plain(now[code as keyof MapValues])));
}

type Point = [number, number];
/** The outlines of a GeoJSON Polygon or MultiPolygon; none for anything else or for a broken ring. */
function ringsOf(geometry: unknown): Point[][] {
  const g = geometry as { type?: string; coordinates?: unknown } | null;
  const polygons = g?.type === "Polygon" ? [g.coordinates] : g?.type === "MultiPolygon" && Array.isArray(g.coordinates) ? (g.coordinates as unknown[]) : [];
  return polygons
    .flatMap((p) => (Array.isArray(p) ? (p as unknown[]) : []))
    .filter((r): r is Point[] => Array.isArray(r) && r.length >= 3 && r.every((pt) => Array.isArray(pt) && pt.length >= 2 && pt.every(Number.isFinite)));
}

/**
 * Shapes as SVG paths on one shared `size` square, north up: one path per shape, "" for one that cannot be drawn.
 * Longitude is narrowed by the cosine of the latitude, so the shapes keep their proportions.
 */
export function fitPaths(geometries: unknown[], size: number): string[] {
  const shapes = geometries.map(ringsOf);
  let [west, south, east, north] = [Infinity, Infinity, -Infinity, -Infinity];
  // Loops, not Math.min(...points): a ward file has more points than a call takes arguments.
  for (const rings of shapes)
    for (const ring of rings)
      for (const [x, y] of ring) {
        west = Math.min(west, x);
        east = Math.max(east, x);
        south = Math.min(south, y);
        north = Math.max(north, y);
      }
  const k = Math.cos(((south + north) / 2) * (Math.PI / 180));
  const scale = (size - 10) / Math.max((east - west) * k, north - south, 1e-9);
  const at = ([x, y]: Point) => `${(5 + (x - west) * k * scale).toFixed(1)} ${(5 + (north - y) * scale).toFixed(1)}`;
  return shapes.map((rings) => rings.map((ring) => `M${ring.map(at).join("L")}Z`).join(""));
}
