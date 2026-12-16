import { describe, expect, it } from "vitest";
import {
  buildSearchQuery,
  polygonWkt,
  readSearchArea,
  searchAreaFilter,
} from "../../shared/utils/searchQuery";

describe("search areas", () => {
  it("rounds the exterior ring for the URL and drops elevation", () => {
    const wkt = polygonWkt({
      type: "Polygon",
      coordinates: [
        [
          [0, 0, 5],
          [1.1234567, 0],
          [0, 1],
          [0, 0, 5],
        ],
        [
          [0.1, 0.1],
          [0.2, 0.1],
          [0.1, 0.2],
          [0.1, 0.1],
        ],
      ],
    });

    expect(wkt).toBe("POLYGON((0 0,1.123457 0,0 1,0 0))");
    expect(readSearchArea(wkt)).toEqual({
      type: "Polygon",
      coordinates: [
        [
          [0, 0],
          [1.123457, 0],
          [0, 1],
          [0, 0],
        ],
      ],
    });
  });

  it("accepts whitespace, mixed case and longitudes across the antimeridian", () => {
    expect(searchAreaFilter(" Polygon ( (179 0, 181  0, 179 90, 179 0) ) ")).toEqual({
      geo_shape: {
        coordinates: {
          shape: {
            type: "Polygon",
            coordinates: [
              [
                [179, 0],
                [181, 0],
                [179, 90],
                [179, 0],
              ],
            ],
          },
          relation: "intersects",
        },
      },
    });
  });

  it.each([
    undefined,
    42,
    "POINT(0 0)",
    "POLYGON((0 0,1 0,0 0))",
    "POLYGON((0 0,1 0,0 1,0 2))",
    "POLYGON((0 0,1 0,0 1 2,0 0))",
    "POLYGON((0 0,Infinity 0,0 1,0 0))",
    "POLYGON((0 0,1 x,0 1,0 0))",
    "POLYGON((0 0,1 -91,0 1,0 0))",
    "POLYGON((0 0,1 0,0 1,0 0),(0 0,1 0,0 1,0 0))",
  ])("ignores invalid or unsupported input %j", (input) => {
    expect(readSearchArea(input)).toBeUndefined();
    expect(searchAreaFilter(input)).toBeUndefined();
  });
});

describe("search query", () => {
  it("includes records with either age endpoint across all units", () => {
    const query = buildSearchQuery({}, {}, undefined, {
      has_age: "true", age_unit: "My", has_map: "true",
    });
    expect(query?.bool.filter).toEqual([
      { bool: {
        should: [{ exists: { field: "lower_value" } }, { exists: { field: "upper_value" } }],
        minimum_should_match: 1,
      } },
      { term: { has_map: true } },
    ]);
    expect(buildSearchQuery({}, {}, undefined, { has_age: "false" })).toBeUndefined();
  });

  it("does not filter by age unit alone", () => {
    expect(buildSearchQuery({}, {}, undefined, { age_unit: "years" })).toBeUndefined();
  });

  it("matches an inclusive upper bound on either endpoint for year-based units", () => {
    const query = buildSearchQuery({}, {}, undefined, { has_age: "true", age_max: "450.5", age_unit: "years" });
    expect(query?.bool.filter).toEqual([
      {
        bool: {
          should: [
            { range: { upper_value: { lte: 450.5 } } },
            { range: { lower_value: { lte: 450.5 } } },
          ],
          minimum_should_match: 1,
        },
      },
      { wildcard: { "unit_of_measurement.keyword": { value: "*years*", case_insensitive: true } } },
    ]);
  });

  it("restricts results to mapped records only while has_map is enabled", () => {
    const selected = { country: ["Estonia"] };
    const country = { terms: { "country.keyword": ["Estonia"] } };
    expect(buildSearchQuery(selected, {}, undefined, { has_map: "true" })?.bool.filter).toEqual([
      country,
      { term: { has_map: true } },
    ]);
    expect(buildSearchQuery(selected, {}, undefined, {})?.bool.filter).toEqual([country]);
  });

  it("combines explicit checkbox values with the map area", () => {
    const wkt = "POLYGON((0 0,1 0,0 1,0 0))";
    const query = buildSearchQuery({}, {}, wkt, { has_map: "false", has_image: "true" });
    expect(query?.bool.filter).toEqual([
      searchAreaFilter(wkt),
      { term: { has_image: true } },
      { term: { has_map: false } },
    ]);
  });

  it("omits a query when all filters are empty", () => {
    expect(buildSearchQuery({ country: new Set() }, { q: "" }, undefined)).toBeUndefined();
  });

  it.each([
    ["stratigraphy", "ordo", "stratigraphies.keyword"],
    ["stratigraphy", "Late Ordo", "stratigraphies.keyword"],
    ["fullscientificname", "Quar", "fullscientificname.keyword"],
    ["locality", "tall", "locality.keyword"],
    ["unitid", "123", "unitid.keyword"],
  ] as const)("matches %s substrings for %s", (field, value, indexField) => {
    const query = buildSearchQuery({}, { [field]: value }, undefined);
    expect(query?.bool.filter).toEqual([
      { wildcard: { [indexField]: { value: `*${value}*`, case_insensitive: true } } },
    ]);
  });

  it("combines selections, query syntax and stratigraphy patterns", () => {
    const query = buildSearchQuery(
      { country: new Set(["Estonia", "Finland"]) },
      { q: "rock AND fossil", stratigraphy: "Silur*" },
      undefined,
    );
    expect(query?.bool.filter).toEqual([
      { terms: { "country.keyword": ["Estonia", "Finland"] } },
      { query_string: { default_field: "*", query: "*rock AND fossil*", analyze_wildcard: true, lenient: true } },
      { wildcard: { "stratigraphies.keyword": { value: "Silur*", case_insensitive: true } } },
    ]);
  });
});
