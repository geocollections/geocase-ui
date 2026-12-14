import type { FeatureCollection } from "geojson";
import GeoJSONVT, { type LegacyFeature } from "geojson-vt";
import boundaries from "#server/data/countries.json";
import { buildCountryQuery, searchBuckets } from "#server/utils/mapSearch";
import { readTileRequest, sendMapTile, TILE_EXTENT } from "#server/utils/mapTiles";

// Reuse the same boundaries across requests. MapLibre scales the last zoom level.
const maxZoom = 6;
const index = new GeoJSONVT(boundaries as FeatureCollection, { maxZoom, extent: TILE_EXTENT });

// All tiles for a search share the same country totals.
const countryCounts = defineCachedFunction(
  async (query: ReturnType<typeof buildCountryQuery>) => {
    const { buckets } = await searchBuckets(query, {
      terms: { field: "country_code", size: 1000 },
    });

    const counts: Record<string, number> = {};
    for (const { key, doc_count } of buckets) {
      const code = key.trim().toUpperCase();
      if (/^[A-Z]{2}$/.test(code)) counts[code] = (counts[code] ?? 0) + doc_count;
    }
    return counts;
  },
  { name: "country-map-counts", maxAge: 300, swr: false },
);

export default defineEventHandler(async (event) => {
  const {
    tile: { z, x, y },
    filters,
  } = await readTileRequest(event, maxZoom);
  const tile = index.getTile(z, x, y);
  const features: LegacyFeature[] = [];

  // Skip the search entirely for tiles without country boundaries.
  if (tile?.features.length) {
    const counts = await countryCounts(buildCountryQuery(filters));
    for (const feature of tile.features) {
      const tags = feature.tags;
      if (!tags) continue;
      const count = counts[String(tags["ISO3166-1-Alpha-2"])];
      if (count) features.push({ ...feature, tags: { name: tags.name, count } });
    }
  }

  return sendMapTile(event, { countries: { features } });
});
