<script setup lang="ts">
import { searchAreaFilter } from "#shared/utils/searchQuery";
import { useI18n } from "vue-i18n";
import { useSearchFilters } from "@/composables/useSearchFilters";
import { opensearchSearch } from "@/services/SearchService";
import { inputFilters, useQueryStore, filters, type FilterField, type ageFilters } from "@/stores/query";
import { debounce }  from "lodash";

const { t } = useI18n();
const {
  store,
  fields,
  updateValue,
} = useSearchFilters();

const queryStore = useQueryStore();
const { resetFilters } = queryStore;
const { selectedInputFilters, selectedFilters, age, hasActiveFilters } = storeToRefs(queryStore);

const route = useRoute();
const router = useRouter();
const aggs = ref<Awaited<ReturnType<typeof opensearchSearch>>["aggs"]>();

function reset(){
  resetFilters();
  return router.replace({ path: route.path, query: {}, hash: route.hash });
}

function updateQuery(
  patch: Record<string, string | number | null | undefined>,
  { resetPage = true } = {},
) {
  const query = { ...route.query };
  for (const [key, value] of Object.entries(patch)) {
    if (value === null || value === undefined || value === ""){
      delete query[key];
      continue;
    }

    query[key] = String(value);
  }

  if (resetPage){
    delete query.page;
  } 

  return router.replace({ path: route.path, query, hash: route.hash });
}

function toggleFilter(value: string, field: FilterField) {
  const set = selectedFilters.value[field];
  if (set.has(value)) {
    set.delete(value);
  } else {
    set.add(value);
  }
  return updateQuery({ [field]: [...set].map((v) => `"${v}"`).join(" ") });
}

const onInputUpdate = debounce(
  (field: (typeof inputFilters)[number]) => updateQuery({ [field]: selectedInputFilters.value[field] }),
  300,
);

const ageUpdate = debounce((value: string | number, field: (typeof ageFilters)[number]) => {
  const query = {...route.query};
  if (field === "age_unit") {
    age.value.age_unit = String(value);
  } else {
    age.value[field] = value === "" ? undefined : Number(value);
    query["age_unit"] = age.value.age_unit;
  }

  if (value !== "") {
    query[field] = String(value);
  } else {
    delete query[field];
  }

  return router.replace({ path: route.path, query, hash: route.hash });
}, 300);

/**
 * mpeedo: do not touch this magic spaghetti unless something is broken
 */
function buildSharedFilters() {
  const out: unknown[] = [];
  for (const key of inputFilters) {
    const value = selectedInputFilters.value[key];
    if (!value){
      continue;
    } 

    const field = key === "stratigraphy" ? "stratigraphies" : key;
    out.push({ wildcard: { [field]: { value: `${value}`, case_insensitive: true } } });
  }
  const { age_min, age_max, age_unit } = age.value;
  if (age_min != null){
    out.push({ range: { upper_value: { gte: age_min } } });
  } 
  if (age_max != null){
    out.push({ range: { lower_value: { lte: age_max } } });
  } 
  if (age_min != null || age_max != null){
    out.push({ term: { unit_of_measurement: age_unit } });
  } 
  return out;
}

/**
 * mpeedo: do not touch this magic spaghetti unless something is broken
 * it builds the opensearch aggregation such that filters apply to each other as well
 * but not itself (for example filtering by country gets the group count filtered by said country
 * but the countries count shouldn't be filtered by the selected country)
 */
function buildAggs() {
  const shared = buildSharedFilters();
  const aggs: Record<string, unknown> = {};
  for (const field of filters) {
    const others = filters
      .filter((f) => f !== field && selectedFilters.value[f].size)
      .map((f) => ({ terms: { [f]: [...selectedFilters.value[f]] } }));
    const records = { terms: { field, min_doc_count: 0, size: 1000 } };
    const conditions = [...others, ...shared];
    aggs[field] = conditions.length
      ? { filter: { bool: { filter: conditions } }, aggs: { records } }
      : records;
  }
  return aggs;
}

