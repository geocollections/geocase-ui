import { test, expect, type Page } from "@playwright/test";
import { Buffer } from "node:buffer";
import vtpbf from "vt-pbf";
const specimen = {
  id: "1",
  geocase_id: "demo:1",
  unitid: "DEMO-1",
  collectioncode: "GEO",
  fullscientificname: "Quartz",
  recordbasis: "Mineral",
  kindofunit: "Pollen",
  parameter: "Geological age",
  lower_value: 400,
  upper_value: 450,
  unit_of_measurement: "My",
  country: "Estonia",
  locality: "Tallinn",
  datasetowner: "Test Museum",
  has_image: true,
  images: ["https://example.org/quartz.jpg"],
  has_map: true,
  latitude: 59.4,
  longitude: 24.7,
};
const searchEndpoint = "**/opensearch";
type SearchBody = {
  from?: number;
};

function mockSearchRows(page: Page, results: (body: SearchBody) => {
  total: number;
  docs: Record<string, unknown>[];
}) {
  return page.route(searchEndpoint, (route) => {
    const body = route.request().postDataJSON();
    if (body.aggs) return route.fallback();
    const { total, docs } = results(body);
    return route.fulfill({ json: { hits: {
      total: { value: total }, hits: docs.map((_source) => ({ _source })),
    } } });
  });
}

test.beforeEach(async ({ page }) => {
  await page.route(/\/map\/(hex-image|countries)\?/, route =>
    route.fulfill({ contentType: "application/vnd.mapbox-vector-tile", body: Buffer.alloc(0) }));

  await page.route(
    /https:\/\/(geocase.eu\/thumbnails|files.geocollections.info|services.arcgisonline.com|example.org)\//,
    (route) =>
      route.fulfill({
        contentType: "image/png",
        body: Buffer.from(
          "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=",
          "base64",
        ),
      }),
  );
  await page.route("https://map.geocase.eu/**", (route) =>
    route.fulfill({
      json: {
        version: 8,
        sources: {
          sites: {
            type: "geojson",
            data: {
              type: "FeatureCollection",
              features: [
                {
                  type: "Feature",
                  geometry: { type: "Point", coordinates: [15, 45] },
                  properties: {
                    id: "site-1",
                    locality: "Test locality",
                    latitude: 45,
                    longitude: 15,
                  },
                },
              ],
            },
          },
        },
        layers: [
          {
            id: "geocase-distinct",
            type: "circle",
            source: "sites",
            paint: { "circle-radius": 10, "circle-color": "#FFA000" },
          },
        ],
      },
    }),
  );
  await page.route(searchEndpoint, (route) => {
    const { aggs } = route.request().postDataJSON();
    const aggregations = Object.fromEntries(Object.entries(aggs).map(([field, aggregation]) => {
      // OpenSearch returns the aggregation name, but _source contains only the base field.
      const sourceField = field.replace(/\.keyword$/, "");
      const key = specimen[sourceField as keyof typeof specimen];
      const buckets = typeof key === "string" ? [{ key, doc_count: 75 }] : [];
      return [field, Object.hasOwn(aggregation as object, "filter") ? { records: { buckets } } : { buckets }];
    }));
    return route.fulfill({ json: { hits: { total: { value: 75 }, hits: [] }, aggregations } });
  });
  await mockSearchRows(page, () => ({ total: 75, docs: [specimen] }));
  await page.route("**/api?**", (route) => {
    const url = new URL(route.request().url());
    if (url.searchParams.get("wt") === "csv")
      return route.fulfill({
        body: "geocase_id,unitid,fullscientificname,country",
        contentType: "text/csv",
      });
    if (url.searchParams.get("stats") === "true")
      return route.fulfill({
        json: {
          stats: {
            stats_fields: {
              latitude: {
                facets: {
                  country: { Estonia: { count: 75, mean: specimen.latitude } },
                },
              },
              longitude: {
                facets: {
                  country: { Estonia: { count: 75, mean: specimen.longitude } },
                },
              },
            },
          },
        },
      });
    if (url.searchParams.get("group.field") === "locality")
      return route.fulfill({
        json: {
          grouped: {
            locality: {
              groups: [
                {
                  groupValue: specimen.locality,
                  doclist: { numFound: 75, docs: [specimen] },
                },
              ],
            },
          },
        },
      });
    if (url.searchParams.has("group.func"))
      return route.fulfill({ json: { grouped: {
        [url.searchParams.get("group.func")!]: { groups: [
          { groupValue: "59.4,24.7", doclist: { numFound: 1, docs: [specimen] } },
        ] },
      } } });
    const isDetail = url.searchParams.get("q")?.startsWith("geocase_id:");
    return route.fulfill({
      json: {
        response: {
          numFound: isDetail ? 1 : 75,
          docs: url.searchParams.get("rows") === "0" ? [] : [specimen],
        },
        facet_counts: {
          facet_fields: {
            country: ["Estonia", 75],
            datasetowner: ["Test Museum", 75],
            recordbasis: ["Mineral", 75],
            kindofunit: ["Pollen", 75],
          },
        },
      },
    });
  });
});
test("specimen map shows only the selected location without search requests", async ({ page }) => {
  // The first page in the suite also pays for Nuxt's cold module compilation.
  test.slow();
  const searchRequests: string[] = [];
  const imageryZooms = new Set<number>();
  page.on("request", request => {
    const tile = new URL(request.url()).pathname.match(/\/World_Imagery\/MapServer\/tile\/(\d+)\//);
    if (tile) imageryZooms.add(Number(tile[1]));
  });
  await page.route(/\/map\/(hex-image|countries|coordinates|point-records)\b/, (route) => {
    searchRequests.push(route.request().url());
    return route.abort();
  });
  await page.goto("/specimen/demo:1", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "OK", exact: true }).click();
  const map = page.locator("#specimen-map");
  const marker = map.locator(".maplibregl-marker");
  await expect(marker).toHaveCount(1);
  await expect(marker).toHaveAccessibleName("Latitude 59.4, Longitude 24.7");
  // MapLibre requests 256px imagery one zoom level above the camera zoom.
  await expect.poll(() => imageryZooms.has(16)).toBe(true);
  await map.locator(".maplibregl-ctrl-zoom-in").click();
  await expect.poll(() => imageryZooms.has(17)).toBe(true);
  await expect(marker).toBeVisible();
  expect(searchRequests).toEqual([]);
});

test("homepage quick search, help and localized routes", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "GeoCASe",
  );
  await page.getByRole("button", { name: "OK", exact: true }).click();
  await page.getByRole("button", { name: "Search help", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "OK", exact: true })
    .click();
  const quickSearch = page
    .getByRole("search")
    .getByRole("textbox", { name: "Quick search...", exact: true });
  await quickSearch.fill("quartz");
  await quickSearch.press("Enter");
  await expect(page).toHaveURL(/search.*q=quartz/);
  await expect(page.locator("#table")).toContainText("DEMO-1");
  await page.getByRole("button", { name: "Language" }).click();
  await page.getByRole("menuitem", { name: "Eesti" }).click();
  await expect(page).toHaveURL(/\/ee\/search/);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "et");
  expect(errors).toEqual([]);
});
test("all-results CSV goes directly to the browser download manager", async ({ page }) => {
  await page.route("**/api/export", route => route.fulfill({
    contentType: "text/csv",
    headers: { "Content-Disposition": 'attachment; filename="GeoCASe-all-results.csv"' },
    body: "unitid\r\nDEMO-1",
  }));
  await page.goto("/search?q=quartz");
  await page.getByRole("button", { name: "OK", exact: true }).click();
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const request = page.waitForRequest("**/api/export");
  const download = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: "Export all search results (CSV)" }).click();
  const post = await request;
  expect(post.isNavigationRequest()).toBe(true);
  expect(post.method()).toBe("POST");
  const payload = JSON.parse(new URLSearchParams(post.postData() ?? "").get("payload")!);
  expect(payload).toMatchObject({ format: "csv", filters: { q: "quartz" } });
  expect(payload).not.toHaveProperty("page");
  const file = await download;
  expect(file.suggestedFilename()).toBe("GeoCASe-all-results.csv");
  expect(new URL(file.url()).pathname).toBe("/api/export");
  await expect(page).toHaveURL(/\/search\?q=quartz/);
});

