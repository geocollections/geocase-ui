import { VectorTile } from "@mapbox/vector-tile";
import { createError, type H3Event } from "h3";
import { latLngToCell } from "h3-js";
import { PbfReader } from "pbf";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { buildMapQuery } from "../../server/utils/mapSearch";

// Run the actual route handlers and tile encoders without starting Nitro.
const fetchSearch = vi.fn();
const setHeader = vi.fn();
const tile = { z: "0", x: "0", y: "0" };
vi.stubGlobal("defineEventHandler", (handler: unknown) => handler);
const runtimeConfig = vi.fn(() => ({ apiBase: "https://api.geocase.eu" }));
vi.stubGlobal("useRuntimeConfig", runtimeConfig);
vi.stubGlobal("defineCachedFunction", (handler: (arg: unknown) => unknown) => {
  const cache = new Map<string, unknown>();
  return (arg: unknown) => {
    const key = JSON.stringify(arg);
    if (!cache.has(key)) cache.set(key, handler(arg));
    return cache.get(key);
  };
});
vi.stubGlobal("createError", createError);
vi.stubGlobal("assertMethod", vi.fn());
vi.stubGlobal("getQuery", (event: H3Event) => event.context.query);
vi.stubGlobal("readBody", (event: H3Event) => event.context.body);
vi.stubGlobal("setResponseHeader", setHeader);
vi.stubGlobal("$fetch", fetchSearch);

const { default: coordinates } = await import("../../server/routes/map/coordinates.post");
const { default: countries } = await import("../../server/routes/map/countries");
const { default: hexes } = await import("../../server/routes/map/hex-image");
const { default: records } = await import("../../server/routes/map/point-records.post");

beforeEach(() => {
  fetchSearch.mockReset();
  setHeader.mockClear();
});
afterAll(() => vi.unstubAllGlobals());

function request(body?: unknown, query = tile) {
  return { method: body === undefined ? "GET" : "POST", context: { query, body } } as H3Event;
}

function result(buckets: unknown[], after_key?: unknown) {
  return {
    timed_out: false,
    _shards: { failed: 0 },
    aggregations: { grouped: { buckets, after_key } },
  };
}

describe("map filters", () => {
  it("uses exact terms, literal substrings, checkboxes and scored free text", () => {
    const query = buildMapQuery({
      highertaxon: ['"A" "B"', "C"],
      locality: "x*?",
      q: '"rock"',
      has_map: "false",
    });
    expect(query.bool.must).toEqual([
      { query_string: { query: "*rock*", default_field: "*", analyze_wildcard: true, lenient: true } },
    ]);
    expect(query.bool.filter).toEqual([
      { terms: { "highertaxon.keyword": ["A", "B", "C"] } },
      { wildcard: { locality: { value: "*x\\*\\?*", case_insensitive: true } } },
      { term: { has_map: false } },
    ]);
  });

  it("rejects invalid checkbox values", () => {
    expect(() => buildMapQuery({ has_image: "yes" })).toThrow(expect.objectContaining({ statusCode: 400 }));
  });
});

