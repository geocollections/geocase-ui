import { createError } from "h3";
import { buildOpenSearchSort } from "#shared/utils/openSearchSort";
import { buildCountryQuery } from "./mapSearch";

type Cursor = (string | number | boolean | null)[];
type SearchResponse = {
  timed_out?: boolean;
  _shards?: { failed: number };
  hits: {
    total?: { value: number };
    hits: { _source: Record<string, unknown>; sort?: Cursor }[];
  };
};

export async function* exportSearch(
  filters: Record<string, unknown>,
  fields: string[],
  page: { number: number; size: number } | undefined,
  search: (body: Record<string, unknown>) => Promise<SearchResponse>,
) {
  const sortBy = typeof filters.sort_by === "string" ? filters.sort_by.split(",") : [];
  const descending = typeof filters.sort_desc === "string" ? filters.sort_desc.split(",").map(v => v === "true") : [];
  if (sortBy.some(field => !/^[a-zA-Z][a-zA-Z0-9_]*$/.test(field))) {
    throw createError({ statusCode: 400, statusMessage: "Invalid sort field" });
  }
  const sort = buildOpenSearchSort(sortBy, descending);
  const query = buildCountryQuery(filters);
  const from = page ? (page.number - 1) * page.size : 0;
  const size = page?.size ?? 10_000;
  let after: Cursor | undefined;
  let remaining: number | undefined;
  do {
    const result = await search({
      query, _source: fields, size,
      from: page ? from : undefined,
      sort: page ? sort : sort ?? [{ _score: "desc" }, { "id.keyword": "asc" }],
      track_total_hits: !after,
      search_after: after,
    });
    const hits = result.hits.hits;
    if (remaining === undefined) {
      const total = result.hits.total?.value;
      if (total == null || !Number.isSafeInteger(total) || total < 0) {
        throw createError({ statusCode: 502, statusMessage: "Missing export count" });
      }
      remaining = page ? Math.min(size, Math.max(0, total - from)) : total;
    }
    remaining -= hits.length;
    const next = hits.at(-1)?.sort;
    if (result.timed_out || result._shards?.failed || remaining < 0 ||
      (remaining > 0 && (page || !next?.length || JSON.stringify(after) === JSON.stringify(next)))) {
      throw createError({ statusCode: 502, statusMessage: "Incomplete export response" });
    }
    after = next;
    yield hits.map(hit => hit._source);
  } while (remaining > 0);
}
