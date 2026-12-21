import type { FeatureCollection } from "geojson";
import GeoJSONVT, { type LegacyFeature } from "geojson-vt";
import boundaries from "#server/data/countries.json";
import { groupCountryCounts } from "#shared/utils/countryCounts";
import { buildCountryQuery, searchBuckets } from "#server/utils/mapSearch";
import { readTileRequest, sendMapTile, TILE_EXTENT } from "#server/utils/mapTiles";

// Reuse the same boundaries across requests. MapLibre scales the last zoom level.
const maxZoom = 6;
const index = new GeoJSONVT(boundaries as FeatureCollection, { maxZoom, extent: TILE_EXTENT });

// Nitro hashes the arguments. Scope totals to the upstream as well as the
// filters because Playwright and local development share the same disk cache.
const countryCounts = defineCachedFunction(
  async ({ query }: { apiBase: string; query: ReturnType<typeof buildCountryQuery> }) => {
    const { buckets } = await searchBuckets(query, {
      terms: { field: "country.keyword", size: 1000 },
    });

    return groupCountryCounts(buckets);
  },
  { name: "country-map-name-counts", maxAge: 300, swr: false },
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
    const counts = await countryCounts({
      apiBase: useRuntimeConfig(event).apiBase,
      query: buildCountryQuery(filters),
    });
    for (const feature of tile.features) {
      const tags = feature.tags;
      if (!tags) continue;
      const count = counts[String(tags.name)];
      if (count) features.push({ ...feature, tags: { name: tags.name, count } });
    }
  }

  return sendMapTile(event, { countries: { features } });
});
