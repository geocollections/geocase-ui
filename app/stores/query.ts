import { defineStore } from 'pinia'

export const ageFilters = [
    "age_min",
    "age_max",
    "age_unit",
]

export const inputFilters = [
    "q",
    "fullscientificname",
    "stratigraphy",
    "locality",
    "unitid",
]

export const filters = [
    "recordbasis",
    "kindofunit",
    "highertaxon",
    "type_status",
    "country",
    "datasetowner",
    "providername",
    "providercountry"
];

export const useQueryStore = defineStore('query', () => {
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
        recordbasis: new Set(),
        kindofunit: new Set(),
        highertaxon: new Set(),
        type_status: new Set(),
        country: new Set(),
        datasetowner: new Set(),
        providername: new Set(),
        providercountry: new Set()
    });

    const hasActiveFilters = computed(() => {
        const hasAge = age.age_min != null || age.age_max != null

        const hasInput = Object.values(selectedInputFilters).some(
            value => value.trim() !== ''
        )

        const hasSelection = Object.values(selectedFilters).some(
            values => values.size > 0
        )

        return hasAge || hasInput || hasSelection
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

    const readQueryParams = (urlQueryParams: unknown) => {
        if (!urlQueryParams) {
            return;
        }
    
        for (const field of filters) {
            const queryParams = urlQueryParams[field];
            if (!queryParams) {
                continue;
            }
            
            Array.from(queryParams.matchAll(/"([^"]+)"/g), match => selectedFilters[field].add(match[1]!));
        }

        for (const field of inputFilters) {
            const queryParams = urlQueryParams[field];
            if (!queryParams) {
                continue;
            }

            selectedInputFilters[field] = queryParams;
        }

        for (const field of ageFilters) {
            const queryParams = urlQueryParams[field];
            if (!queryParams) {
                continue;
            }

            age[field] = queryParams;
        }
    };

  return { selectedInputFilters, selectedFilters, age, hasActiveFilters, readQueryParams, resetFilters };
})