watch(() => route.query, async (query) => {
  const area = searchAreaFilter(query.wkt);
  const results = await opensearchSearch({
    size: 0,
    query: area ? { bool: { filter: [area] } } : undefined,
    aggs: buildAggs(),
  });
  if (route.query === query) aggs.value = results.aggs;
}, { immediate: true });

</script>

<template>
  <div class="search-filters tw:text-highlighted tw:space-y-6">
    <div
      v-if="hasActiveFilters"
      class="tw:sticky tw:-top-4 tw:z-20 tw:-mx-4 tw:-mt-4 tw:bg-white tw:px-4 tw:py-3"
    >
      <UButton
        :label="t('search.drawer.resetSearch')"
        icon="i-lucide-trash-2"
        color="error"
        variant="outline"
        block
        class="tw:bg-white tw:text-red-600 tw:ring-red-200 tw:hover:bg-white tw:hover:ring-red-400 tw:active:bg-red-600 tw:active:text-white"
        @click="reset"
      />
    </div>
    <div class="tw:space-y-6">
      <!-- Search inputs -->
    <UFormField
      v-for="filter in inputFilters"
      :key="filter"
      class="tw:space-y-2"
      :ui="{
        label: filter === 'q'
          ? 'tw:font-extrabold tw:text-highlighted'
          : 'tw:font-semibold tw:text-highlighted'
      }"
      :label="filter === 'q' ? t('frontPage.quickSearch') : t(`search.table.${filter}`)"
    >
      <ClearableInput 
        v-model="selectedInputFilters[filter]"
        @update="onInputUpdate(filter)"
      />
    </UFormField>
      <!-- Age filter -->
      <section class="tw:space-y-3 tw:rounded-xl tw:bg-muted/50 tw:p-4">
        <h3 class="tw:font-bold">{{ t("search.table.geologicalAge") }}</h3>
        <div class="tw:grid tw:grid-cols-2 tw:gap-2">
          <UFormField :label="t('search.table.age_min')">
            <UInput
              type="number"
              min="0"
              step="any"
              :model-value="age.age_min"
              :aria-label="t('search.table.age_min')"
              class="tw:w-full"
              @update:model-value="ageUpdate($event, 'age_min')"
            />
          </UFormField>
          <UFormField :label="t('search.table.age_max')">
            <UInput
              type="number"
              min="0"
              step="any"
              :model-value="age.age_max"
              :aria-label="t('search.table.age_max')"
              class="tw:w-full"
              @update:model-value="ageUpdate($event, 'age_max')"
            />
          </UFormField>
        </div>
        <UFormField :label="t('search.table.age_unit')">
          <USelect
            :items="[
              { label: t('search.drawer.millionYears'), value: 'My' },
              { label: t('search.drawer.years'), value: 'years' },
            ]"
            :model-value="age.age_unit"
            :aria-label="t('search.table.age_unit')"
            class="tw:w-full"
            @update:model-value="ageUpdate($event, 'age_unit')"
          />
        </UFormField>
      </section>

      <section v-if="aggs" class="tw:space-y-3">
        <!-- Filtered counts are in records.buckets. A plain terms aggregation returns buckets directly. -->
        <FilterDropdown v-for="(values, key) in aggs"
          :key="key"
          :title="key"
          :items="values ? ('records' in values ? values.records : values).buckets : []"
          :filters="selectedFilters[key]!"
          @select="toggleFilter"
          class="tw:rounded-xl tw:bg-muted/50 tw:px-4 tw:py-3" 
         />
      </section>


      <UCheckbox
        v-for="id in store.searchSingleCheckboxIds"
        :key="id"
        :model-value="fields[id]?.value === 'true'"
        :label="t(`search.drawer.${id}`)"
        :description="
          id === 'has_image' ? t('search.drawer.imageFilterHint') : undefined
        "
        color="neutral"
        class="search-filter-checkbox"
        :ui="{ label: 'tw:text-highlighted tw:font-semibold' }"
        @update:model-value="updateValue(id, $event === true ? 'true' : null)"
      />
    </div>
  </div>
</template>
