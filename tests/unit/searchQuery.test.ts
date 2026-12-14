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
  it("omits a query when all filters are empty", () => {
    expect(buildSearchQuery({ country: new Set() }, { q: "" }, undefined)).toBeUndefined();
  });

  it("combines selections, query syntax and stratigraphy patterns", () => {
    const query = buildSearchQuery(
      { country: new Set(["Estonia", "Finland"]) },
      { q: "rock AND fossil", stratigraphy: "Silur*" },
      undefined,
    );
    expect(query?.bool.filter).toEqual([
      { terms: { country: ["Estonia", "Finland"] } },
      { query_string: { default_field: "*", query: "rock AND fossil", lenient: true } },
      { wildcard: { stratigraphies: { value: "Silur*", case_insensitive: true } } },
    ]);
  });
});
