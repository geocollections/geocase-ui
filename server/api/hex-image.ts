import type { Feature, Polygon } from "geojson";
import GeoJSONVT, { type TileCoord } from "geojson-vt";
import { cellToBoundary } from "h3-js";
import { buildMapQuery, searchBuckets, type CountBucket } from "#server/utils/mapSearch";
import { readTileRequest, sendMapTile, TILE_EXTENT } from "#server/utils/mapTiles";

export default defineEventHandler(async (event) => {
  const { tile, filters } = await readTileRequest(event, 22);
  const { z, x, y } = tile;
  const start = performance.now();
  const { buckets } = await searchBuckets(buildMapQuery(filters), {
    geohex_grid: {
      field: "coordinates",
      precision: hexResolution(z),
      bounds: searchBounds(tile),
    },
  });

  const searchEnd = performance.now();

  // Build just this tile on demand and preserve the original H3 vertices.
  const index = new GeoJSONVT(
    { type: "FeatureCollection", features: buckets.map(hexFeature) },
    { maxZoom: z, indexMaxZoom: 0, extent: TILE_EXTENT, buffer: 64, tolerance: 0 },
  );
  const hexes = index.getTile(z, x, y);
  const bytes = sendMapTile(event, hexes ? { hexes } : {});
  setResponseHeader(event, "Server-Timing",
    `opensearch;dur=${(searchEnd - start).toFixed(1)}, tile;dur=${(performance.now() - searchEnd).toFixed(1)}`,
  );
  return bytes;
});

function hexResolution(zoom: number) {
  // Start at resolution 3 at zoom 3, then use finer cells as the map zooms in.
  const resolution = Math.round(3 + (zoom - 3) * 0.71);
  return Math.max(0, Math.min(15, resolution)); // H3 supports resolutions 0–15.
}

function searchBounds({ x, y, z }: TileCoord) {
  // Include one neighboring tile on each side so edge cells are complete.
  const tiles = 2 ** z;
  const padding = 1;

  // At low zoom, wrapping both edges would shrink a full-world search.
  const coversWorld = tiles <= 1 + 2 * padding;

  function longitude(column: number) {
    // Wrap columns across the dateline, including negative columns west of tile 0.
    const wrapped = ((column % tiles) + tiles) % tiles;
    return (wrapped / tiles) * 360 - 180;
  }

  function latitude(row: number) {
    // Invert Web Mercator because tile rows run southward from the top of the map.
    const mercatorY = Math.PI * (1 - (2 * row) / tiles);
    return (Math.atan(Math.sinh(mercatorY)) * 180) / Math.PI;
  }

  return {
    top_left: {
      lat: latitude(Math.max(0, y - padding)),
      lon: coversWorld ? -180 : longitude(x - padding),
    },
    bottom_right: {
      lat: latitude(Math.min(tiles, y + 1 + padding)),
      lon: coversWorld ? 180 : longitude(x + 1 + padding),
    },
  };
}

function hexFeature({ key, doc_count }: CountBucket): Feature<Polygon> {
  return {
    type: "Feature",
    properties: { hex: key, count: doc_count },
    geometry: { type: "Polygon", coordinates: [hexRing(key)] },
  };
}

function hexRing(cellId: string) {
  // GeoJSON mode returns a closed ring in [longitude, latitude] order.
  const boundary = cellToBoundary(cellId, true);
  const first = boundary[0]!;
  let previousLon = first[0];

  // Unwrap 179° to −179° as a 2° step. H3 shares the first and last point,
  // so build new positions to keep the starting longitude unchanged.
  const ring = boundary.map(([lon, lat]) => {
    previousLon = lon + 360 * Math.round((previousLon - lon) / 360);
    return [previousLon, lat];
  });

  // A ring around a pole ends one world away. Close it along the map edge.
  if (Math.abs(previousLon - first[0]) > 180) {
    const pole = first[1] > 0 ? 90 : -90;
    ring.push([previousLon, pole], [first[0], pole], first);
  }
  return ring;
}
