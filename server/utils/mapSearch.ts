import { ageFilterClauses, buildSearchQuery, checkboxFields, inputFilterClauses, parseAgeBound, selectionFilters } from "../../shared/utils/searchQuery";

type Params = Record<string, unknown>;
type Clause = Record<string, unknown>;

const searchUrl = "/opensearch";

export function searchRecords<T>(body: Params) {
  return $fetch<T>(searchUrl, {
    method: "POST",
    body,
    onResponseError({ response }) {
      throw createError({
        statusCode: 502,
        statusMessage: `OpenSearch returned ${response.status}`,
      });
    },
  });
}

export type CountBucket = { key: string; doc_count: number };

/** Map layers need counts per bucket, without documents or a total hit count. */
export async function searchBuckets<T extends { key: unknown } = CountBucket>(
  query: Clause | undefined,
  aggregation: Clause,
) {
  const result = await searchRecords<{
    timed_out: boolean;
    _shards: { failed: number };
    aggregations: { grouped: { buckets: T[]; after_key?: T["key"] } };
  }>({ size: 0, track_total_hits: false, query, aggs: { grouped: aggregation } });

  // Even a successful response can contain partial counts. Don't cache those tiles.
  if (result.timed_out || result._shards.failed > 0) {
    throw createError({ statusCode: 502, statusMessage: "Incomplete map results" });
  }
  return result.aggregations.grouped;
}

const commonSelectionFields = [
  "recordbasis",
  "kindofunit",
  "highertaxon",
  "type_status",
  "country",
  "datasetowner",
];
const textFields = ["fullscientificname", "stratigraphy", "locality", "unitid"];

// Country counts follow the search table's quoted selections and query-string syntax.
export function buildCountryQuery(params: Params) {
  const selected: Record<string, string[]> = {};
  const inputs: Record<string, string> = {};
  for (const field of [...commonSelectionFields, "providercountry"]) {
    const raw = params[field];
    if (typeof raw === "string") {
      selected[field] = Array.from(raw.matchAll(/"([^"]+)"/g), (match) => match[1]!);
    }
  }
  for (const field of ["q", ...textFields]) {
    const raw = params[field];
    if (typeof raw === "string") inputs[field] = raw;
  }
  return buildSearchQuery(selected, inputs, params.wkt, params);
}

function readText(value: unknown): string {
  if (typeof value !== "string") return "";
  return value
    .trim()
    .replace(/^"([\s\S]*)"$/, "$1")
    .trim();
}

// Map requests can also supply individual terms or repeated URL parameters.
function readTerms(value: unknown): string[] {
  const values = Array.isArray(value) ? value : [value];
  return values.flatMap((item) => {
    if (typeof item !== "string" || !item.trim()) return [];
    const quoted = Array.from(item.matchAll(/"([^"]*)"/g), (match) => match[1]!);
    return quoted.length ? quoted : [item.trim()];
  });
}

export function containsText(field: string, text: string) {
  // Escape user-supplied wildcard operators before adding our own.
  const value = "*" + text.replace(/[\\*?]/g, "\\$&") + "*";
  return { wildcard: { [field]: { value, case_insensitive: true } } };
}

function readAge(params: Params, key: "age_min" | "age_max") {
  const value = params[key];
  const raw = typeof value === "number" ? value : readText(value);
  if (raw === "") return;
  const age = parseAgeBound(raw);
  if (age === undefined) {
    throw createError({ statusCode: 400, statusMessage: `Invalid ${key}` });
  }
  return age;
}

function ageFilters(params: Params): Clause[] {
  const min = readAge(params, "age_min");
  const max = readAge(params, "age_max");
  if (min !== undefined && max !== undefined && min > max) {
    throw createError({ statusCode: 400, statusMessage: "age_min exceeds age_max" });
  }

  return ageFilterClauses({ age_min: min, age_max: max, age_unit: readText(params.age_unit), has_age: params.has_age });
}

export function buildMapQuery(params: Params = {}, extraFilters: Clause[] = []) {
  const selected: Record<string, string[]> = {};
  for (const field of [...commonSelectionFields, "providername"]) {
    selected[field] = readTerms(params[field]);
  }

  const filter = [...extraFilters, ...selectionFilters(selected, params.wkt)];

  for (const field of textFields) {
    const value = readText(params[field]);
    if (value) filter.push(containsText(field, value));
  }
  filter.push(...ageFilters(params));

  for (const field of checkboxFields) {
    const value = readText(params[field]);
    if (!value) continue;
    if (value !== "true" && value !== "false") {
      throw createError({ statusCode: 400, statusMessage: `Invalid ${field}` });
    }
    filter.push({ term: { [field]: value === "true" } });
  }

  // Match the table's quick search while retaining scoring for point records.
  const must = inputFilterClauses({ q: readText(params.q) });
  return { bool: { must, filter } };
}
