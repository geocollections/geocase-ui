type SortOrder = "asc" | "desc";
export type OpenSearchSort = Array<Record<string, SortOrder> | {
  _script: {
    type: "number";
    order: SortOrder;
    script: { lang: "painless"; source: string };
  };
}>;

// All other source fields in the specimen index are text with a keyword subfield.
const scalarSortFields = new Set([
  "last_harvested_processing", "image_date",
  "is_mineral", "has_map", "has_image", "is_quantitative",
  "latitude", "longitude", "maxdepth", "lower_value", "upper_value",
]);

export function buildOpenSearchSort(fields: string[], descending: boolean[]) {
  const sort: OpenSearchSort = [];
  fields.forEach((field, index) => {
    const order = descending[index] ? "desc" : "asc";
    if (field === "id" || field === "occurrenceid") {
      // The importer puts the same numeric occurrence ID in both text fields.
      sort.push({
        _script: {
          type: "number",
          order,
          script: { lang: "painless", source: "Long.parseLong(doc['id.keyword'].value)" },
        },
      });
    } else if (field === "coordinates") {
      // A geo_point has no natural ordering without a reference point.
      sort.push({ latitude: order }, { longitude: order });
    } else {
      const key = scalarSortFields.has(field) ? field : `${field}.keyword`;
      sort.push({ [key]: order });
    }
  });
  if (!sort.length) return undefined;
  // Keep page boundaries stable when many records have the same value.
  if (!fields.includes("id") && !fields.includes("occurrenceid")) sort.push({ "id.keyword": "asc" });
  return sort;
}