test("server table sorting, pagination, export and specimen navigation", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/search?q=quartz");
  await page.getByRole("button", { name: "OK", exact: true }).click();
  await expect(page.locator("#table")).toContainText("DEMO-1");
  await page.locator("#table thead").getByRole("button", { name: "Object ID", exact: true }).click();
  await expect(page).toHaveURL(/sort_by=unitid/);
  const exports: unknown[] = [];
  await page.route("**/api/export", route => {
    exports.push(JSON.parse(new URLSearchParams(route.request().postData() ?? "").get("payload")!));
    return route.fulfill({
      contentType: "text/csv",
      headers: { "Content-Disposition": 'attachment; filename="GeoCASe-page-1.csv"' },
      body: "unitid\r\nDEMO-1",
    });
  });
  await page.getByRole("button", { name: "Export", exact: true }).click();
  await page.getByRole("menuitem", { name: "Export this page" }).hover();
  const download = page.waitForEvent("download");
  await page.getByText("CSV", { exact: true }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("GeoCASe-page-1.csv");
  expect(new URL(file.url()).pathname).toBe("/api/export");
  expect(exports).toEqual([expect.objectContaining({
    filters: expect.objectContaining({ q: "quartz", sort_by: "unitid" }),
    page: { number: 1, size: 25 },
    format: "csv",
    columns: expect.arrayContaining([expect.objectContaining({ value: "unitid" })]),
  })]);
  await page
    .locator(".table-top")
    .getByRole("button", { name: "Next Page" })
    .click();
  await expect(page).toHaveURL(/page=2/);
  await page.getByRole("link", { name: "DEMO-1" }).click();
  await expect(page).toHaveURL(/specimen\/demo/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Quartz");
  await expect(
    page.locator('.v-carousel-item a[href="https://example.org/quartz.jpg"]'),
  ).toBeVisible();
  await page.screenshot({
    path: "test-results/specimen-desktop.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Language" }).click();
  await page.getByRole("menuitem", { name: "Deutsch" }).click();
  await expect(page).toHaveURL(/\/de\/specimen\/demo/);
  expect(errors).toEqual([]);
});
test("detail returns to the search and wraps long values on narrow screens", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/search?q=quartz");
  await page.getByRole("button", { name: "OK", exact: true }).click();
  await page.getByRole("link", { name: "DEMO-1" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Quartz");

  const row = page
    .getByRole("heading", { name: "Specimen details" })
    .locator("..")
    .locator("tbody tr")
    .first();
  await row.locator("td").evaluate((cell) => {
    cell.textContent =
      "A long specimen value with a URL: https://example.org/" +
      "metadata/".repeat(30);
  });
  const dimensions = await row.evaluate((element) => {
    const header = element.querySelector("th")!.getBoundingClientRect();
    const value = element.querySelector("td")!.getBoundingClientRect();
    return { headerBottom: header.bottom, valueTop: value.top };
  });
  expect(dimensions.valueTop).toBeGreaterThanOrEqual(dimensions.headerBottom);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);

  await page.getByRole("link", { name: "Back to search" }).click();
  await expect(page).toHaveURL(/\/search\?q=quartz/);

  await page.goto("/specimen/demo%3A1");
  await page.getByRole("link", { name: "Back to search" }).click();
  await expect(page).toHaveURL(/\/search\?q=quartz/);
});
test("localized about page and mobile navigation render without runtime errors", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ee/about");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Avasta Maa lugu geoteaduslike kogude kaudu.",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Tutvu kogudega" }),
  ).toHaveAttribute("href", "/ee/search");
  await page.getByRole("button", { name: "OK", exact: true }).click();
  await page.getByRole("button", { name: "Menüü", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Veebilehe navigatsioon", exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(
    page.getByRole("button", { name: "Menüü", exact: true }),
  ).toBeFocused();
  await page.screenshot({
    path: "test-results/navigation-mobile.png",
    fullPage: true,
  });
  expect(errors).toEqual([]);
});

test("localized tutorial content renders responsively without runtime errors", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ee/tutorial");

  await expect(page).toHaveTitle("GeoCASe kasutusjuhend | GeoCASe");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Avasta geoteaduslikke kogusid GeoCASe abil.",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: "Kogust eksemplarini" }),
  ).toBeVisible();
  await expect(page.locator(".tutorial-step-card")).toHaveCount(5);
  await expect(page.locator(".tutorial-step-card img")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Ava otsing" })).toHaveAttribute(
    "href",
    "/ee/search",
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  expect(errors).toEqual([]);
});

test("image gallery, filter changes and map tab", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/search?q=quartz");
  await page.getByRole("button", { name: "OK", exact: true }).click();
  await page.getByRole("tab", { name: /images/i }).click();
  await page
    .getByRole("button", { name: /^open gallery:/i })
    .first()
    .click();
  await expect(page.getByRole("dialog")).toContainText("Image gallery");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(
    page
      .getByRole("region", { name: "Map", exact: true })
      .locator("#search-map canvas"),
  ).toBeVisible();
  await page.getByRole("tab", { name: /table/i }).click();
  const quick = page.getByRole("complementary", { name: "Search filters" }).getByRole("textbox", { name: "Quick search...", exact: true });
  await quick.fill("calcite");
  await expect(page).toHaveURL(/q=calcite/);
  await page.reload();
  await expect(quick).toHaveValue("calcite");
  expect(errors).toEqual([]);
});

test("homepage map loads its worker and opens locality specimens", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await page.getByRole("button", { name: "OK", exact: true }).click();
  const activateMap = page.getByRole("button", { name: "Click to activate the map" });
  await activateMap.scrollIntoViewIfNeeded();
  await expect(page.locator(".map-canvas")).toHaveClass(/map-inactive/);
  await activateMap.click();
  await expect(page.locator(".map-canvas")).not.toHaveClass(/map-inactive/);
  const canvas = page.locator(".map-canvas canvas");
  await canvas.scrollIntoViewIfNeeded();
  await expect(canvas).toBeVisible();
  await expect(async () => {
    await canvas.click();
    await expect(page.locator(".maplibregl-popup")).toContainText(
      "Test locality",
      { timeout: 1000 },
    );
  }).toPass({ timeout: 15000 });
  await page
    .locator(".maplibregl-popup")
    .getByRole("button", { name: /search/i })
    .click();
  await expect(page.locator(".maplibregl-popup")).toContainText("DEMO-1");
  await page.screenshot({
    path: "test-results/homepage-desktop.png",
    fullPage: true,
  });
  expect(errors).toEqual([]);
});

test("Nuxt UI header keeps the brand visible and links to the resource page", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "OK", exact: true }).click();
  const header = page.getByRole("banner");
  for (const width of [390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const brand = header.getByRole("link", { name: /GeoCASe/ });
    await expect(brand).toBeVisible();
    expect(await brand.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
      true,
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  }
  await page.mouse.move(0, 200);
  await expect(
    header.getByRole("button", { name: "Menu", exact: true }),
  ).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await header.getByRole("button", { name: "Menu", exact: true }).click();
  const menu = page.getByRole("dialog");
  await expect(
    menu.getByRole("link", { name: "Links", exact: true }),
  ).toHaveAttribute("href", "/links");
  await expect(menu.locator('a[target="_blank"]')).toHaveCount(0);
  await menu.getByRole("link", { name: "Links", exact: true }).click();
  await expect(page).toHaveURL(/\/links$/);
  await expect(page.getByRole("dialog")).not.toBeVisible();
});

test("Nuxt UI filters select, clear and reset facets", async ({ page }) => {
  await page.goto("/search?q=quartz");
  await page.getByRole("button", { name: "OK", exact: true }).click();
  const filters = page.getByRole("complementary", { name: "Search filters" });
  await expect(
    filters.getByRole("checkbox", { name: /Estonia/ }),
  ).toBeVisible();
  await filters.getByRole("checkbox", { name: /Estonia/ }).focus();
  await page.keyboard.press("Space");
  await expect(page).toHaveURL(/country=/);
  await filters.getByRole("checkbox", { name: /Estonia/ }).focus();
  await page.keyboard.press("Space");
  await expect(page).not.toHaveURL(/country=/);
  await filters.getByRole("button", { name: /reset search/i }).click();
  await expect(page).not.toHaveURL(/q=quartz/);
});

test("mobile search filters close with Escape and preserve navigation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ee/search?q=quartz");
  await page.getByRole("button", { name: "OK", exact: true }).click();
  await page.getByRole("button", { name: "Otsing ja filtrid", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await page.getByRole("button", { name: "Menüü", exact: true }).click();
  await page
    .getByRole("navigation", { name: "Veebilehe navigatsioon" })
    .getByRole("link", { name: "Pealeht", exact: true })
    .click();
  await expect(page).toHaveURL(/\/ee$/);
  await expect(page.getByRole("dialog")).not.toBeVisible();
});

test("editing a text filter resets pagination and preserves sorting", async ({
  page,
}) => {
  await page.goto("/search?q=quartz&page=2&sort_by=unitid&sort_desc=true");
  await page.getByRole("button", { name: "OK", exact: true }).click();
  const input = page.getByRole("complementary", { name: "Search filters" }).getByRole("textbox", { name: "Quick search...", exact: true });
  await input.fill("calcite");
  await expect(page).toHaveURL(/q=calcite/);
  const query = new URL(page.url()).searchParams;
  expect(query.has("page")).toBe(false);
  expect(query.get("sort_by")).toBe("unitid");
  expect(query.get("sort_desc")).toBe("true");
  await expect(page.locator(".table-top").getByRole("button", { name: "Previous Page" })).toBeDisabled();
  await page.reload();
  await expect(input).toHaveValue("calcite");
});

test("desktop search filters stop before the footer", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/search?q=quartz");
  await page.getByRole("button", { name: "OK", exact: true }).click();
  const filters = page.getByRole("complementary", { name: "Search filters" });
  const footer = page.getByRole("contentinfo");
  await expect(filters).toBeVisible();
  await expect(page.locator("#table")).toContainText("DEMO-1");
  await footer.scrollIntoViewIfNeeded();
  await expect(async () => {
    const panelBounds = await filters.boundingBox();
    const footerBounds = await footer.boundingBox();
    expect(panelBounds).not.toBeNull();
    expect(footerBounds).not.toBeNull();
    expect(panelBounds!.y + panelBounds!.height).toBeLessThanOrEqual(
      footerBounds!.y + 1,
    );
  }).toPass();
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(async () => {
    expect((await filters.boundingBox())!.y).toBeCloseTo(64, 0);
  }).toPass();
});

