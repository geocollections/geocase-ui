import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import axios from "axios";
import { $fetch } from "ofetch";
import { useSearchStore } from "@/stores/search";
import { useDetailStore } from "@/stores/detail";
import { useFrontpageStore } from "@/stores/frontpage";
import { buildOpenSearchSort } from "#shared/utils/openSearchSort";
import SearchService, { opensearchSearch } from "@/services/SearchService";
import i18n from "@/i18n";
import queryMixin from "@/mixins/queryMixin";
vi.mock("axios", () => ({ default: { get: vi.fn() } }));
vi.mock("ofetch", () => ({ $fetch: vi.fn().mockResolvedValue([]) }));
beforeEach(() => {
  setActivePinia(createPinia());
  vi.clearAllMocks();
  i18n.locale.value = "en";
});
describe("migrated search state and API contract", () => {
  it("uses the mapped OpenSearch sort fields and a stable record ID for ties", () => {
    expect(buildOpenSearchSort([], [])).toBeUndefined();
    expect(buildOpenSearchSort(["unitid", "lower_value", "image_date", "has_image"], [false, true, true, false]))
      .toEqual([
        { "unitid.keyword": "asc" }, { lower_value: "desc" },
        { image_date: "desc" }, { has_image: "asc" }, { "id.keyword": "asc" },
      ]);
    expect(buildOpenSearchSort(["coordinates"], [true])).toEqual([
      { latitude: "desc" }, { longitude: "desc" }, { "id.keyword": "asc" },
    ]);
  });

  it.each([
    ["id", false, "asc"],
    ["id", true, "desc"],
    ["occurrenceid", false, "asc"],
  ] as const)("sorts %s numerically in OpenSearch (descending=%s)", (field, descending, order) => {
    expect(buildOpenSearchSort([field], [descending])).toEqual([{
      _script: {
        type: "number",
        order,
        script: { lang: "painless", source: "Long.parseLong(doc['id.keyword'].value)" },
      },
    }]);
  });

  it("loads top-level table fields from OpenSearch without subfields or search filters", async () => {
    const fetch = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(Response.json({
      hits: { hits: [{ _source: {
        unitid: "A1", country: null, "country.keyword": "Estonia",
        "unitid.raw": "A1", coordinates: { lat: 59, lon: 25 }, has_image: false,
      } }] },
    }));
    try {
      const store = useSearchStore();
      await store.getAllFieldNames();
      expect(fetch).toHaveBeenCalledWith("/opensearch", expect.objectContaining({ method: "POST" }));
      expect(JSON.parse(String(fetch.mock.calls[0]?.[1]?.body))).toEqual({
        size: 1, track_total_hits: false, sort: [{ _doc: "asc" }],
      });
      expect(store.allFieldNames).toEqual(["unitid", "country", "coordinates", "has_image"]);
    } finally {
      fetch.mockRestore();
    }
  });

  it("maps OpenSearch aggregation keys to plain dropdown and URL fields", async () => {
    const country = { buckets: [{ key: "Estonia", doc_count: 3 }] };
    const datasetowner = { records: { buckets: [{ key: "Museum", doc_count: 1 }] } };
    const fetch = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(Response.json({
      hits: { total: { value: 3 }, hits: [] },
      aggregations: { "country.keyword": country, "datasetowner.keyword": datasetowner },
    }));
    try {
      const { aggs } = await opensearchSearch({ size: 0 });
      expect(aggs).toEqual({ country, datasetowner });
    } finally {
      fetch.mockRestore();
    }
  });

  it("retains old results on failure and clears the persistent error after retry", async () => {
    const store = useSearchStore();
    store.responseResults = [{ unitid: "previous" }];
    store.responseResultsCount = 5;
    vi.spyOn(store, "fetchMapResults").mockResolvedValue();
    vi.spyOn(SearchService, "search")
      .mockRejectedValueOnce(new Error("Network unavailable"))
      .mockResolvedValueOnce({ response: { docs: [{ unitid: "fresh" }], numFound: 1 } });
    await store.fetchResults();
    expect(store.resultsError).toBe(true);
    expect(store.responseResults).toEqual([{ unitid: "previous" }]);
    expect(store.responseResultsCount).toBe(5);
    expect(store.isLoading).toBe(false);
    await store.fetchResults();
    expect(store.resultsError).toBe(false);
    expect(store.responseResults).toEqual([{ unitid: "fresh" }]);
    vi.restoreAllMocks();
  });

  it("exports all matching records in stable batches without changing table pagination", async () => {
    const store = useSearchStore();
    store.page = 3;
    store.updateSearchField({ id: "country", value: '"Estonia"' });
    const docs = Array.from({ length: 1000 }, (_, i) => ({ geocase_id: String(i) }));
    axios.get.mockResolvedValueOnce({ data: { response: { docs, numFound: 1001 } } })
      .mockResolvedValueOnce({ data: { response: { docs: [{ geocase_id: "last" }], numFound: 1001 } } });
    const batches = [];
    for await (const batch of SearchService.exportRecords({
      page: store.page, paginateBy: 25, sortBy: ["unitid"], sortDesc: [true],
      search: store.search, searchIds: store.searchIds,
    }, ["geocase_id", "unitid"])) batches.push(batch);
    expect(batches.flatMap((batch) => batch.docs)).toHaveLength(1001);
    const urls = axios.get.mock.calls.map(([url]) => new URL(url, "http://localhost"));
    expect(urls.map((url) => url.searchParams.get("start"))).toEqual(["0", "1000"]);
    expect(urls[0].searchParams.get("sort")).toBe("unitid desc,geocase_id asc");
    expect(urls[0].searchParams.getAll("fq")).toContain('country:"Estonia"');
    expect(urls[0].searchParams.get("fl")).toBe("geocase_id,unitid");
    expect(urls[0].searchParams.has("facet")).toBe(false);
    expect(store.page).toBe(3);
  });

  it("stops a cancelled export before requesting more data", async () => {
    const store = useSearchStore();
    const controller = new AbortController();
    controller.abort();
    const iterator = SearchService.exportRecords({
      page: 1, paginateBy: 25, sortBy: [], sortDesc: [],
      search: store.search, searchIds: store.searchIds,
    }, ["geocase_id"], controller.signal);
    await expect(iterator.next()).rejects.toThrow();
    expect(axios.get).not.toHaveBeenCalled();
  });

  it("rejects incomplete exports rather than downloading a partial result silently", async () => {
    const store = useSearchStore();
    axios.get.mockResolvedValueOnce({ data: { response: { docs: [], numFound: 20 } } });
    const iterator = SearchService.exportRecords({
      page: 1, paginateBy: 25, sortBy: [], sortDesc: [],
      search: store.search, searchIds: store.searchIds,
    }, ["geocase_id"]);
    await expect(iterator.next()).rejects.toThrow("Incomplete export response");
  });

  it("ignores stale search results, counts and facets", async () => {
    const store = useSearchStore();
    vi.spyOn(store, "fetchMapResults").mockResolvedValue();
    let resolveOld;
    const oldResponse = new Promise((resolve) => { resolveOld = resolve; });
    vi.spyOn(SearchService, "search")
      .mockReturnValueOnce(oldResponse)
      .mockResolvedValueOnce({ response: { docs: [{ unitid: "new" }], numFound: 2 }, facet_counts: { facet_fields: { country: ["Estonia", 2] } } });
    const oldRequest = store.fetchResults();
    await store.fetchResults();
    resolveOld({ response: { docs: [{ unitid: "old" }], numFound: 99 }, facet_counts: { facet_fields: { country: ["Germany", 99] } } });
    await oldRequest;
    expect(store.responseResults).toEqual([{ unitid: "new" }]);
    expect(store.responseResultsCount).toBe(2);
    expect(store.country).toContain("Estonia");
    expect(store.country).not.toContain("Germany");
    vi.restoreAllMocks();
  });

  it("keeps loading while the latest request is pending and suppresses stale errors", async () => {
    const store = useSearchStore();
    vi.spyOn(store, "fetchMapResults").mockResolvedValue();
    let rejectOld, resolveNew;
    vi.spyOn(SearchService, "search")
      .mockReturnValueOnce(new Promise((_, reject) => { rejectOld = reject; }))
      .mockReturnValueOnce(new Promise((resolve) => { resolveNew = resolve; }));
    const oldRequest = store.fetchResults();
    const latestRequest = store.fetchResults();
    rejectOld(new Error("Old search failed"));
    await oldRequest;
    expect(store.isLoading).toBe(true);
    expect(store.resultsError).toBe(false);
    resolveNew({ response: { docs: [], numFound: 0 } });
    await latestRequest;
    expect(store.isLoading).toBe(false);
    vi.restoreAllMocks();
  });

  it("limits the map to 1000 coordinate groups, counts duplicates and preserves table rows", async () => {
    const store = useSearchStore();
    const tableResults = [{ unitid: "table-row" }, { unitid: "same-location-row" }];
    store.responseResults = tableResults;
    store.mapBounds = { west: 20, south: 55, east: 30, north: 60 };
    store.updateSearchField({ id: "q", value: "quartz" });
    store.updateSearchField({ id: "country", value: "Estonia", lookUpType: "equals" });
    axios.get.mockResolvedValue({ data: {
      grouped: { "concat(latitude,',',longitude)": { groups: [
        { groupValue: "0,0", doclist: { numFound: 4000, docs: [
          { geocase_id: "mapped-record", latitude: 0, longitude: 0 },
        ] } },
        { groupValue: "1,2", doclist: { numFound: 1, docs: [
          { geocase_id: "another-location", latitude: 1, longitude: 2 },
        ] } },
      ] } },
    } });
    await store.fetchMapResults();
    const url = new URL(axios.get.mock.calls[0][0], "http://localhost");
    expect(url.searchParams.get("rows")).toBe("1000");
    expect(url.searchParams.get("group.func")).toBe("concat(latitude,',',longitude)");
    expect(url.searchParams.get("group.limit")).toBe("1");
    expect(url.searchParams.get("q")).toBe('"quartz"');
    expect(url.searchParams.getAll("fq")).toContain("has_map:true");
    expect(url.searchParams.getAll("fq").some((filter) => filter.includes("ENVELOPE"))).toBe(false);
    expect(store.mapResults).toEqual([
      { geocase_id: "mapped-record", has_map: true, latitude: 0, longitude: 0, mapCount: 4000 },
      { geocase_id: "another-location", has_map: true, latitude: 1, longitude: 2, mapCount: 1 },
    ]);
    expect(store.responseResults).toEqual(tableResults);
    expect(store.isMapLoading).toBe(false);
  });

  it("pages through all records at an exact location with active search filters", async () => {
    const store = useSearchStore();
    store.updateSearchField({ id: "q", value: "quartz" });
    store.updateSearchField({ id: "country", value: '"Estonia"' });
    const response = { docs: [{ geocase_id: "second-page" }], numFound: 21 };
    axios.get.mockResolvedValue({ data: { response } });
    const result = await SearchService.searchMapLocation({
      page: 1, paginateBy: 20, sortBy: ["unitid"], sortDesc: [true],
      search: store.search, searchIds: store.searchIds,
    }, 0, 2.5, 2);
    const url = new URL(axios.get.mock.calls[0][0], "http://localhost");
    expect(url.searchParams.get("start")).toBe("20");
    expect(url.searchParams.get("rows")).toBe("20");
    expect(url.searchParams.getAll("fq")).toEqual(expect.arrayContaining([
      "latitude:0", "longitude:2.5", 'country:"Estonia"',
    ]));
    expect(url.searchParams.get("q")).toBe('"quartz"');
    expect(url.searchParams.get("sort")).toBe("unitid desc,geocase_id asc");
    expect(result).toEqual(response);
  });

  it("loads country marker counts from Solr coordinate statistics", async () => {
    const store = useSearchStore();
    store.updateSearchField({ id: "q", value: "quartz" });
    axios.get.mockResolvedValue({
      data: {
        stats: {
          stats_fields: {
            latitude: {
              facets: {
                country: {
                  Estonia: { count: 12, mean: 58.7 },
                  "United States": { count: 20, mean: 39.8 },
                  Invalid: { count: 3, mean: null },
                },
              },
            },
            longitude: {
              facets: {
                country: {
                  Estonia: { count: 12, mean: 25.5 },
                  "United States": { count: 20, mean: -98.6 },
                  Invalid: { count: 3, mean: null },
                },
              },
            },
          },
        },
      },
    });

    await store.fetchMapResults();

    const url = new URL(axios.get.mock.calls[0][0], "http://localhost");
    expect(url.searchParams.get("rows")).toBe("0");
    expect(url.searchParams.get("stats")).toBe("true");
    expect(url.searchParams.get("stats.facet")).toBe("country");
    expect(store.mapResultsLevel).toBe("country");
    expect(store.mapResults).toEqual([
      {
        country: "Estonia",
        latitude: 59,
        longitude: 26,
        mapCount: 12,
        has_map: true,
      },
      {
        country: "United States",
        latitude: 38,
        longitude: -97,
        mapCount: 20,
        has_map: true,
      },
    ]);
  });

  it("shows points for a selected country at low zoom and preserves table sorting", async () => {
    const store = useSearchStore();
    store.updateSearchField({ id: "country", value: '"Estonia"' });
    store.updateSortBy(["unitid"]);
    store.updateSortDesc([true]);
    store.mapZoom = 2;
    axios.get.mockResolvedValue({ data: { response: { docs: [] } } });
    await store.fetchMapResults();
    const url = new URL(axios.get.mock.calls[0][0], "http://localhost");
    expect(store.mapResultsLevel).toBe("points");
    expect(url.searchParams.get("sort")).toBe("unitid desc");
    expect(url.searchParams.getAll("fq")).toContain('country:"Estonia"');
    store.updateMapViewport({
      zoom: 10,
      bounds: { west: 20, south: 55, east: 30, north: 60 },
    });
    expect(axios.get).toHaveBeenCalledTimes(1);
  });

  it("keeps the default table focused on its primary columns", () => {
    const store = useSearchStore();
    const visibleHeaders = store.getAllShownTableHeaders.map(
      (header) => header.key,
    );

    expect(visibleHeaders).toEqual([
      "collectioncode",
      "unitid",
      "highertaxon",
      "fullscientificname",
      "country",
      "locality",
      "stratigraphy",
      "recordURI",
      "url",
    ]);

    store.updateTableHeaders(["collectioncode"]);
    store.resetTableHeaders();
    expect(store.getAllShownTableHeaders.map((header) => header.key)).toEqual(
      visibleHeaders,
    );
  });

  it("preserves pagination, sort order and encoded filters", async () => {
    const store = useSearchStore();
    store.updateSearchField({ id: "q", value: "quartz & calcite" });
    store.updatePage(2);
    store.updateSortBy(["unitid"]);
    store.updateSortDesc([true]);
    axios.get.mockResolvedValue({
      data: {
        response: { docs: [{ unitid: "42" }], numFound: 80 },
        facet_counts: { facet_fields: { country: ["Estonia", 3] } },
      },
    });
    await store.fetchResults();
    const url = new URL(axios.get.mock.calls[0][0], "http://localhost");
    expect(url.searchParams.get("start")).toBe("25");
    expect(url.searchParams.get("sort")).toBe("unitid desc");
    expect(url.searchParams.get("q")).toBe("quartz & calcite");
    expect(store.responseResults[0].unitid).toBe("42");
    expect(store.country).toEqual(["Estonia"]);
    expect(store.getCheckboxesCount("country")).toEqual([3]);
    expect(store.isLoading).toBe(false);
  });
  it("uses dataset navigation as an exact source filter with match-all search", async () => {
    const store = useSearchStore();
    const source = 'https://example.org/query?filter=a&schema=b#"source"';
    queryMixin.methods.deconstructQueryParams.call(
      {
        searchIds: store.searchIds,
        lookUpTypes: store.lookUpTypes,
        searchParamsList: store.searchParamsList,
        updateSearchField: store.updateSearchField,
        updateSearchParam: store.updateSearchParam,
      },
      { datasourceurl__equals: source },
    );
    axios.get.mockResolvedValue({
      data: { response: { docs: [], numFound: 7 } },
    });
    await store.fetchResults();
    const url = new URL(axios.get.mock.calls[0][0], "http://localhost");
    expect(url.searchParams.get("q")).toBe("*");
    expect(url.searchParams.getAll("fq")).toContain(
      `datasourceurl:"${source.replace(/["\\]/g, "\\$&")}"`,
    );
    expect(store.responseResultsCount).toBe(7);
    store.resetSearch();
    expect(store.search.datasourceurl.value).toBeNull();
  });
  it("resets filters and pagination and preserves translated column identities", () => {
    const store = useSearchStore();
    expect(store.search.map.showCheckboxes).toBe(false);
    expect(
      store.searchCheckboxIds.every((id) => store.search[id].showCheckboxes),
    ).toBe(true);
    expect(
      store.searchCheckboxIds.every((id) => !store.search[id].showMore),
    ).toBe(true);
    store.updateSearchParam({ field: "page", value: "4" });
    store.updateSearchParam({ field: "sort_desc", value: "true,false" });
    store.updateSearchField({ id: "country", value: '"Estonia"' });
    expect(store.page).toBe(4);
    expect(store.sortDesc).toEqual([true, false]);
    const before = store.getAllShownTableHeaders.find(
      (h) => h.key === "unitid",
    ).title;
    i18n.locale.value = "ee";
    expect(
      store.getAllShownTableHeaders.find((h) => h.key === "unitid").title,
    ).not.toBe(before);
    store.resetSearch();
    expect(store.page).toBe(1);
    expect(store.search.country.value).toBeNull();
  });
  it("keeps computed specimen fields and map counts reactive", async () => {
    const detail = useDetailStore();
    detail.UPDATE_RESPONSE([
      {
        id: "1",
        geocase_id: "1",
        recordbasis: "Mineral",
        fullscientificname: "Quartz",
      },
    ]);
    expect(detail.itemExists).toBe(true);
    expect(detail.isItemMineral).toBe(true);
    expect(detail.filteredItemHeaders.length).toBeGreaterThanOrEqual(0);
    const front = useFrontpageStore();
    expect(front.getCards.fossil.url).toBe(
      '/search?recordbasis="Fossil"',
    );
    expect(front.getCards.mineral.url).toBe(
      '/search?recordbasis="Mineral"',
    );
    expect(front.getCards.rock.url).toBe(
      '/search?recordbasis="Rock"',
    );
    expect(front.getCards.meteorite.url).toBe(
      '/search?recordbasis="Meteorite"',
    );
    axios.get.mockResolvedValue({
      data: { response: { docs: [{ unitid: "42" }], numFound: 1 } },
    });
    await front.getLocalitySpecimens({ id: "site", lat: 59, lng: 24 });
    expect(front.mapResults.site.numFound).toBe(1);
  });
  it("preserves repeat-source request encoding", async () => {
    axios.get.mockResolvedValue({ data: {} });
    const source = "https://example.org/query?filter=a&schema=b";
    await SearchService.getDetailViewDataFromSource(source);
    expect(
      new URL(axios.get.mock.calls[0][0], "http://localhost").searchParams.get(
        "url",
      ),
    ).toBe(source);
  });
});

