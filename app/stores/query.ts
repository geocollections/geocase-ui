import { buildSearchQuery, checkboxFields, checkboxFilterClauses } from "../../shared/utils/searchQuery";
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
    "has_age",
    "wkt",
    ...checkboxFields,
]);

export type FilterField = (typeof filters)[number];

export const useQueryStore = defineStore('query', () => {
    const route = useRoute();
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

    const hasAge = computed(() =>
        route.query.has_age === "true" || age.age_min != null || age.age_max != null
    );

    const hasActiveFilters = computed(() => {
        const hasInput = Object.values(selectedInputFilters).some(
            value => value.trim() !== ''
        )

        const hasSelection = Object.values(selectedFilters).some(
            values => values.size > 0
        )

        return hasAge.value || hasInput || hasSelection || checkboxFilterClauses(route.query).length > 0
    })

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
            } else if (Number.isFinite(Number(queryParams))) {
                age[field] = Number(queryParams);
            }
        }

    };

  return { selectedInputFilters, selectedFilters, age, hasAge, wkt, searchQuery, hasActiveFilters, readQueryParams, resetFilters };
})