test("filter map fills its container after opening and resizing", async ({
  page,
}) => {
  await page.goto("/search?q=quartz");
  await page.getByRole("button", { name: "OK", exact: true }).click();
  const region = page.getByRole("region", { name: "Map", exact: true });
  const toggle = region.getByRole("button", { name: /hide map|show map/i });
  const map = region.locator("#search-map");
  await expect(map).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(toggle).toHaveAttribute("aria-controls", "search-map");
  const view = region.getByRole("combobox", { name: "Map view" });
  await expect(view).toBeVisible();
  const mapTop = await map.evaluate(element => element.getBoundingClientRect().top);
  for (const control of [toggle, view]) {
    const bottom = await control.evaluate(element => element.getBoundingClientRect().bottom);
    expect(bottom).toBeLessThanOrEqual(mapTop);
  }
  const expectCanvasToFillMap = async () => {
    await expect.poll(() => map.evaluate(element => {
      const canvas = element.querySelector("canvas");
      return canvas && canvas.clientWidth === element.clientWidth &&
        canvas.clientHeight === element.clientHeight && canvas.width > 0;
    })).toBe(true);
  };
  await expectCanvasToFillMap();
  const initialHeight = await map.evaluate(element => element.clientHeight);
  await toggle.click();
  await expect(map).toBeHidden();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toHaveText("Show map");
  await expect(view).toBeHidden();
  expect(await toggle.evaluate(element => element.offsetWidth)).toBe(
    await region.evaluate(element => element.clientWidth),
  );
  await toggle.press("Enter");
  await expect(map).toBeVisible();
  await expectCanvasToFillMap();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(map).toHaveCSS("height", `${initialHeight}px`);
  await expectCanvasToFillMap();
});

test("images tab adds the image filter to the URL and preserves existing filters", async ({
  page,
}) => {
  await page.goto("/search?q=quartz&page=2&country=%22Estonia%22");
  await page.getByRole("button", { name: "OK", exact: true }).click();
  await page.getByRole("tab", { name: /images/i }).click();
  await expect(page).toHaveURL(/has_image=true/);
  await expect(page).toHaveURL(/page=1/);
  const images = page.getByRole("tabpanel", { name: /images/i });
  await expect(
    images.getByRole("button", { name: /^open gallery:/i }),
  ).toBeVisible();
  expect(new URL(page.url()).searchParams.get("q")).toBe("quartz");
  expect(new URL(page.url()).searchParams.get("country")).toBe('"Estonia"');
  await expect(images.getByRole("button", { name: /add filter/i })).toHaveCount(
    0,
  );
  const chips = page.getByRole("region", { name: "Active filters" }).getByRole("listitem");
  await expect(chips).toHaveText(["quartz", "Estonia", "Show only records with images"]);
  await page.getByRole("tab", { name: /table/i }).click();
  await expect(page).not.toHaveURL(/has_image=/);
  await expect(chips).toHaveText(["quartz", "Estonia"]);
  expect(new URL(page.url()).searchParams.get("q")).toBe("quartz");
  expect(new URL(page.url()).searchParams.get("country")).toBe('"Estonia"');
});

test("images tab preserves an explicitly selected image filter", async ({
  page,
}) => {
  await page.goto("/search?q=quartz&has_image=true");
  await page.getByRole("button", { name: "OK", exact: true }).click();
  await page.getByRole("tab", { name: /images/i }).click();
  await page.getByRole("tab", { name: /table/i }).click();
  await expect(page).toHaveURL(/has_image=true/);
});

test("search combines the map with table previews and image view", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/search?q=quartz");
  await page.getByRole("button", { name: "OK", exact: true }).click();
  await expect(page.getByRole("tab")).toHaveCount(2);
  const map = page.getByRole("region", { name: "Map", exact: true });
  await expect(map.locator("#search-map canvas")).toBeVisible();
  const table = page.getByRole("tabpanel", { name: /table/i });
  await table
    .getByRole("button", { name: "Open gallery: DEMO-1", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toContainText("Image gallery");
  await expect(page).not.toHaveURL(/has_image=/);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(table).toBeVisible();
  await page.getByRole("tab", { name: /images/i }).click();
  await expect(map.locator("#search-map canvas")).toBeVisible();
  await map.getByRole("button", { name: "Hide map", exact: true }).click();
  await expect(map.locator("#search-map canvas")).not.toBeVisible();
  await page.getByRole("tab", { name: /table/i }).click();
  await expect(page).not.toHaveURL(/has_image=/);
  await page.setViewportSize({ width: 390, height: 844 });
  await map.getByRole("button", { name: "Show map", exact: true }).click();
  await expect(map.locator("#search-map canvas")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(errors).toEqual([]);
});

test("country view shows the filtered count for a selected polygon", async ({ page }) => {
  // A full-tile polygon makes the click independent of viewport size.
  const tile = vtpbf.fromGeojsonVt({
    countries: { features: [{
      type: 3, tags: { name: "Estonia", count: 75 },
      geometry: [[[0, 0], [4096, 0], [4096, 4096], [0, 4096], [0, 0]]],
    }] },
  }, { version: 2, extent: 4096 });
  await page.route("**/map/countries?**", route => {
    expect(route.request().postDataJSON()).toEqual({ q: "quartz" });
    return route.fulfill({ contentType: "application/vnd.mapbox-vector-tile", body: Buffer.from(tile) });
  });
  await page.goto("/search?q=quartz");
  await page.getByRole("button", { name: "OK", exact: true }).click();
  const map = page.getByRole("region", { name: "Map", exact: true });
  await map.getByRole("combobox").click();
  await page.getByRole("option", { name: "Countries" }).click();
  await expect(async () => {
    await map.locator("canvas").click();
    await expect(map.locator(".maplibregl-popup")).toContainText("Estonia: 75 specimens", { timeout: 800 });
  }).toPass({ timeout: 8000 });
});

async function loadMapPoint(page: Page, locale: string, count = 1) {
  // Zoom with the keyboard around the initial map center.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/map/coordinates", route => route.fulfill({ json: {
    type: "FeatureCollection",
    features: [{
      type: "Feature", geometry: { type: "Point", coordinates: [0, 50] }, properties: { count },
    }],
  } }));
  await page.route(searchEndpoint, route => {
    const body = route.request().postDataJSON();
    if (!body.query?.bool?.filter?.some((clause: { term?: { latitude: number } }) => clause.term?.latitude === 50))
      return route.fallback();
    expect(body.query.bool.filter).toContainEqual({ term: { longitude: 0 } });
    const hits = Array.from({ length: Math.min(body.size, count - body.from) }, (_, index) => ({
      _source: { ...specimen, geocase_id: `demo:${body.from + index + 1}` },
    }));
    return route.fulfill({ json: { hits: { total: { value: count }, hits } } });
  });

  await page.goto(`${locale}/search?q=quartz`);
  await page.getByRole("button", { name: "OK", exact: true }).click();
  const canvas = page.locator("#search-map canvas");
  await canvas.scrollIntoViewIfNeeded();
  await canvas.focus();
  await expect(async () => {
    await canvas.press("Shift+Equal");
    await expect(page.locator("#search-map + details")).toBeVisible({ timeout: 450 });
  }).toPass({ timeout: 12000, intervals: [100] });
  return canvas;
}

async function clickMapPoint(page: Page, locale: string, count = 1) {
  const canvas = await loadMapPoint(page, locale, count);
  const popup = page.locator("#search-map .maplibregl-popup");
  await expect(async () => {
    await canvas.click();
    await expect(popup).toContainText("Tallinn", { timeout: 1000 });
  }).toPass({ timeout: 8000 });
  return popup;
}