describe("homepage material samples navigation", () => {
  it("uses the requested collection images and display order", () => {
    const store = useFrontpageStore();
    const imageBase =
      "https://files.geocollections.info/img/geocase/front_page/";

    expect(store.cardIds).toEqual([
      "mineral",
      "rock",
      "meteorite",
      "fossil",
      "materialSample",
    ]);
    expect(store.cards.fossil.image).toBe(`${imageBase}fossil2.jpg`);
    expect(store.cards.rock.image).toBe(`${imageBase}rock2.jpg`);
    expect(store.cards.meteorite.image).toBe(`${imageBase}meteorite2.jpg`);
    expect(store.cards.materialSample.image).toBe(
      `${imageBase}materialsample2.jpg`,
    );
  });

  it("only filters material samples when the unfiltered statistics contain them", async () => {
    const store = useFrontpageStore();
    expect(store.getCards.materialSample.url).toBe("/search");
    for (const [types, expected] of [
      [["Mineral", 12], "/search"],
      [["MaterialSample", 0], "/search"],
      [["MaterialSample", 3], '/search?recordbasis="MaterialSample"'],
      [[], "/search"],
    ]) {
      axios.get.mockResolvedValue({
        data: {
          response: { numFound: 12 },
          facet_counts: {
            facet_fields: { recordbasis: types, country: ["Estonia", 12] },
          },
        },
      });
      await store.getStats();
      expect(store.getCards.materialSample.url).toBe(expected);
      expect(store.country).toBe(1);
    }
    const url = new URL(axios.get.mock.calls[0][0], "http://localhost");
    expect(url.searchParams.getAll("facet.field")).toContain("recordbasis");
  });
});

