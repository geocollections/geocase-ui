import type { FeatureCollection } from "geojson";
import GeoJSONVT, { type LegacyFeature } from "geojson-vt";
import boundaries from "#server/data/countries.json";
import { buildCountryQuery, searchBuckets } from "#server/utils/mapSearch";
import { readTileRequest, sendMapTile, TILE_EXTENT } from "#server/utils/mapTiles";

// Reuse the same boundaries across requests. MapLibre scales the last zoom level.
const maxZoom = 6;
const index = new GeoJSONVT(boundaries as FeatureCollection, { maxZoom, extent: TILE_EXTENT });

// Providers use localized country names and ISO codes for the same boundary.
const regionNames = ["en", "de", "et"].map(locale => new Intl.DisplayNames(locale, { type: "region" }));
const boundaryNames = new Map<string, string>([
  ["czech republic", "Czechia"],
  ["tschechische republik", "Czechia"],
  ["great britain", "United Kingdom"],
  ["großbritannien", "United Kingdom"],
  ["slowakische republik", "Slovakia"],
]);
for (const { properties } of boundaries.features) {
  const { name, "ISO3166-1-Alpha-2": code, "ISO3166-1-Alpha-3": alpha3 } = properties;
  boundaryNames.set(name.toLowerCase(), name);
  if (/^[A-Z]{3}$/.test(alpha3)) boundaryNames.set(alpha3.toLowerCase(), name);
  if (!/^[A-Z]{2}$/.test(code)) continue;
  boundaryNames.set(code.toLowerCase(), name);
  for (const names of regionNames) {
    const localized = names.of(code);
    if (localized) boundaryNames.set(localized.toLowerCase(), name);
  }
}

// Nitro hashes the arguments. Scope totals to the upstream as well as the
// filters because Playwright and local development share the same disk cache.
const countryCounts = defineCachedFunction(
  async ({ query }: { apiBase: string; query: ReturnType<typeof buildCountryQuery> }) => {
    const { buckets } = await searchBuckets(query, {
      terms: { field: "country.keyword", size: 1000 },
    });

    const counts: Record<string, number> = {};
    for (const { key, doc_count } of buckets) {
      const name = boundaryNames.get(key.trim().toLowerCase());
      if (name) counts[name] = (counts[name] ?? 0) + doc_count;
    }
    return counts;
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