for (const locale of ["", "/ee"]) {
  test(`map marker opens the specimen detail in ${locale || "English"}`, async ({ page }) => {
    const popup = await clickMapPoint(page, locale);
    await popup.getByRole("link", { name: /demo:1/ }).click();
    await expect(page).toHaveURL(new RegExp(`${locale}/specimen/demo`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Quartz");
  });
}

test("shared coordinate marker opens a paginated record picker", async ({ page }) => {
  const popup = await clickMapPoint(page, "/ee", 6);
  await expect(popup.getByRole("link")).toHaveCount(5);
  const next = popup.getByRole("button", { name: "Järgmine lehekülg" });
  await next.click();
  await expect(popup.getByRole("link")).toHaveCount(1);
  await expect(next).toBeDisabled();
  await popup.getByRole("link", { name: /demo:6/ }).click();
  await expect(page).toHaveURL(/\/ee\/specimen\/demo(?::|%3A)6/);
});

for (const width of [390, 768]) {
  test(`search filters are keyboard selectable in the ${width}px drawer`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/search");
    await page.getByRole("button", { name: "OK", exact: true }).click();
    await page
      .getByRole("button", { name: "Search & filters", exact: true })
      .click();
    const drawer = page.getByRole("dialog");
    await expect(drawer).toBeVisible();
    await drawer
      .getByRole("textbox", { name: "Name", exact: true })
      .fill("Quartz");
    await expect(page).toHaveURL(/fullscientificname=Quartz/);
    await drawer.getByRole("checkbox", { name: /Estonia/ }).press("Space");
    await expect(page).toHaveURL(/country=/);
    await expect(
      drawer.getByRole("checkbox", { name: /Estonia/ }),
    ).toBeChecked();
    await drawer
      .getByRole("button", { name: "Reset search", exact: true })
      .click();
    await expect(page).not.toHaveURL(/fullscientificname|country=/);
    await page.keyboard.press("Escape");
    await expect(drawer).not.toBeVisible();

    await page.getByRole("button", { name: "Search & filters", exact: true }).click();
    await drawer.getByRole("combobox", { name: "Age unit", exact: true }).press("Enter");
    await expect(page.getByRole("option", { name: "Million years (My)", exact: true })).toBeFocused();
    await page.keyboard.press("End");
    await expect(page.getByRole("option", { name: "Years", exact: true })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/age_unit=years/);
  });
}

test("material subtype and age filters survive reload and appear in specimen details", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 1000 });
  await page.goto("/search?kindofunit=%22Pollen%22&age_min=400&age_max=450");
  await page.getByRole("button", { name: "OK", exact: true }).click();
  await page.getByRole("button", { name: "Search & filters", exact: true }).click();
  const drawer = page.getByRole("dialog");
  await expect(
    drawer.getByRole("button", { name: "Material type", exact: true }),
  ).toBeVisible();
  await expect(
    drawer.getByRole("button", { name: "Material subtype", exact: true }),
  ).toBeVisible();
  await expect(
    drawer.getByRole("checkbox", { name: "Pollen (75)" }),
  ).toBeChecked();
  await expect(
    drawer.getByRole("spinbutton", { name: "Minimum age" }),
  ).toHaveValue("400");
  await expect(
    drawer.getByRole("spinbutton", { name: "Maximum age" }),
  ).toHaveValue("450");
  await expect(
    drawer.getByRole("button", { name: "Provider country", exact: true }),
  ).toBeVisible();
  await expect(
    drawer.getByRole("combobox", { name: "Matching mode for Name" }),
  ).not.toBeVisible();
  await page.reload();
  await expect(page).toHaveURL(/age_min=400/);
  await page.getByRole("link", { name: "DEMO-1" }).click();
  await expect(page.getByText("400 – 450 My", { exact: true })).toBeVisible();
  await expect(page.getByText("Pollen", { exact: true })).toBeVisible();
});

test("institution gallery falls back to thumbnails and links to specimens", async ({
  page,
}) => {
  // This deployment serves the SPA at unrecognised API paths; the page must use /api.
  await page.route("**/api/institution/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><html></html>",
    }),
  );
  await page.route("**/api?**", (route) => {
    const url = new URL(route.request().url());
    if (
      !url.searchParams
        .getAll("fq")
        .some((fq) => fq.includes("https://source.test/taltech"))
    )
      return route.fallback();
    return route.fulfill({
      json: {
        response: {
          numFound: 123,
          docs:
            url.searchParams.get("rows") === "0"
              ? []
              : [
                  {
                    geocase_id: "demo:1",
                    images: ["https://example.org/original.jpg"],
                    fullscientificname: "Quartz",
                    image_license: "CC BY 4.0",
                  },
                ],
        },
        facet_counts: {
          facet_fields: { country: ["Estonia", 123], datasetowner: ["Department of Geology, TalTech", 123] },
          facet_pivot: {
            "latitude,longitude": [
              { value: 59.2, pivot: [{ value: 24.3, count: 2 }] },
            ],
          },
        },
      },
    });
  });
  await page.route("https://example.org/original.jpg", (route) =>
    route.fulfill({ status: 404, body: "" }),
  );
  await page.goto("/institution/tallinn-university-of-technology");
  await page.getByRole("button", { name: "OK", exact: true }).click();
  const image = page.getByRole("img", { name: "Quartz", exact: true });
  await image.scrollIntoViewIfNeeded();
  await expect(image).toBeVisible();
  await expect(image).toHaveAttribute(
    "src",
    "https://geocase.eu/thumbnails/https%3A%2F%2Fexample.org%2Foriginal.jpg",
  );
  await expect
    .poll(() =>
      image.evaluate((element: HTMLImageElement) => element.naturalWidth),
    )
    .toBeGreaterThan(0);
  await expect(
    page.locator('.leaflet-container[role="region"]'),
  ).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: "Institution location: TalTech",
      exact: true,
    }),
  ).toBeVisible();
  const link = page.getByRole("link", {
    name: "Explore the collection",
    exact: true,
  });
  expect(
    new URL(
      await link.getAttribute("href"),
      "http://localhost",
    ).searchParams.get("datasourceurl__equals"),
  ).toBe("https://source.test/taltech");
  await image.click();
  await expect(page).toHaveURL(/specimen\/demo/);
});

test("institution location remains available without collection data", async ({
  page,
}) => {
  await page.goto("/institution/cetaf");
  await page.getByRole("button", { name: "OK", exact: true }).click();
  await expect(
    page.getByRole("button", {
      name: "Institution location: Consortium of European Taxonomic Facilities",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByText(
      "Collection data is not available for this institution’s catalog datasets.",
      { exact: true },
    ),
  ).toBeVisible();
});

test("institution country circles render after delayed data and open filtered search", async ({
  page,
}) => {
  let releaseData: () => void = () => {};
  const dataReady = new Promise<void>((resolve) => {
    releaseData = resolve;
  });
  await page.route("**/api/institution/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><html></html>",
    }),
  );
  await page.route("**/api?**", async (route) => {
    const url = new URL(route.request().url());
    if (
      !url.searchParams
        .getAll("fq")
        .some((fq) => fq.includes("https://source.test/taltech"))
    )
      return route.fallback();
    await dataReady;
    await route.fulfill({
      json: {
        response: {
          numFound: url.searchParams.getAll("fq").includes("images:*") ? 0 : 3,
          docs: [],
        },
        facet_counts: {
          facet_fields: { country: ["Estonia", 2, "Finland", 1], datasetowner: ["Department of Geology, TalTech", 3] },
          facet_pivot: { "latitude,longitude": [] },
        },
      },
    });
  });
  await page.route("https://services.arcgisonline.com/**", (route) =>
    route.abort(),
  );
  await page.goto("/institution/tallinn-university-of-technology");
  await page.getByRole("button", { name: "OK", exact: true }).click();
  const map = page.locator('.leaflet-container[role="region"]');
  const homeMarker = map.getByRole("button", { name: "Institution location: TalTech", exact: true });
  await expect(homeMarker).toBeVisible();
  await expect(map.locator(".map-country-count")).toHaveCount(0);
  releaseData();
  await expect(map.getByTitle("Finland: 1", { exact: true })).toHaveText("1");
  await expect(map.locator(".map-country-count")).toHaveCount(2);
  const expectCenteredCounts = async () => {
    const offsets = await map.locator(".map-country-count").evaluateAll((markers) => markers.map((marker) => {
      const circle = marker.getBoundingClientRect();
      const text = marker.querySelector("span")!.getBoundingClientRect();
      return Math.max(Math.abs(circle.x + circle.width / 2 - text.x - text.width / 2), Math.abs(circle.y + circle.height / 2 - text.y - text.height / 2));
    }));
    for (const offset of offsets) expect(offset).toBeLessThan(1);
  };
  await expectCenteredCounts();
  await expect(
    page.getByText(
      "This institution has specimens in GeoCASE, but their locality coordinates are missing, so they cannot be shown on the map.",
    ),
  ).toBeHidden();
  const estoniaMarker = map.getByTitle("Estonia: 2", { exact: true });
  await expect(estoniaMarker).toHaveText("2");
  await homeMarker.click({ trial: true });
  await estoniaMarker.click({ trial: true });
  await map.getByRole("button", { name: "Zoom in", exact: true }).click();
  await homeMarker.click({ trial: true });
  await expectCenteredCounts();
  await estoniaMarker.click();
  await expect(page).toHaveURL(url => url.pathname === "/search");
  const searchUrl = new URL(page.url());
  expect(searchUrl.searchParams.get("datasourceurl__equals")).toBe("https://source.test/taltech");
  expect(searchUrl.searchParams.get("datasetowner")).toBe('"Department of Geology, TalTech"');
  expect(searchUrl.searchParams.has("q")).toBe(false);
  expect(searchUrl.searchParams.get("country")).toBe('"Estonia"');
  const chips = page.getByRole("region", { name: "Active filters" }).getByRole("listitem");
  await expect(chips).toContainText(["Estonia", "Department of Geology, TalTech"]);
});

test("submitted quick search and name filters survive reload together", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 1000 });
  await page.goto("/search");
  await page.getByRole("button", { name: "OK", exact: true }).click();
  await page.getByRole("button", { name: "Search & filters", exact: true }).click();
  const drawer = page.getByRole("dialog");
  const quick = drawer.getByRole("textbox", {
    name: "Quick search...",
    exact: true,
  });
  const name = drawer.getByRole("textbox", { name: "Name", exact: true });
  await quick.pressSequentially("fossil", { delay: 30 });
  await expect(page).toHaveURL(/q=fossil/);
  await name.pressSequentially("Quartz", { delay: 70 });
  await expect(name).toHaveValue("Quartz");
  await expect(quick).toHaveValue("fossil");
  await expect
    .poll(() =>
      new URL(page.url()).searchParams.get("fullscientificname"),
    )
    .toBe("Quartz");
  await expect
    .poll(() => new URL(page.url()).searchParams.get("q"))
    .toBe("fossil");
  await page.reload();
  await page.getByRole("button", { name: "Search & filters", exact: true }).click();
  await expect(name).toHaveValue("Quartz");
  await expect(quick).toHaveValue("fossil");
});

