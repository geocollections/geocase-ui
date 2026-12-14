import { buildMapQuery, containsText, searchRecords } from "#server/utils/mapSearch";

const recordFields = ["geocase_id", "unitid", "locality", "fullscientificname"] as const;
const searchFields = [
  "geocase_id",
  "unitid",
  "unitid.keyword",
  "fullscientificname",
  "fullscientificname.keyword",
];

type Specimen = Partial<Record<(typeof recordFields)[number], string>>;
type Hit = { _source: Specimen; sort: (string | number)[] };
type SearchResponse = { hits: { total: { value: number }; hits: Hit[] } };

export default defineEventHandler(async (event) => {
  const { lon, lat, filters, search, after } = await readBody(event);
  if (!Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lon) || Math.abs(lon) > 180) {
    throw createError({ statusCode: 400, statusMessage: "Invalid coordinate" });
  }

  const query = buildMapQuery(filters ?? {}, [
    { term: { latitude: lat } },
    { term: { longitude: lon } },
  ]);

  // Match a literal substring in any identifier or scientific name at this point.
  const term = typeof search === "string" ? search.trim() : "";
  if (term) {
    query.bool.filter.push({
      bool: {
        minimum_should_match: 1,
        should: searchFields.map((field) => containsText(field, term)),
      },
    });
  }

  const { hits } = await searchRecords<SearchResponse>({
    query,
    size: 5,
    track_total_hits: true,
    sort: ["geocase_id", "_doc"],
    search_after: after,
    _source: recordFields,
  });
  return {
    records: hits.hits.map((hit) => hit._source),
    total: hits.total.value,
    after: hits.hits.at(-1)?.sort,
  };
});