describe("vector tiles", () => {
  it("keeps unfiltered country totals separate for fixture and live upstreams", async () => {
    runtimeConfig.mockReturnValueOnce({ apiBase: "http://127.0.0.1:3101" });
    fetchSearch.mockResolvedValueOnce(result([{ key: "Estonia", doc_count: 7 }]))
      .mockResolvedValueOnce(result([{ key: "Estonia", doc_count: 60 }, { key: "Sweden", doc_count: 40 }]));
    const fixture = new VectorTile(new PbfReader(await countries(request())));
    const live = new VectorTile(new PbfReader(await countries(request())));
    expect(fixture.layers.countries!.length).toBe(1);
    expect(live.layers.countries!.length).toBe(2);
  });

  it("joins normalized country totals to the boundaries and uses POST filters", async () => {
    fetchSearch.mockResolvedValue(
      result([
        { key: "ee ", doc_count: 2 },
        { key: "Estonia", doc_count: 3 },
      ]),
    );
    const bytes = await countries(request({ country: '"Estonia"', has_map: "true" }));
    const { layers } = new VectorTile(new PbfReader(bytes));
    expect(layers.countries!.feature(0).properties).toMatchObject({ name: "Estonia", count: 5 });
    expect(fetchSearch.mock.calls[0]![1].body.aggs.grouped.terms.field).toBe("country.keyword");
    expect(fetchSearch.mock.calls[0]![1].body.query.bool.filter).toEqual([
      { terms: { "country.keyword": ["Estonia"] } },
      { term: { has_map: true } },
    ]);
    expect(setHeader).toHaveBeenCalledWith(expect.anything(), "Cache-Control", "no-store");
  });

  it("combines localized country names and applies both provider filters and quick search", async () => {
    fetchSearch.mockResolvedValue(result([
      { key: "Germany", doc_count: 3 },
      { key: "Deutschland", doc_count: 4 },
    ]));
    const bytes = await countries(request({ q: "ttu", providername: '"Museum"', providercountry: '"Estonia"' }));
    const { layers } = new VectorTile(new PbfReader(bytes));
    expect(layers.countries!.feature(0).properties).toMatchObject({ name: "Germany", count: 7 });
    expect(fetchSearch.mock.calls[0]![1].body.query.bool.filter).toEqual([
      { terms: { "providername.keyword": ["Museum"] } },
      { terms: { "providercountry.keyword": ["Estonia"] } },
      { query_string: { query: "*ttu*", default_field: "*", analyze_wildcard: true, lenient: true } },
    ]);
  });

  it("searches for partial terms when requesting filtered hex tiles", async () => {
    fetchSearch.mockResolvedValue(result([]));
    await hexes(request({ q: "ttu" }));
    expect(fetchSearch.mock.calls[0]![1].body.query.bool.must).toEqual([
      { query_string: { query: "*ttu*", default_field: "*", analyze_wildcard: true, lenient: true } },
    ]);
  });

  it("encodes H3 counts and searches the whole world at zoom zero", async () => {
    const key = latLngToCell(59, 24, 1);
    fetchSearch.mockResolvedValue(result([{ key, doc_count: 8 }]));
    const bytes = await hexes(request());
    const { layers } = new VectorTile(new PbfReader(bytes));
    expect(layers.hexes!.feature(0).properties).toMatchObject({ hex: key, count: 8 });
    const grid = fetchSearch.mock.calls[0]![1].body.aggs.grouped.geohex_grid;
    expect(grid.bounds).toMatchObject({ top_left: { lon: -180 }, bottom_right: { lon: 180 } });
    expect(setHeader).toHaveBeenCalledWith(
      expect.anything(),
      "Cache-Control",
      "private, max-age=300",
    );
  });

  it("keeps dateline cells at the edges of the world tile", async () => {
    const key = latLngToCell(0, 180, 1);
    fetchSearch.mockResolvedValue(result([{ key, doc_count: 1 }]));
    const bytes = await hexes(request());
    const { layers } = new VectorTile(new PbfReader(bytes));
    const layer = layers.hexes!;
    expect(layer.length).toBe(2);
    for (let i = 0; i < layer.length; i++) {
      const [west, , east] = layer.feature(i).bbox();
      expect(east! - west!).toBeLessThan(layer.extent / 2);
    }
  });

  it.each([90, -90])("closes a polar cell at latitude %i along the map edge", async (lat) => {
    const key = latLngToCell(lat, 0, 1);
    fetchSearch.mockResolvedValue(result([{ key, doc_count: 1 }]));
    const bytes = await hexes(request());
    const { layers } = new VectorTile(new PbfReader(bytes));
    const layer = layers.hexes!;
    const [, north, , south] = layer.feature(0).bbox();
    if (lat > 0) expect(north).toBeLessThanOrEqual(0);
    else expect(south).toBeGreaterThanOrEqual(layer.extent);
  });

  it("rejects out-of-range tile indices before searching", async () => {
    await expect(hexes(request({}, { ...tile, x: "1" }))).rejects.toMatchObject({
      statusCode: 400,
    });
    expect(fetchSearch).not.toHaveBeenCalled();
  });

  it("rejects incomplete counts", async () => {
    fetchSearch.mockResolvedValue({ ...result([]), timed_out: true });
    await expect(hexes(request())).rejects.toMatchObject({ statusCode: 502 });
  });
});

describe("point data", () => {
  const bounds = { north: 60, south: 58, east: 25, west: 23, precision: 13 };
  const key = { lat: 59, lon: 24 };

  it("continues a full page with the OpenSearch cursor", async () => {
    const page = Array.from({ length: 1000 }, (_, i) => ({
      key: { lat: 59, lon: 23 + i / 1000 },
      doc_count: 1,
    }));
    fetchSearch
      .mockResolvedValueOnce(result(page, key))
      .mockResolvedValueOnce(result([{ key, doc_count: 4 }]));
    const data = await coordinates(request({ bounds }));
    expect(fetchSearch.mock.calls[1]![1].body.aggs.grouped.composite.after).toEqual(key);
    expect(data.features).toHaveLength(1001);
    expect(data.features.at(-1)).toMatchObject({
      geometry: { coordinates: [24, 59] },
      properties: { count: 4 },
    });
  });

  it("returns cell centroids below the precision threshold", async () => {
    fetchSearch.mockResolvedValue(
      result([{ key: "cell", center: { location: key }, doc_count: 7 }]),
    );
    const data = await coordinates(
      request(JSON.stringify({ bounds: { ...bounds, precision: 12 } })),
    );
    expect(data.features[0]).toMatchObject({
      geometry: { coordinates: [24, 59] },
      properties: { hex: "cell", count: 7 },
    });
  });

  it("returns point records and the last sort key", async () => {
    const record = { geocase_id: "abc" };
    fetchSearch.mockResolvedValue({
      hits: { total: { value: 1 }, hits: [{ _source: record, sort: ["abc", 1] }] },
    });
    await expect(records(request({ ...key, search: "abc" }))).resolves.toEqual({
      records: [record],
      total: 1,
      after: ["abc", 1],
    });
  });
});
