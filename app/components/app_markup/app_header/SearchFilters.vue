<script setup lang="ts">
import { buildSearchQuery, checkboxFields } from "#shared/utils/searchQuery";
import { useI18n } from "vue-i18n";
import { opensearchSearch } from "@/services/SearchService";
import { inputFilters, useQueryStore, filters, type FilterField, type ageFilters } from "@/stores/query";
import { debounce }  from "lodash";

const { t } = useI18n();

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

function ageUpdate(value: string | number, field: (typeof ageFilters)[number]) {
  if (field === "age_unit") {
    age.value.age_unit = String(value);
  } else {
    age.value[field] = value === "" ? undefined : Number(value);
  }
  updateQuery({ ...age.value });
}

/**
 * mpeedo: do not touch this magic spaghetti unless something is broken
 * it builds the opensearch aggregation such that filters apply to each other as well
 * but not itself (for example filtering by country gets the group count filtered by said country
 * but the countries count shouldn't be filtered by the selected country)
 */
function buildAggs() {
  const aggs: Record<string, unknown> = {};
  for (const field of filters) {
    const others = filters
      .filter((f) => f !== field && selectedFilters.value[f].size)
      .map((f) => ({ terms: { [`${f}.keyword`]: [...selectedFilters.value[f]] } }));
    const records = { terms: { field: `${field}.keyword`, min_doc_count: 0, size: 1000 } };
    aggs[`${field}.keyword`] = others.length
      ? { filter: { bool: { filter: others } }, aggs: { records } }
      : records;
  }
  return aggs;
}

watch(() => route.query, async (query) => {
  const results = await opensearchSearch({
    size: 0,
    // Apply shared filters once. Each aggregation handles the other dropdowns.
    query: buildSearchQuery({}, selectedInputFilters.value, query.wkt, query),
    aggs: buildAggs(),
  });
  if (route.query === query) aggs.value = results.aggs;
}, { immediate: true });

</script>

<template>
  <div class="search-filters text-highlighted space-y-6">
    <div
      v-if="hasActiveFilters"
      class="sticky -top-4 z-20 -mx-4 -mt-4 bg-white px-4 py-3"
    >
      <UButton
        :label="t('search.drawer.resetSearch')"
        icon="i-lucide-trash-2"
        color="error"
        variant="outline"
        block
        class="bg-white text-red-600 ring-red-200 hover:bg-white hover:ring-red-400 active:bg-red-600 active:text-white"
        @click="reset"
      />
    </div>
    <div class="space-y-6">
      <!-- Search inputs -->
    <UFormField
      v-for="filter in inputFilters"
      :key="filter"
      class="space-y-2"
      :ui="{
        label: filter === 'q'
          ? 'font-extrabold text-highlighted'
          : 'font-semibold text-highlighted'
      }"
      :label="filter === 'q' ? t('frontPage.quickSearch') : t(`search.table.${filter}`)"
    >
      <ClearableInput 
        v-model="selectedInputFilters[filter]"
        @update="onInputUpdate(filter)"
      />
    </UFormField>
      <!-- Age filter -->
      <section class="space-y-3 rounded-xl bg-muted/50 p-4">
        <h3 class="font-bold">{{ t("search.table.geologicalAge") }}</h3>
        <div class="grid grid-cols-2 gap-2">
          <UFormField :label="t('search.table.age_min')">
            <UInput
              type="number"
              min="0"
              step="any"
              :model-value="age.age_min"
              :aria-label="t('search.table.age_min')"
              class="w-full"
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
              class="w-full"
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
            class="w-full"
            @update:model-value="ageUpdate($event, 'age_unit')"
          />
        </UFormField>
      </section>

      <section v-if="aggs" class="space-y-3">
        <!-- Filtered counts are in records.buckets. A plain terms aggregation returns buckets directly. -->
        <FilterDropdown v-for="(values, key) in aggs"
          :key="key"
          :title="key"
          :items="values ? ('records' in values ? values.records : values).buckets : []"
          :filters="selectedFilters[key]!"
          @select="toggleFilter"
          class="rounded-xl bg-muted/50 px-4 py-3"
         />
      </section>


      <UCheckbox
        v-for="id in checkboxFields"
        :key="id"
        :model-value="route.query[id] === 'true'"
        :label="t(`search.drawer.${id}`)"
        :description="
          id === 'has_image' ? t('search.drawer.imageFilterHint') : undefined
        "
        color="neutral"
        class="search-filter-checkbox"
        :ui="{ label: 'text-highlighted font-semibold' }"
        @update:model-value="updateQuery({ [id]: $event === true ? 'true' : null })"
      />
    </div>
  </div>
</template>