describe("material subtype and geological age", () => {
  it("requests and filters material subtypes without a provider country control", async () => {
    const store = useSearchStore();
    store.updateSearchField({
      id: "kindofunit",
      value: '"Microfossil preparation" "Pollen"',
    });
    axios.get.mockResolvedValue({
      data: {
        response: { docs: [] },
        facet_counts: {
          facet_fields: { kindofunit: ["Pollen", 2, "Drillcore", 1] },
        },
      },
    });
    await store.fetchResults();
    const url = new URL(axios.get.mock.calls[0][0], "http://localhost");
    expect(url.searchParams.getAll("fq")).toContain(
      '{!tag=kindofunit}kindofunit:("Microfossil preparation" "Pollen")',
    );
    expect(url.searchParams.getAll("facet.field")).toContain(
      "{!ex=kindofunit}kindofunit",
    );
    expect(store.kindofunit).toEqual(["Pollen", "Drillcore"]);
    expect(store.searchCheckboxIds.slice(0, 2)).toEqual([
      "recordbasis",
      "kindofunit",
    ]);
    expect(store.searchCheckboxIds).not.toContain("providercountry");
  });

  it.each([
    ["My", "My"],
    ["years", "*years*"],
  ])("builds an overlapping age range in %s", async (unit, expected) => {
    const store = useSearchStore();
    store.updateSearchField({ id: "age_min", value: "400" });
    store.updateSearchField({ id: "age_max", value: "450" });
    store.updateSearchField({ id: "age_unit", value: unit });
    axios.get.mockResolvedValue({ data: { response: { docs: [] } } });
    await store.fetchResults();
    const url = new URL(axios.get.mock.calls[0][0], "http://localhost");
    expect(url.searchParams.getAll("fq")).toEqual(
      expect.arrayContaining([
        'parameter:"Geological age"',
        `unit_of_measurement:${expected}`,
        "lower_value:[* TO 450]",
        "upper_value:[400 TO *]",
      ]),
    );
    expect(
      url.searchParams.getAll("fq").some((filter) => filter.startsWith("age_")),
    ).toBe(false);
  });

  it("defaults to My, accepts zero, and resets age fields", async () => {
    const store = useSearchStore();
    store.updateSearchField({ id: "age_min", value: "0" });
    axios.get.mockResolvedValue({ data: { response: { docs: [] } } });
    await store.fetchResults();
    const filters = new URL(
      axios.get.mock.calls[0][0],
      "http://localhost",
    ).searchParams.getAll("fq");
    expect(filters).toContain("unit_of_measurement:My");
    expect(filters).toContain("upper_value:[0 TO *]");
    expect(filters.some((filter) => filter.startsWith("lower_value:"))).toBe(
      false,
    );
    store.resetSearch();
    expect(store.search.age_min.value).toBeNull();
    expect(store.search.age_unit.value).toBeNull();
  });

  it("reads subtype and geological ages from Solr without provider data", () => {
    const store = useDetailStore();
    store.UPDATE_RESPONSE([
      {
        id: "demo",
        kindofunit: "Pollen",
        parameter: ["Weight", "Geological age"],
        lower_value: [10, 400],
        upper_value: [20, 450],
        unit_of_measurement: ["g", "My"],
      },
    ]);
    expect(store.kindOfUnit).toBe("Pollen");
    expect(store.geologicalAge).toEqual(["400 – 450 My"]);
    expect(store.filteredItemHeaders.map((header) => header.value)).toContain(
      "geologicalAge",
    );
    store.UPDATE_RESPONSE([
      {
        id: "demo",
        parameter: "Geological age",
        value_lower: 0,
        value_upper: 100,
        unit_of_measurement: "years",
      },
    ]);
    expect(store.geologicalAge).toEqual(["0 – 100 years"]);
    store.UPDATE_RESPONSE([
      { id: "demo", parameter: "Weight", lower_value: 10, upper_value: 20 },
    ]);
    expect(store.geologicalAge).toBeNull();
  });
});

