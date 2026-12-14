import type { Feature, Point } from "geojson";
import { buildMapQuery, searchBuckets, type CountBucket } from "#server/utils/mapSearch";

type Coordinate = { lat: number; lon: number };
type PointBucket = { key: Coordinate; doc_count: number };
type HexBucket = CountBucket & { center: { location: Coordinate } };
type MapQuery = ReturnType<typeof buildMapQuery>;
type Viewport = { north: number; south: number; east: number; west: number; precision: number };

const pointPrecision = 13;
const pageSize = 1000;

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const { bounds, filters }: { bounds: Viewport; filters?: Record<string, unknown> } =
    typeof body === "string" ? JSON.parse(body) : body;

  const viewport = {
    geo_bounding_box: {
      coordinates: {
        top_left: { lat: bounds.north, lon: bounds.west },
        bottom_right: { lat: bounds.south, lon: bounds.east },
      },
    },
  };
  const query = buildMapQuery(filters ?? {}, [viewport]);
  const features =
    bounds.precision >= pointPrecision
      ? await exactPoints(query)
      : await hexCenters(query, bounds.precision);

  return { type: "FeatureCollection", features };
});

function point({ lon, lat }: Coordinate, count: number, hex?: string): Feature<Point> {
  return {
    type: "Feature",
    geometry: { type: "Point", coordinates: [lon, lat] },
    properties: hex ? { count, hex } : { count },
  };
}

async function exactPoints(query: MapQuery) {
  // Composite aggregation pages through distinct locations, even in dense viewports.
  const features: Feature<Point>[] = [];
  let after: Coordinate | undefined;
  do {
    const page = await searchBuckets<PointBucket>(query, {
      composite: {
        size: pageSize,
        after,
        sources: [
          { lat: { terms: { field: "latitude" } } },
          { lon: { terms: { field: "longitude" } } },
        ],
      },
    });
    for (const { key, doc_count } of page.buckets) {
      features.push(point(key, doc_count));
    }
    after = page.buckets.length === pageSize ? page.after_key : undefined;
  } while (after);
  return features;
}

async function hexCenters(query: MapQuery, precision: number) {
  const { buckets } = await searchBuckets<HexBucket>(query, {
    geohex_grid: { field: "coordinates", precision: Math.max(0, precision - 2) },
    aggs: { center: { geo_centroid: { field: "coordinates" } } },
  });
  return buckets.map(({ key, doc_count, center }) => point(center.location, doc_count, key));
}