test("image-only checkbox updates the URL and clearing it exits the image gallery", async ({
  page,
}) => {
  await mockSearchRows(page, () => ({
    total: 2,
    docs: [specimen, { ...specimen, id: "2", geocase_id: "no-image", unitid: "NO-IMAGE", has_image: false, images: [] }],
  }));
  await page.setViewportSize({ width: 390, height: 1000 });
  await page.goto("/search");
  await page.getByRole("button", { name: "OK", exact: true }).click();
  await expect(page.locator("#table")).toContainText("NO-IMAGE");
  await page.getByRole("button", { name: "Search & filters", exact: true }).click();
  const drawer = page.getByRole("dialog");
  await drawer.getByRole("textbox", { name: "Quick search...", exact: true }).fill("quartz");
  await expect(page).toHaveURL(/q=quartz/);
  const checkbox = drawer.getByRole("checkbox", {
    name: "Show only records with images",
    exact: true,
  });
  await checkbox.press("Space");
  await expect(page).toHaveURL(/has_image=true/);
  await expect(checkbox).toBeChecked();
  await checkbox.press("Space");
  await expect(checkbox).not.toBeChecked();
  await expect(page).not.toHaveURL(/has_image=/);
  await expect(page.locator("#table")).toContainText("NO-IMAGE");
  await page.keyboard.press("Escape");
  await page.getByRole("tab", { name: /images/i }).click();
  await expect(page).toHaveURL(/has_image=true/);
  const gallery = page.getByRole("tabpanel", { name: /images/i });
  await expect(gallery.getByRole("button", { name: /^Open gallery:/i })).toHaveCount(1);
  await expect(gallery.getByRole("button", { name: "Open gallery: DEMO-1" })).toBeVisible();
  await page.getByRole("button", { name: "Search & filters", exact: true }).click();
  await expect(checkbox).toBeChecked();
  await checkbox.press("Space");
  await expect(checkbox).not.toBeChecked();
  await expect(page).not.toHaveURL(/has_image=/);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("tab", { name: /table/i })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(page.locator("#table")).toContainText("NO-IMAGE");
  await expect(
    page.getByText(/This view applies the .* filter\./),
  ).toHaveCount(0);
  expect(new URL(page.url()).searchParams.get("q")).toBe("quartz");
  await page.getByRole("button", { name: "Search & filters", exact: true }).click();
  await checkbox.press("Space");
  await expect(page).toHaveURL(/has_image=true/);
});

for (const entry of ["search", "specimen"]) {
  test(`original images support zoom and pan from ${entry}`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    if (entry === "specimen")
      await page.setViewportSize({ width: 390, height: 844 });
    await page.route(/https:\/\/example.org\/(quartz|other)\.jpg/, (route) =>
      route.fulfill({
        contentType: "image/svg+xml",
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1200"><rect width="1600" height="1200" fill="purple"/><circle cx="800" cy="600" r="300" fill="white"/></svg>',
      }),
    );
    const gallerySpecimen = {
      ...specimen,
      image_author: "GeoCASe photographer",
      image_license: "CC BY 4.0",
      image_date: "2024-03-12",
      relatedResource: "https://example.org/source-record",
      collectorname: "Example collector",
      images: [
        "https://example.org/quartz.jpg",
        "https://example.org/other.jpg",
      ],
    };
    await mockSearchRows(page, () => ({ total: 1, docs: [gallerySpecimen] }));
    await page.route("**/api?**", (route) => {
      const query = new URL(route.request().url()).searchParams.get("q");
      if (!query?.startsWith("geocase_id:")) return route.fallback();
      return route.fulfill({ json: { response: { numFound: 1, docs: [gallerySpecimen] } } });
    });
    await page.goto(entry === "search" ? "/search?q=quartz" : "/specimen/demo");
    await page.getByRole("button", { name: "OK", exact: true }).click();
    if (entry === "search") {
      await page.getByRole("tab", { name: /images/i }).click();
      await page
        .getByRole("button", { name: /^open gallery:/i })
        .first()
        .click();
    } else {
      await page
        .getByRole("button", { name: "Zoom image", exact: true })
        .click();
    }
    const gallery = page.getByRole("dialog");
    const viewer = gallery.getByRole("region", {
      name: "Zoomable image",
      exact: true,
    });
    const image = viewer.locator("img");
    const information = gallery.getByRole("region", {
      name: "Image information",
      exact: true,
    });
    await expect(
      information.getByText("GeoCASe photographer", { exact: true }),
    ).toBeVisible();
    await expect(
      information.locator(":scope > dl").getByText("CC BY 4.0", { exact: true }),
    ).toBeVisible();
    await expect(
      information.getByText("2024-03-12", { exact: true }),
    ).toBeHidden();
    await information.getByText("More information", { exact: true }).click();
    await expect(
      information.getByText("2024-03-12", { exact: true }),
    ).toBeVisible();
    await expect(
      information.getByText("Test Museum", { exact: true }),
    ).toBeVisible();
    await expect(
      information.getByText("Tallinn", { exact: true }),
    ).toBeVisible();
    const actions = gallery.getByRole("navigation", { name: "Image links" });
    await expect(
      actions.getByRole("link", { name: "Source record" }),
    ).toHaveAttribute("href", "https://example.org/source-record");
    await expect(
      actions.getByRole("link", { name: "Link to image" }),
    ).toHaveAttribute("href", "https://example.org/quartz.jpg");
    expect((await actions.boundingBox())!.y).toBeLessThan(
      (await viewer.boundingBox())!.y,
    );
    expect(
      await gallery.evaluate(
        (element) => element.scrollWidth <= element.clientWidth,
      ),
    ).toBe(true);
    await information.getByText("More information", { exact: true }).click();
    await expect(
      information.getByText("2024-03-12", { exact: true }),
    ).toBeHidden();
    await gallery.screenshot({ path: test.info().outputPath("gallery.png") });

    await expect(
      gallery.getByRole("button", { name: "Zoom in", exact: true }),
    ).toBeEnabled();
    await expect(image).toHaveAttribute(
      "src",
      "https://example.org/quartz.jpg",
    );
    const initial = await image.evaluate(
      (element) => element.getBoundingClientRect().width,
    );
    await gallery.getByRole("button", { name: "Zoom in", exact: true }).click();
    await expect
      .poll(() =>
        image.evaluate((element) => element.getBoundingClientRect().width),
      )
      .toBeGreaterThan(initial * 1.4);
    await gallery
      .getByRole("button", { name: "Original size", exact: true })
      .click();
    await expect
      .poll(() =>
        image.evaluate((element) => element.getBoundingClientRect().width),
      )
      .toBeCloseTo(1600, 0);
    const before = await image.evaluate(
      (element) => element.getBoundingClientRect().x,
    );
    const box = await viewer.boundingBox();
    await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
    await page.mouse.down();
    await page.mouse.move(
      box!.x + box!.width / 2 + 40,
      box!.y + box!.height / 2 + 30,
      { steps: 4 },
    );
    await page.mouse.up();
    await expect
      .poll(() =>
        image.evaluate((element) => element.getBoundingClientRect().x),
      )
      .toBeGreaterThan(before);
    await gallery
      .getByRole("button", { name: "Fit to screen", exact: true })
      .click();
    await expect
      .poll(() =>
        image.evaluate((element) => element.getBoundingClientRect().width),
      )
      .toBeCloseTo(initial, 0);
    await expect(
      gallery.getByRole("button", { name: "Zoom out", exact: true }),
    ).toBeDisabled();
    await gallery.getByRole("button", { name: "Zoom in", exact: true }).click();
    await gallery
      .getByRole("button", { name: "Next image", exact: true })
      .click();
    await expect(image).toHaveAttribute("src", "https://example.org/other.jpg");
    await expect(
      gallery.getByRole("button", { name: "Zoom out", exact: true }),
    ).toBeDisabled();
    await page.keyboard.press("Escape");
    await expect(gallery).not.toBeVisible();
    expect(errors).toEqual([]);
  });
}