describe("age filter URL state", () => {
  it("restores subtype and age from a bookmarked query", () => {
    const store = useSearchStore();
    queryMixin.methods.deconstructQueryParams.call(
      {
        searchIds: store.searchIds,
        searchParamsList: store.searchParamsList,
        lookUpTypes: store.lookUpTypes,
        updateSearchField: store.updateSearchField,
        updateSearchParam: store.updateSearchParam,
      },
      {
        kindofunit: '"Pollen"',
        age_min: "400",
        age_max: "450",
        age_unit: "years",
      },
    );
    expect(store.search.kindofunit.value).toBe('"Pollen"');
    expect(store.search.age_min.value).toBe("400");
    expect(store.search.age_max.value).toBe("450");
    expect(store.search.age_unit.value).toBe("years");
  });
  it("ignores invalid ages and normalizes reversed bounds", async () => {
    const store = useSearchStore();
    axios.get.mockResolvedValue({ data: { response: { docs: [] } } });
    store.updateSearchField({ id: "age_min", value: "-10" });
    store.updateSearchField({ id: "age_max", value: "NaN" });
    await store.fetchResults();
    let filters = new URL(
      axios.get.mock.calls[0][0],
      "http://localhost",
    ).searchParams.getAll("fq");
    expect(filters.some((filter) => filter.includes("Geological age"))).toBe(
      false,
    );
    store.updateSearchField({ id: "age_min", value: "450" });
    store.updateSearchField({ id: "age_max", value: "400" });
    await store.fetchResults();
    filters = new URL(
      axios.get.mock.calls.findLast(([url]) => !url.includes("stats=true"))[0],
      "http://localhost",
    ).searchParams.getAll("fq");
    expect(filters).toContain("lower_value:[* TO 450]");
    expect(filters).toContain("upper_value:[400 TO *]");
  });
});


