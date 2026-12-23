import { buildSearchQuery, checkboxFields } from "#shared/utils/searchQuery";
import { computed, reactive } from "vue";
import type { LocationQuery } from "vue-router";
import { defineStore } from 'pinia'


export const ageFilters = [
    "age_min",
    "age_max",
    "age_unit",
] as const;

export const inputFilters = [
    "q",
    "fullscientificname",
    "stratigraphy",
    "locality",
    "unitid",
] as const;

export const filters = [
    "recordbasis",
    "kindofunit",
    "highertaxon",
    "type_status",
    "country",
    "datasetowner",
    "providername",
    "providercountry"
] as const;


export const filterKeys: ReadonlySet<string> = new Set([
    ...filters,
    ...inputFilters,
    ...ageFilters,
    "wkt",
    ...checkboxFields,
]);

export type FilterField = (typeof filters)[number];

type ActiveFilter = {
    id: string;
    value: string | number | boolean | string[];
};

export const useQueryStore = defineStore('query', () => {
  const route = useRoute();
  const router = useRouter();
    const wkt = computed(() => route.query.wkt);

    const age = reactive<{age_min?: number; age_max?: number; age_unit: string}>({
        age_min: undefined,
        age_max: undefined,
        age_unit: "My",
    });

    const selectedInputFilters = reactive({
        q: "",
        fullscientificname: "",
        stratigraphy: "",
        locality: "",
        unitid: "",
    });

    const selectedFilters = reactive({
        recordbasis: new Set<string>(),
        kindofunit: new Set<string>(),
        highertaxon: new Set<string>(),
        type_status: new Set<string>(),
        country: new Set<string>(),
        datasetowner: new Set<string>(),
        providername: new Set<string>(),
        providercountry: new Set<string>()
    });

    const activeFilters = computed(() => {
        const entries: ActiveFilter[] = [];
        for (const id of inputFilters) {
          const value = selectedInputFilters[id];

          if (!value) {
            continue;
          }

          if (id === 'q') {
            entries.push({ id: "Search", value: [value] });
            continue;
          }

          entries.push({ id, value: [value] });
      }

        for (const id of filters) {
            if (selectedFilters[id].size) {
                entries.push({ id, value: [...selectedFilters[id]] });
            }
      }

        for (const id of ["age_min", "age_max"] as const) {
          const value = age[id];
          if (!value) {
              continue
          }
          entries.push({ id, value: [value.toString()] });

      }

        if (route.query["has_image"]) {
          entries.push({id: "has_image", value: true})
        }

        if (route.query["has_map"]) {
          entries.push({id: "has_map", value: true})
        }

        if (typeof wkt.value === "string" && wkt.value.trim()) {
          entries.push({ id: "wkt", value: [wkt.value] });
      }

      return entries;
    });

    const hasActiveFilters = computed(() => activeFilters.value.length > 0);

    const resetFilters = () => {
        for (const filter of filters){
            selectedFilters[filter].clear();
        }

        for (const filter of inputFilters ){
            selectedInputFilters[filter] = "";
        }

        age.age_min = undefined;
        age.age_max = undefined;
        age.age_unit = "My";
    };

    const searchQuery = computed(() =>
        buildSearchQuery(selectedFilters, selectedInputFilters, wkt.value, route.query)
    );

    const removeFilter = async (id: string) => {
      const query = { ...route.query };
      delete query[id];
      query.page = "1";
      await router.push({ path: route.path, query, hash: route.hash });
    }

    const readQueryParams = (urlQueryParams: LocationQuery) => {
        if (!urlQueryParams) {
            return;
        }

        for (const field of filters) {
            const queryParams = urlQueryParams[field];
            if (typeof queryParams !== "string" || !queryParams) {
                continue;
            }

            for (const match of queryParams.matchAll(/"([^"]+)"/g)) {
                selectedFilters[field].add(match[1]!);
            }
        }

        for (const field of inputFilters) {
            const queryParams = urlQueryParams[field];
            if (typeof queryParams !== "string" || !queryParams) {
                continue;
            }

            selectedInputFilters[field] = queryParams;
        }

        for (const field of ageFilters) {
            const queryParams = urlQueryParams[field];
            if (typeof queryParams !== "string" || !queryParams) {
                continue;
            }

            if (field === "age_unit") {
                age[field] = queryParams;
            } else {
                age[field] = Number(queryParams);
            }
        }

    };

  return { selectedInputFilters, selectedFilters, age, wkt, searchQuery, activeFilters, hasActiveFilters, removeFilter, readQueryParams, resetFilters };
})
