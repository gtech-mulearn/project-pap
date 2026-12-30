import { ApiError, apiGet } from "@/lib/api/client";
import type { MapConfig, MapShapes } from "@/lib/api/types";

/** The levels of API reference §39 that the home page map asks for. */
const LEVELS = ["ac", "local_body", "ward"];
/** A place of Keralam by its API ID, such as ocd-division/country:in/state:kl/gp:221100. */
const PLACE = /^ocd-division\/country:in\/state:kl(\/[a-z]+:\d+)+$/;
const VERSION = /^[0-9a-f]{1,64}$/;
/** As the API: shapes asked for by their own version may be kept for an hour. */
const HOUR = 3600;

const answer = (body: unknown, status = 200, cache = "no-store") => Response.json(body, { status, headers: { "Cache-Control": cache } });

/**
 * The home page map's data (#113), read by our server because the API's address must not reach the browser:
 * - GET /api/map/config → the map's settings, or { enabled: false } while it is switched off;
 * - GET /api/map/shapes?level=&within=&v= → the shapes of one level inside a place.
 * 400 = not a request the map makes; 404 = switched off or no such place; 502 = the API failed.
 */
export async function GET(request: Request, { params }: { params: Promise<{ part: string }> }) {
  const { part } = await params;
  const query = new URL(request.url).searchParams;
  try {
    // Not kept on our server: a map that is switched off must close at the next reading.
    if (part === "config") return answer(await apiGet<MapConfig>("/map/config", undefined, { revalidate: 0 }));
    if (part !== "shapes") return answer({ error: "not_found" }, 404);

    const [level, within, v] = [query.get("level") ?? "", query.get("within") ?? "", query.get("v") ?? ""];
    if (!LEVELS.includes(level) || !PLACE.test(within) || !VERSION.test(v)) return answer({ error: "bad_request" }, 400);
    const shapes = await apiGet<MapShapes>("/map/shapes", { level, within, v });
    // Another version means the map changed since the settings were read: the browser must not keep this under the old one.
    return answer(shapes, 200, shapes.map_version === v ? `public, max-age=${HOUR}` : "no-store");
  } catch (error) {
    if (error instanceof ApiError && error.isNotFound) return answer({ error: error.code }, 404);
    return answer({ error: "map_failed" }, 502);
  }
}