for (const [locale, title] of [
  ["", "Explore beyond GeoCASe."],
  ["/ee", "Avasta enamat kui GeoCASe."],
  ["/de", "Über GeoCASe hinaus entdecken."],
]) {
  test(`resource page has unique links and responsive localized content ${locale || "English"}`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${locale}/links`);
    await page.getByRole("button", { name: "OK", exact: true }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: title, exact: true }),
    ).toBeVisible();
    const cards = page.locator("article .resource-card");
    await expect(cards).toHaveCount(16);
    const hrefs = await cards.evaluateAll((links) =>
      links.map((link) => link.getAttribute("href")),
    );
    expect(new Set(hrefs).size).toBe(16);
    expect(hrefs).toContain("https://www.gbif.org/");
    expect(hrefs).toContain("https://api.geocase.eu/");
    expect(hrefs).toContain("https://github.com/geocollections/geocase-ui");
    for (const card of await cards.all()) {
      await expect(card).toHaveAttribute("target", "_blank");
      await expect(card).toHaveAttribute("rel", "noopener noreferrer");
    }
    await page.locator('article nav a[href="#standards"]').click();
    await expect(page).toHaveURL(/#standards$/);
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    }
    if (!locale)
      await page.screenshot({
        path: "test-results/links-desktop.png",
        fullPage: true,
      });
    expect(errors).toEqual([]);
  });
}

for (const width of [1100, 1440, 1920]) {
  test(`table columns stay aligned between image and imageless pages at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await mockSearchRows(page, ({ from }) => ({
      total: 75,
      docs: [from ? { ...specimen, unitid: "NO-IMAGE", images: [], has_image: false } : specimen],
    }));
    await page.goto("/search?q=quartz");
    await page.getByRole("button", { name: "OK", exact: true }).click();
    const table = page.locator("#table");
    await expect(table.getByRole("columnheader", { name: "Images", exact: true })).toBeVisible();
    const positions = () => table.locator("thead th").evaluateAll((cells) => cells.map((cell) => ({ x: cell.getBoundingClientRect().x, width: cell.getBoundingClientRect().width })));
    const initial = await positions();
    const rowHeight = () => table.locator("tbody tr").first().evaluate(row => row.getBoundingClientRect().height);
    const imageRowHeight = await rowHeight();
    await page.getByRole("button", { name: "Next Page", exact: true }).first().click();
    await expect(table).toContainText("NO-IMAGE");
    expect(await rowHeight()).toBe(imageRowHeight);
    await expect(table.getByRole("columnheader", { name: "Images", exact: true })).toBeVisible();
    expect(await positions()).toEqual(initial);
    await page.getByRole("button", { name: "Previous Page", exact: true }).first().click();
    await expect(table).toContainText("DEMO-1");
    await expect(table.getByRole("columnheader", { name: "Images", exact: true })).toBeVisible();
    expect(await positions()).toEqual(initial);
  });
}

for (const [locale, skip] of [["", "Skip to main content"], ["/ee", "Liigu põhisisu juurde"], ["/de", "Zum Hauptinhalt springen"]]) {
  test(`keyboard skip link reaches main content in ${locale || "English"}`, async ({ page }) => {
    await page.goto(`${locale}/search?q=quartz`);
    await expect(page.locator(".skip-link")).toBeAttached();
    await page.keyboard.press("Tab");
    await expect(page.locator(".skip-link")).toBeFocused();
    await expect(page.getByRole("link", { name: skip, exact: true })).toBeInViewport();
    await page.keyboard.press("Enter");
    await expect(page.locator("#main-content")).toBeFocused();
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => document.querySelector("#main-content")?.contains(document.activeElement))).toBe(true);
  });
}

test("keyboard search and gallery close restore focus", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "OK", exact: true }).click();
  const search = page.getByRole("search").getByRole("textbox");
  await search.focus();
  await search.fill("quartz");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/q=quartz/);
  const trigger = page.locator("#table").getByRole("button", { name: "Open gallery: DEMO-1", exact: true });
  await trigger.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press("Tab");
    expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
});

test("map location list opens popup by keyboard and Escape returns focus", async ({ page }) => {
  await loadMapPoint(page, "/ee");
  const summary = page.locator("summary").filter({ hasText: "Kaardi asukohad" });
  await summary.press("Enter");
  const location = page.getByRole("button", { name: /Ava asukoht:.*50, 0/ });
  await location.press("Enter");
  const popup = page.locator("#search-map .maplibregl-popup");
  await expect(popup).toBeFocused();
  await expect(popup.getByRole("button", { name: "Sulge hüpikaken" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(popup).not.toBeVisible();
  await expect(location).toBeFocused();
  await location.press("Space");
  await expect(popup).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(location).toBeFocused();
});

for (const width of [390, 1440]) {
  test(`detail handles long names, references and missing values at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    const longTitle = "VeryLongScientificName".repeat(12);
    const aliases = Array.from({ length: 12 }, (_, index) => `Alternative determination ${index + 1}`);
    await page.route("**/api?**", (route) => {
      const url = new URL(route.request().url());
      if (!url.searchParams.get("q")?.startsWith("geocase_id:")) return route.fallback();
      return route.fulfill({ json: { response: { numFound: 1, docs: [{
        ...specimen, fullscientificname: longTitle,
        names: [longTitle, "", null, "  ", ...aliases, aliases[0]],
        images: ["", null, "  "], country: "  ", locality: [], datasetowner: "  ",
        latitude: 0, longitude: 25,
        reference: Array.from({ length: 5 }, (_, index) => `Citation ${index + 1}: https://example.org/${"very-long-path".repeat(50)}`),
      }] } } });
    });
    await page.goto("/specimen/demo:1");
    await page.getByRole("button", { name: "OK", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(longTitle);
    const names = page.getByRole("heading", { name: /^Other identifications:/ });
    await expect(names).toContainText(aliases[2]);
    await expect(names).not.toContainText(aliases[3]);
    const namesId = await names.getAttribute("id");
    await page.locator(`[aria-controls="${namesId}"]`).click();
    await expect(names).toContainText(aliases[11]);
    await expect(page.locator(".v-carousel")).toHaveCount(0);
    await expect(page.locator(".detail-map")).toBeVisible();
    await expect(page.locator("table tr").filter({ has: page.getByRole("rowheader", { name: "Country", exact: true }) })).toHaveCount(0);
    const references = page.getByRole("row").filter({ has: page.getByRole("rowheader", { name: "Reference", exact: true }) });
    await expect(references.locator("li")).toHaveCount(3);
    const referencesId = await references.locator("ul").getAttribute("id");
    await references.locator(`[aria-controls="${referencesId}"]`).click();
    await expect(references.locator("li")).toHaveCount(5);
    await references.locator("li").first().getByRole("button", { name: "Show more", exact: true }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const emptyRows = await page.locator("table tr").evaluateAll((rows) => rows.filter((row) => !row.querySelector("td")?.textContent?.trim()).length);
    expect(emptyRows).toBe(0);
  });
}

for (const width of [390, 768, 1024, 1440]) {
  test(`search filters have a visible labelled entry point at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/search?q=quartz');
    await page.getByRole("button", { name: "OK", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("75");
    const rail = page.locator("#search-filters-toggle");
    const chips = page.getByRole("region", { name: "Active filters" }).getByRole("listitem");
    await expect(rail).toBeVisible();
    await expect(rail).toHaveAttribute("aria-controls", "search-filters-panel");
    await expect(chips).toHaveText(["quartz"]);
    const expectCollapsedRail = async () => {
      await expect(rail).toHaveAttribute("aria-expanded", "false");
      await expect(rail).toHaveAccessibleName("Search & filters");
      await expect(rail).toHaveText("Search & filters");
    };
    if (width < 960) {
      await expectCollapsedRail();
      await rail.click();
      const dialog = page.getByRole("dialog", { name: "Search filters", exact: true });
      await expect(dialog).toBeVisible();
      const closeRail = dialog.getByRole("button", { name: "Hide filters", exact: true });
      await expect(closeRail).toHaveAttribute("aria-expanded", "true");
      const country = dialog.getByRole("checkbox", { name: /Estonia/ });
      await country.press("Space");
      await expect(country).toBeChecked();
      await dialog.getByRole("button", { name: "Show results (75)", exact: true }).click();
      await expect(dialog).toBeHidden();
      await expect(rail).toBeFocused();
      await expect(chips).toHaveText(["quartz", "Estonia"]);
      await rail.press("Enter");
      await expect(country).toBeChecked();
      await closeRail.click();
      await expect(dialog).toBeHidden();
      await expect(rail).toBeFocused();
      await rail.press("Enter");
      await expect(closeRail).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(rail).toBeFocused();
      await expectCollapsedRail();
    } else {
      const panel = page.getByRole("complementary", { name: "Search filters", exact: true });
      await expect(panel).toBeVisible();
      await expect(rail).toHaveAccessibleName("Hide filters");
      await expect(rail).toHaveAttribute("aria-expanded", "true");
      const country = panel.getByRole("checkbox", { name: /Estonia/ });
      await country.press("Space");
      await expect(chips).toHaveText(["quartz", "Estonia"]);
      await rail.click();
      await expect(panel).toBeHidden();
      await expectCollapsedRail();
      await expect(rail).toBeFocused();
      await rail.press("Enter");
      await expect(panel).toBeVisible();
      await expect(rail).toHaveAttribute("aria-expanded", "true");
      await expect(country).toBeChecked();
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: test.info().outputPath("search-filter-entry.png"), fullPage: true });
  });
}

for (const width of [390, 1440]) {
  for (const [prefix, heading, searchLabel] of [["", "Page not found", "Search collections"], ["/ee", "Lehte ei leitud", "Ava otsing"], ["/de", "Seite nicht gefunden", "Sammlungen durchsuchen"]]) {
    test(`branded 404 page recovers to search in ${prefix || "English"} at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto(`${prefix}/this-page-does-not-exist`);
      await expect(page.getByRole("heading", { level: 1, name: heading, exact: true })).toBeVisible();
      await expect(page).toHaveURL(new RegExp(`${prefix}/this-page-does-not-exist$`));
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.screenshot({ path: test.info().outputPath("error-page.png"), fullPage: true });
      await page.getByRole("main").getByRole("link", { name: searchLabel, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`${prefix}/search(?:\\?|$)`));
      await expect(page.getByRole("heading", { level: 1 })).toContainText("75");
    });
  }
}

