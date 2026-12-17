import { describe, expect, it, vi } from "vitest";
import { exportSearch } from "#server/utils/exportSearch";
import { read, utils } from "xlsx";
import { exportRows } from "#shared/utils/exportRecords";

describe("data exports", () => {
  it("requests all matching records at once with the table filters, sort and fields", async () => {
    const search = vi.fn().mockResolvedValue({
      hits: { total: { value: 1 }, hits: [{ _source: { unitid: "A" } }] },
    });
    const filters = { country: '"Estonia"', sort_by: "unitid", sort_desc: "true", page: "3" };
    const batches = exportSearch(filters, ["unitid"], undefined, search);
    expect((await batches.next()).value).toEqual([{ unitid: "A" }]);
    expect((await batches.next()).done).toBe(true);
    expect(search).toHaveBeenCalledTimes(1);
    expect(search).toHaveBeenCalledWith(expect.objectContaining({
      query: { bool: { filter: [{ terms: { "country.keyword": ["Estonia"] } }] } },
      _source: ["unitid"], size: 10_000, from: undefined,
      sort: [{ "unitid.keyword": "desc" }, { "id.keyword": "asc" }],
    }));
  });

  it("uses the current page offset for page-only downloads", async () => {
    const search = vi.fn().mockResolvedValue({
      hits: { total: { value: 26 }, hits: [{ _source: { unitid: "B" } }] },
    });
    const batches = exportSearch({}, ["unitid"], { number: 2, size: 25 }, search);
    expect((await batches.next()).value).toEqual([{ unitid: "B" }]);
    expect(search).toHaveBeenCalledWith(expect.objectContaining({ from: 25, size: 25 }));
  });

  it("continues past the result window and rejects partial responses", async () => {
    const first = { _source: { unitid: "A" }, sort: [1, "A"] };
    const search = vi.fn()
      .mockResolvedValueOnce({ hits: { total: { value: 2 }, hits: [first] } })
      .mockResolvedValueOnce({ timed_out: true, hits: { hits: [{ _source: { unitid: "B" } }] } });
    const batches = exportSearch({}, ["unitid"], undefined, search);
    await batches.next();
    await expect(batches.next()).rejects.toThrow("Incomplete export response");
    expect(search).toHaveBeenLastCalledWith(expect.objectContaining({ search_after: first.sort }));
  });

  it("exports raw values, URLs and multi-valued fields without UI content", () => {
    const columns = ["unitid", "recordURI", "images", "stratigraphy", "latitude", "has_image", "missing"].map((value) => ({ value, text: value }));
    expect(exportRows([{
      unitid: "A-1", recordURI: "https://example.org/record/1",
      images: ["https://example.org/1.jpg", "https://example.org/2.jpg"],
      stratigraphies: ["Ordovician", "Silurian"], latitude: 0, has_image: false,
    }], columns)).toEqual([["A-1", "https://example.org/record/1", "https://example.org/1.jpg; https://example.org/2.jpg", "Ordovician; Silurian", 0, false, ""]]);
  });

  it("preserves commas, quotes and line breaks in CSV", () => {
    const record = { name: 'Quartz, "crystal"\nEstonia' };
    const sheet = utils.aoa_to_sheet([["Name"], ...exportRows([record], [{ value: "name", text: "Name" }])]);
    const csv = utils.sheet_to_csv(sheet);
    const parsed = utils.sheet_to_json(read(csv, { type: "string", raw: true }).Sheets.Sheet1, { header: 1 });
    expect(parsed).toEqual([["Name"], [record.name]]);
  });
});
