import type { TileCoord, LegacyTile } from "geojson-vt";
import type { H3Event } from "h3";
import vtpbf from "vt-pbf";

// The tiler and vector tile encoder must use the same coordinate scale.
export const TILE_EXTENT = 4096;

export async function readTileRequest(event: H3Event, maxZoom: number) {
  assertMethod(event, ["GET", "POST"]);
  const query = getQuery(event);

  function index(name: keyof TileCoord, max: number) {
    const raw = query[name];
    if (typeof raw !== "string" || !/^\d+$/.test(raw) || Number(raw) > max) {
      throw createError({ statusCode: 400, statusMessage: `Invalid tile ${name}` });
    }
    return Number(raw);
  }

  // Each zoom level doubles the number of tiles along each axis.
  const z = index("z", maxZoom);
  const maxIndex = 2 ** z - 1;
  const tile = { z, x: index("x", maxIndex), y: index("y", maxIndex) };

  // POST keeps large polygon filters out of the tile URL.
  const filters =
    event.method === "POST" ? ((await readBody<Record<string, unknown>>(event)) ?? {}) : query;
  return { tile, filters };
}

export function sendMapTile(event: H3Event, layers: Record<string, LegacyTile>) {
  setResponseHeader(event, "Content-Type", "application/vnd.mapbox-vector-tile");
  // POST requests with the same URL can have different filters.
  setResponseHeader(
    event,
    "Cache-Control",
    event.method === "POST" ? "no-store" : "private, max-age=300",
  );
  return Buffer.from(vtpbf.fromGeojsonVt(layers, { version: 2, extent: TILE_EXTENT }));
}