describe("homepage catalog counts", () => {
  it("counts published catalog entries independently from indexed owners and shared source URLs", async () => {
    const store = useFrontpageStore();
    const dataset = { dataset_guid: "8fa26a2c-c99d-11f1-a7eb-269714084253", title: "Collection", is_active: 1, is_published_geocase: 1, provider_url: "https://source.test/shared" };
    vi.mocked($fetch).mockImplementation(async (url) => url === "/catalog/datasets" ? [dataset, { ...dataset, dataset_guid: "58221cb2-ca04-11f1-a7eb-269714084253" }, { ...dataset, is_active: 0 }] : [{ institution_id: 1 }, { institution_id: 2 }, { institution_id: 3 }]);
    await store.getCatalogCounts();
    store.SET_STATS({ records: 0, facet_fields: { datasourceurl: ["different source", 20], datasetowner: ["Different owner", 20], country: ["Estonia", 12, "Finland", 0] } });
    expect(store.stats.find((item) => item.id === 4)?.count).toBe("2");
    expect(store.stats.find((item) => item.id === 2)?.count).toBe("3");
    expect(store.records).toBe(0);
    expect(store.country).toBe(1);
  });

  it("shows loading and unavailable states independently for each catalog", async () => {
    const store = useFrontpageStore();
    expect(store.datasetowner).toBe("…");
    expect(store.datasourceurl).toBe("…");
    vi.mocked($fetch).mockImplementation(async (url) => {
      if (url === "/catalog/datasets") throw new Error("Catalog offline");
      return [];
    });
    await store.getCatalogCounts();
    expect(store.datasourceurl).toBe("—");
    expect(store.datasetowner).toBe(0);
  });
});


