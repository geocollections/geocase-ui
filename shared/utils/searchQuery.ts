import type { Polygon, Position } from "geojson";

// Map drawings have a single exterior ring. Only accept that form of WKT from the URL.
const singleRingPolygon = /^POLYGON\s*\(\s*\(([^()]+)\)\s*\)$/i;

function formatPoint(point: Position): string {
  // Limit URL length by dropping elevation and trimming trailing zeros after rounding.
  return point
    .slice(0, 2)
    .map((value) => Number(value.toFixed(6)))
    .join(" ");
}

export function polygonWkt(polygon: Polygon): string {
  const exteriorRing = polygon.coordinates[0]!;
  return `POLYGON((${exteriorRing.map(formatPoint).join(",")}))`;
}

function parsePoint(pair: string): Position | undefined {
  const values = pair.trim().split(/\s+/);
  if (values.length !== 2) return;

  const longitude = Number(values[0]);
  const latitude = Number(values[1]);
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) return;

  // Longitude can wrap across the antimeridian, but latitude stops at the poles.
  if (Math.abs(latitude) > 90) return;
  return [longitude, latitude];
}

export function readSearchArea(wkt: unknown): Polygon | undefined {
  if (typeof wkt !== "string") return;
  const coordinates = singleRingPolygon.exec(wkt.trim())?.[1];
  if (!coordinates) return;

  const ring: Position[] = [];
  for (const pair of coordinates.split(",")) {
    const point = parsePoint(pair);
    if (!point) return;
    ring.push(point);
  }

  // A closed ring needs at least three vertices plus a repeat of the first point.
  if (ring.length < 4) return;
  const first = ring[0]!;
  const last = ring[ring.length - 1]!;
  if (first[0] !== last[0] || first[1] !== last[1]) return;

  return { type: "Polygon", coordinates: [ring] };
}

export function searchAreaFilter(wkt: unknown) {
  const shape = readSearchArea(wkt);
  if (!shape) return;

  return { geo_shape: { coordinates: { shape, relation: "intersects" } } };
}

type Clause = Record<string, unknown>;

export const checkboxFields = ["has_image", "has_map"] as const;

export function parseAgeBound(value: unknown): number | undefined {
  if (typeof value !== "number" && (typeof value !== "string" || !value.trim())) return;
  const bound = Number(value);
  return Number.isFinite(bound) ? bound : undefined;
}

export function ageFilterClauses(params: Record<string, unknown>) {
  const min = parseAgeBound(params.age_min);
  const max = parseAgeBound(params.age_max);
  if (min === undefined && max === undefined) {
    if (params.has_age !== "true") return [];
    return [{
      bool: {
        should: [{ exists: { field: "lower_value" } }, { exists: { field: "upper_value" } }],
        minimum_should_match: 1,
      },
    }];
  }

  // Some records store the older endpoint in lower_value. For overlap, either
  // endpoint can satisfy the minimum and either can satisfy the maximum.
  const endpoint = (range: { gte: number } | { lte: number }) => ({
    bool: {
      should: [{ range: { upper_value: range } }, { range: { lower_value: range } }],
      minimum_should_match: 1,
    },
  });
  const clauses: Clause[] = [];
  if (min !== undefined) {
    clauses.push(endpoint({ gte: min }));
  }
  if (max !== undefined){
    clauses.push(endpoint({ lte: max }));
  }
  clauses.push(params.age_unit === "years"
    ? { wildcard: { "unit_of_measurement.keyword": { value: "*years*", case_insensitive: true } } }
    : { term: { "unit_of_measurement.keyword": "My" } });
  return clauses;
}

export function checkboxFilterClauses(params: Record<string, unknown>) {
  const clauses: Clause[] = [];
  for (const field of checkboxFields) {
    const value = params[field];
    if (value === "true" || value === "false") {
      clauses.push({ term: { [field]: value === "true" } });
    }
  }
  return clauses;
}

/** Search results and map layers share the same selection and area filters. */
export function selectionFilters(selected: Record<string, Iterable<string>>, wkt: unknown) {
  const filter: Clause[] = [];
  const area = searchAreaFilter(wkt);
  if (area) filter.push(area);

  // Values within a field are alternatives. Different fields must all match.
  for (const [field, selection] of Object.entries(selected)) {
    const values = Array.from(selection);
    if (values.length) {
      filter.push({ terms: { [`${field}.keyword`]: values } });
    }
  }

  return filter;
}

/** Use the same text matching for table rows and filter counts. */
export function inputFilterClauses(inputs: Record<string, string>) {
  const filter: Clause[] = [];
  for (const [field, value] of Object.entries(inputs)) {
    if (!value) continue;

    if (field === "q") {
      filter.push({
        query_string: {
          query: `*${value}*`,
          default_field: "*",
          analyze_wildcard: true,
          lenient: true,
        },
      });
    } else {
      const indexField = field === "stratigraphy" ? "stratigraphies" : field;
      // Match across word boundaries, preserving explicit patterns such as "Silur*".
      const pattern = /[*?]/.test(value) ? value : `*${value}*`;
      filter.push({ wildcard: { [`${indexField}.keyword`]: { value: pattern, case_insensitive: true } } });
    }
  }

  return filter;
}

export function buildSearchQuery(
  selected: Record<string, Iterable<string>>,
  inputs: Record<string, string>,
  wkt: unknown,
  params: Record<string, unknown> = {},
) {
  const filter = [
    ...selectionFilters(selected, wkt),
    ...inputFilterClauses(inputs),
    ...ageFilterClauses(params),
    ...checkboxFilterClauses(params),
  ];
  return filter.length ? { bool: { filter } } : undefined;
}