test("branded server error offers retry without exposing internal details", async ({ page }) => {
  await page.goto("/ee/search?q=quartz");
  await page.getByRole("button", { name: "OK", exact: true }).click();
  await page.evaluate(() => {
    const root = document.getElementById("__nuxt") as HTMLElement & { __vue_app__: { $nuxt: { payload: { error: unknown } } } };
    const app = root.__vue_app__.$nuxt;
    app.payload.error = { statusCode: 500, message: "Sensitive internal stack details", fatal: true };
  });
  await expect(page.getByRole("heading", { level: 1, name: "Midagi läks valesti" })).toBeVisible();
  await expect(page.getByText("Sensitive internal stack details", { exact: false })).toHaveCount(0);
  await page.getByRole("button", { name: "Proovi uuesti", exact: true }).click();
  await expect(page).toHaveURL(/\/ee\/search\?q=quartz/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("75");
});


test("institution related datasets use catalog institution relationships", async ({ page }) => {
  await page.goto("/institution/tallinn-university-of-technology");
  const section = page.locator('section[aria-labelledby="institution-datasets-title"]');
  const dataset = section.getByRole("link", { name: "TalTech geological collections", exact: true });
  await expect(dataset).toBeVisible();
  await expect(dataset).toHaveAttribute("href", "/dataset/8fa26a2c-c99d-11f1-a7eb-269714084253");
  await expect(section.getByRole("link", { name: "Other institution dataset" })).toHaveCount(0);
  await expect(section.locator("h2")).toContainText("(1)");
});


test("dataset search survives reload and clearing preserves unrelated query parameters", async ({ page }) => {
  await page.goto("/dataset?q=TalTech&view=cards");
  const input = page.getByRole("searchbox", { name: "Search datasets", exact: true });
  await expect(input).toHaveValue("TalTech");
  await expect(page.getByRole("heading", { name: "TalTech geological collections", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Other institution dataset", exact: true })).toHaveCount(0);
  await page.reload();
  await expect(input).toHaveValue("TalTech");
  await page.getByRole("button", { name: "Clear search", exact: true }).click();
  await expect(input).toHaveValue("");
  await expect(page).toHaveURL(/view=cards/);
  expect(new URL(page.url()).searchParams.has("q")).toBe(false);
  await expect(page.getByRole("heading", { name: "Other institution dataset", exact: true })).toBeVisible();
});

test("former institution links explain catalog removal and link to the directory", async ({ page }) => {
  await page.goto("/institution/meise-botanic-garden");
  await expect(page.getByRole("heading", { name: "Meise Botanic Garden", exact: true })).toBeVisible();
  await expect(page.getByText("This institution is not currently listed in the institution catalog.", { exact: false })).toBeVisible();
  await expect(page.getByRole("link", { name: "All institutions", exact: true })).toHaveAttribute("href", "/institution");
});


test("the single Stratigraphy column lists semicolon-separated terms", async ({ page }) => {
  await mockSearchRows(page, () => ({
    total: 1,
    docs: [{
      ...specimen,
      stratigraphy: "Ordovician",
      stratigraphytext: "Description",
      stratigraphytexts: "Descriptions",
      stratigraphies: "Ordovician;  ; Silurian;Devonian",
    }],
  }));
  await page.goto("/search");
  await page.getByRole("button", { name: "OK", exact: true }).click();
  await page.getByRole("button", { name: "Columns", exact: true }).click();
  const option = page.getByRole("menuitemcheckbox", { name: /stratigraphy/i });
  await expect(option).toHaveCount(1);
  await expect(option).toHaveAccessibleName("Stratigraphy");
  await option.click();
  await page.keyboard.press("Escape");
  const table = page.locator("#table");
  await expect(table.getByRole("columnheader", { name: "Stratigraphy", exact: true })).toBeVisible();
  await expect(table.getByRole("listitem")).toHaveText(["Ordovician", "Silurian", "Devonian"]);
});

test("table headers persist OpenSearch sorting across pagination and reload", async ({ page }) => {
  const requests: { from: number; sort?: Record<string, string>[] }[] = [];
  await page.route(searchEndpoint, route => {
    const body = route.request().postDataJSON();
    if (body.track_total_hits) requests.push(body);
    return route.fallback();
  });
  await page.goto('/search?q=quartz&country="Estonia"&page=2');
  await page.getByRole("button", { name: "OK", exact: true }).click();
  const name = page.locator("#table thead").getByRole("button", { name: "Name", exact: true });
  const ascending = [{ "fullscientificname.keyword": "asc" }, { "id.keyword": "asc" }];
  const descending = [{ "fullscientificname.keyword": "desc" }, { "id.keyword": "asc" }];
  await name.click();
  await expect.poll(() => requests.at(-1)).toMatchObject({ from: 0, sort: ascending });
  const params = new URL(page.url()).searchParams;
  expect(params.get("sort_by")).toBe("fullscientificname");
  expect(params.get("sort_desc")).toBe("false");
  expect(params.get("page")).toBe("1");
  expect(params.get("country")).toBe('"Estonia"');
  await expect(name).toHaveAttribute("aria-description", "Ascending order");
  await name.press("Enter");
  await expect.poll(() => requests.at(-1)?.sort).toEqual(descending);
  await expect(page).toHaveURL(/sort_desc=true/);
  await page.locator(".table-top").getByRole("button", { name: "Next Page" }).click();
  await expect.poll(() => requests.at(-1)).toMatchObject({ from: 25, sort: descending });
  requests.length = 0;
  await page.reload();
  await expect.poll(() => requests.at(-1)).toMatchObject({ from: 25, sort: descending });
  await expect(name).toHaveAttribute("aria-pressed", "true");
  await name.click();
  await expect(page).not.toHaveURL(/sort_by=|sort_desc=/);
  await expect.poll(() => requests.at(-1)?.sort).toBeUndefined();
  await expect(name).toHaveAttribute("aria-pressed", "false");
});

test("mobile sorting preserves filters, resets pagination and returns to default order", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/search?q=quartz&country="Estonia"&page=2');
  await page.getByRole("button", { name: "OK", exact: true }).click();
  const sort = page.locator("#table thead").getByRole("button", { name: "Object ID", exact: true });
  await sort.click();
  await expect(page).toHaveURL(/sort_by=unitid/);
  let query = new URL(page.url()).searchParams;
  expect(query.get("page")).toBe("1");
  expect(query.get("q")).toBe("quartz");
  expect(query.get("country")).toBe('"Estonia"');
  await sort.click();
  await expect(page).toHaveURL(/sort_desc=true/);
  await expect(sort).toContainText("Object ID");
  await expect(sort).toHaveAttribute("aria-description", "Descending order");
  await sort.click();
  await expect(sort).toHaveAttribute("aria-pressed", "false");
  await expect(page).not.toHaveURL(/sort_by=/);
  query = new URL(page.url()).searchParams;
  expect(query.has("sort_desc")).toBe(false);
  expect(query.get("country")).toBe('"Estonia"');
});

for (const width of [320, 390]) {
  test(`mobile search controls fit and provide touch targets at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");
    await page.getByRole("button", { name: "OK", exact: true }).click();
    const search = page.getByRole("search").getByRole("textbox");
    await search.fill("quartz");
    await search.press("Enter");
    await expect(page.getByRole("link", { name: "DEMO-1", exact: true })).toBeVisible();
    const map = page.getByRole("region", { name: "Map", exact: true });
    for (const control of [
      page.getByRole("button", { name: "Search & filters", exact: true }),
      page.getByRole("button", { name: "Columns", exact: true }),
      page.getByRole("region", { name: "Active filters" }).getByRole("button", { name: "Remove Search filter" }),
      map.getByRole("button", { name: "Show map", exact: true }),
      page.locator(".table-top").getByRole("button", { name: "Next Page", exact: true }),
    ]) {
      await expect(control).toBeVisible();
      const box = await control.boundingBox();
      expect(box?.width).toBeGreaterThanOrEqual(44);
      expect(box?.height).toBeGreaterThanOrEqual(44);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (width === 390) {
      const record = await page.getByRole("link", { name: "DEMO-1", exact: true }).boundingBox();
      expect(record?.y).toBeLessThan(700);
    }
    const view = map.getByRole("combobox", { name: "Map view" });
    await expect(view).toBeHidden();
    await map.getByRole("button", { name: "Show map", exact: true }).click();
    await expect(map.locator("#search-map canvas")).toBeVisible();
    await expect(view).toBeVisible();
    await map.getByRole("button", { name: "Hide map", exact: true }).click();
    await expect(map.locator("#search-map")).toBeHidden();
  });
}

for (const width of [390, 1440]) {
  test(`table columns can be added, removed and reset at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/search?q=quartz");
    await page.getByRole("button", { name: "OK", exact: true }).click();
    const table = page.locator("#table");
    const picker = page.getByRole("button", { name: "Columns", exact: true });
    const name = table.getByRole("columnheader", { name: "Name", exact: true });
    const owner = table.getByRole("columnheader", { name: "Dataset owner", exact: true });
    await expect(name).toBeVisible();
    await expect(owner).toHaveCount(0);
    await picker.click();
    await page.getByRole("menuitemcheckbox", { name: "Dataset owner", exact: true }).click();
    await page.getByRole("menuitemcheckbox", { name: "Name", exact: true }).click();
    await page.keyboard.press("Escape");
    await expect(name).toHaveCount(0);
    await expect(owner).toBeVisible();
    await expect(table.getByRole("cell", { name: "Test Museum" })).toBeVisible();
    await page.locator(".table-top").getByRole("button", { name: "Next Page" }).click();
    await expect(page).toHaveURL(/page=2/);
    await expect(owner).toBeVisible();
    await picker.click();
    await page.getByRole("menuitem", { name: "Reset headers", exact: true }).click();
    await expect(name).toBeVisible();
    await expect(owner).toHaveCount(0);
  });

  test(`table truncates long values and shows Images second at ${width}px`, async ({ page }) => {
    const name = "Quartz with very long mineral inclusions ".repeat(10).trim();
    await page.setViewportSize({ width, height: 1000 });
    await mockSearchRows(page, () => ({
      total: 2,
      docs: [
        { ...specimen, fullscientificname: name },
        { ...specimen, id: "2", geocase_id: "demo:2", unitid: "DEMO-2" },
      ],
    }));
    await page.goto("/search?q=quartz");
    await page.getByRole("button", { name: "OK", exact: true }).click();
    const table = page.locator("#table");
    await expect(table.getByRole("columnheader", { name: "Name", exact: true })).toBeVisible();
    await expect(table.getByRole("columnheader", { name: "Name", exact: true }).getByRole("button")).toBeVisible();
    const cell = table.getByRole("cell", { name, exact: true });
    await expect(cell).toHaveCSS("white-space", "nowrap");
    await expect(cell).toHaveCSS("text-overflow", "ellipsis");
    expect(await cell.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);

    const headers = table.getByRole("columnheader");
    await expect(headers.nth(0)).toHaveText("Object ID");
    await expect(headers.nth(1)).toHaveText("Images");
    await expect(headers.nth(2)).toHaveText("Name");
  });
}


test("homepage catalog counters match the dataset and institution directories", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "OK", exact: true }).click();
  const datasets = page.getByRole("button", { name: /Number of datasets/ });
  const institutions = page.getByRole("button", { name: /Number of Institutions/ });
  await expect(datasets.locator("span").first()).toHaveText("2");
  await expect(institutions.locator("span").first()).toHaveText("2");
  await datasets.click();
  await expect(page.locator("h3")).toHaveCount(2);
  await page.goBack();
  await institutions.click();
  await expect(page.locator("h3")).toHaveCount(2);
});

