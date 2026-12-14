import { VectorTile } from "@mapbox/vector-tile";
import { PbfReader } from "pbf";
import { test, expect } from "@playwright/test";
test("Nitro proxies preserve encoded and repeated Solr parameters", async ({
  request,
}) => {
  const response = await request.get(
    "/api?q=quartz%20%26%20calcite&fq=country%3AEstonia&fq=recordbasis%3AMineral",
  );
  expect(response.status()).toBe(200);
  expect(await response.json()).toMatchObject({
    path: "/v1/solr",
    params: [
      ["q", "quartz & calcite"],
      ["fq", "country:Estonia"],
      ["fq", "recordbasis:Mineral"],
    ],
  });
});
test("provider proxy preserves source URLs and upstream error status", async ({
  request,
}) => {
  const source = "https://example.org/query?filter=a&schema=b";
  const response = await request.get(
    `/api/repeat?url=${encodeURIComponent(source)}`,
  );
  expect(await response.json()).toMatchObject({
    path: "/v1/repeat",
    params: [["url", source]],
  });
  expect((await request.get("/api?status=503")).status()).toBe(503);
});
test("sitemap and localized direct entry routes are served", async ({
  request,
}) => {
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  expect(await sitemap.text()).toContain("https://geocase.eu/ee/search");
  expect((await request.get("/de/specimen/demo%3A1")).status()).toBe(200);
});

test("sitemap includes catalog pages and translated institution and dataset details", async ({ request }) => {
  const response = await request.get("/sitemap.xml");
  expect(response.ok()).toBe(true);
  const xml = await response.text();
  for (const prefix of ["", "/ee", "/de"]) {
    for (const path of ["/dataset", "/institution", "/institution/tallinn-university-of-technology", "/dataset/8fa26a2c-c99d-11f1-a7eb-269714084253"]) {
      expect(xml).toContain(`<loc>https://geocase.eu${prefix}${path}</loc>`);
    }
  }
});

test("OpenSearch proxy preserves JSON, query parameters and upstream status", async ({ request }) => {
  const data = { query: { match: { locality: "Tartu & Tallinn" } } };
  const response = await request.post("/opensearch?pretty=true", { data });
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ body: data, params: [["pretty", "true"]] });
  expect((await request.post("/opensearch?status=503", { data })).status()).toBe(503);
});

// A redirect to the legacy Solr route can end in a 200 HTML response.
for (const [endpoint, layer] of [["hex-image", "hexes"], ["countries", "countries"]] as const) {
  test(`map tiles decode without redirects at /map/${endpoint}`, async ({ request }) => {
    const url = `/map/${endpoint}?z=0&x=0&y=0`;
    for (const response of [
      await request.get(url, { maxRedirects: 0 }),
      await request.post(url, { maxRedirects: 0, data: { q: "quartz" } }),
    ]) {
      expect(response.status()).toBe(200);
      expect(response.headers()["content-type"]).toContain("application/vnd.mapbox-vector-tile");
      const tile = new VectorTile(new PbfReader(await response.body()));
      expect(tile.layers[layer]!.feature(0).properties.count).toBe(7);
    }
  });
}