describe("institution collection search scope", () => {
  it("combines multiple exact sources with the owner and keeps quick search free", async () => {
    const store = useSearchStore();
    const sources = ['https://example.org/query?dsa=one&schema=x', 'https://example.org/query?dsa=two#"quoted"'];
    queryMixin.methods.deconstructQueryParams.call({
      searchIds: store.searchIds, lookUpTypes: store.lookUpTypes, searchParamsList: store.searchParamsList,
      updateSearchField: store.updateSearchField, updateSearchParam: store.updateSearchParam,
    }, { datasourceurl__equals: sources, datasetowner: '"Department of Geology, TalTech"' });
    axios.get.mockResolvedValue({ data: { response: { docs: [], numFound: 7 } } });
    await store.fetchResults();
    const url = new URL(axios.get.mock.calls[0][0], "http://localhost");
    expect(url.searchParams.get("q")).toBe("*");
    const quoted = sources.map((value) => `"${value.replace(/["\\]/g, "\\$&")}"`);
    expect(url.searchParams.getAll("fq")).toContain(`datasourceurl:( ${quoted.join(" OR ")} )`);
    expect(url.searchParams.getAll("fq").some((value) => value.includes('datasetowner:("Department of Geology, TalTech")'))).toBe(true);
    store.updateSearchField({ id: "q", value: "quartz" });
    await store.fetchResults();
    const refined = new URL(axios.get.mock.calls.findLast(([url]) => !url.includes("stats=true"))[0], "http://localhost");
    expect(refined.searchParams.get("q")).toBe('"quartz"');
    expect(refined.searchParams.getAll("fq")).toContain(`datasourceurl:( ${quoted.join(" OR ")} )`);
  });
});