test("homepage shows an unavailable count without hiding the other catalog count", async ({ page }) => {
  await page.route("**/catalog/datasets", (route) => route.fulfill({ status: 502, json: { error: true } }));
  await page.goto("/");
  const datasets = page.getByRole("button", { name: /Number of datasets/ });
  const institutions = page.getByRole("button", { name: /Number of Institutions/ });
  await expect(datasets.locator("span").first()).toHaveText("—");
  await expect(institutions.locator("span").first()).toHaveText("2");
});


test("institution hero uses the source header image and omits it when absent", async ({ page }) => {
  await page.goto("/institution/cetaf");
  const photo = page.locator('article header img[src="https://example.org/cetaf-header.jpg"]');
  await expect(photo).toBeVisible();
  await expect.poll(() => photo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  await page.goto("/institution/tallinn-university-of-technology");
  await expect(page.getByRole("heading", { name: "TalTech", exact: true })).toBeVisible();
  await expect(page.locator('article header img')).toHaveCount(0);
});

test("institution hero retains its content when the source photo fails", async ({ page }) => {
  await page.route("https://example.org/cetaf-header.jpg", (route) => route.fulfill({ status: 404, body: "" }));
  await page.goto("/institution/cetaf");
  await expect(page.getByRole("heading", { name: "Consortium of European Taxonomic Facilities", exact: true })).toBeVisible();
  await expect(page.locator('article header img')).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Visit website", exact: true })).toBeVisible();
});


test("institution hero search filters cards and map and survives reload", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/institution?q=Estonia");
  await page.getByRole("button", { name: "OK", exact: true }).click();
  const input = page.getByRole("searchbox", { name: "Search institutions", exact: true });
  await expect(input).toHaveValue("Estonia");
  await expect(page.locator("h3")).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "TalTech", exact: true })).toBeVisible();
  await expect(page.locator("button[data-institution-id]")).toHaveCount(1);
  await page.reload();
  await expect(input).toHaveValue("Estonia");
  await input.fill("no-such-institution-12345");
  await expect(page.locator("h3")).toHaveCount(0);
  await expect(page.getByText("No institutions match your search. Try another search term.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Clear institution search", exact: true }).click();
  await expect(input).toHaveValue("");
  await expect(page.locator("h3")).toHaveCount(2);
  await expect(page.locator("button[data-institution-id]")).toHaveCount(2);
  expect(new URL(page.url()).searchParams.has("q")).toBe(false);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});


test("institution cards open details while website buttons remain separate", async ({ page }) => {
  await page.goto("/institution");
  await page.getByRole("button", { name: "OK", exact: true }).click();
  const card = page.locator(".institution-card").filter({ has: page.getByRole("heading", { name: "TalTech", exact: true }) });
  const website = card.getByRole("link", { name: "Visit website", exact: true });
  await expect(website).toHaveAttribute("href", "https://taltech.ee/");
  await expect(website).toHaveAttribute("target", "_blank");
  await expect(website.locator("a")).toHaveCount(0);
  const initialBackground = await website.evaluate((element) => getComputedStyle(element).backgroundColor);
  await website.hover();
  await expect.poll(() => website.evaluate((element) => getComputedStyle(element).backgroundColor)).not.toBe(initialBackground);
  await page.context().route("https://taltech.ee/**", (route) => route.fulfill({ contentType: "text/html", body: "<h1>Institution website</h1>" }));
  const popup = page.waitForEvent("popup");
  await website.click();
  const external = await popup;
  await expect(external).toHaveURL("https://taltech.ee/");
  await external.close();
  await expect(page).toHaveURL(/\/institution$/);
  await card.click({ position: { x: 10, y: 10 } });
  await expect(page).toHaveURL(/institution\/tallinn-university-of-technology$/);
  await expect(page.getByRole("heading", { name: "TalTech", exact: true })).toBeVisible();
});


test("collection source and owner filters survive refinement pagination and reload", async ({ page }) => {
  const sources = ["https://source.test/first?dsa=one&schema=x", "https://source.test/second?dsa=two"];
  await page.route("**/catalog/datasets", (route) => route.fulfill({ json: sources.map((provider_url, index) => ({
    dataset_guid: index ? "58221cb2-ca04-11f1-a7eb-269714084253" : "8fa26a2c-c99d-11f1-a7eb-269714084253", title: index ? "Second dataset" : "First dataset", provider_url, is_active: 1, is_published_geocase: 1,
  })) }));
  const query = new URLSearchParams({ datasetowner: '"Test Museum"', page: "1" });
  sources.forEach((url) => query.append("datasourceurl__equals", url));
  await page.goto("/search?" + query);
  await page.getByRole("button", { name: "OK", exact: true }).click();
  const filters = page.getByRole("region", { name: "Active filters", exact: true });
  const quick = page.getByRole("complementary", { name: "Search filters" }).getByRole("textbox", { name: "Quick search...", exact: true });
  await expect(quick).toHaveValue("");
  await quick.fill("calcite");
  await expect(page).toHaveURL(/q=calcite/);
  const chips = filters.getByRole("listitem");
  await expect(chips).toHaveText(["calcite", "First dataset", "Second dataset", "Test Museum"]);
  expect(new URL(page.url()).searchParams.getAll("datasourceurl__equals")).toEqual(sources);
  await page.locator(".table-top").getByRole("button", { name: "Next Page", exact: true }).click();
  await expect(page).toHaveURL(/page=2/);
  await filters.getByRole("button", { name: "Remove Datasets filter · First dataset", exact: true }).click();
  await expect(chips).toHaveText(["calcite", "Second dataset", "Test Museum"]);
  await expect(page).toHaveURL(url => url.searchParams.get("page") === "1");
  expect(new URL(page.url()).searchParams.getAll("datasourceurl__equals")).toEqual([sources[1]]);
  await page.reload();
  await expect(chips).toHaveText(["calcite", "Second dataset", "Test Museum"]);
  await filters.getByRole("button", { name: "Remove Datasets filter", exact: true }).click();
  await expect(chips).toHaveText(["calcite", "Test Museum"]);
  const finalQuery = new URL(page.url()).searchParams;
  expect(finalQuery.has("datasourceurl__equals")).toBe(false);
  expect(finalQuery.get("q")).toBe("calcite");
  expect(finalQuery.get("datasetowner")).toBe('"Test Museum"');
  await page.reload();
  await expect(quick).toHaveValue("calcite");
  await expect(page.getByRole("complementary", { name: "Search filters" }).getByRole("checkbox", { name: /Test Museum/ })).toBeChecked();
  expect(new URL(page.url()).searchParams.has("datasourceurl__equals")).toBe(false);
});
