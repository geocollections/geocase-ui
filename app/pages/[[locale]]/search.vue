<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { LocationQuery } from "vue-router";
import { useI18n } from "vue-i18n";
import SearchResultsMap from "@/components/search/SearchResultsMap.vue";
import ImageOverflow from "@/components/image/ImageOverflow.vue";
import SearchFiltersToolbar from "@/components/search/SearchFiltersToolbar.vue";
import ActiveSearchFilters from "@/components/search/ActiveSearchFilters.vue";
import { useSearchStore } from "@/stores/search";
import ScrollToTop from "@/components/ScrollToTop.vue";
import { storeToRefs } from "pinia";
import queryMixin from "@/mixins/queryMixin";
import Pagination from "@/components/search/Pagination.vue";
import TabImages from "@/components/tabs/TabImages.vue";
import TabTable from "@/components/tabs/TabTable.vue";
import { debounce } from "lodash";
import { opensearchSearch } from "@/services/SearchService";
import { inputFilters, filters, useQueryStore } from "@/stores/query";

defineOptions({ name: "SearchPage" });
definePageMeta({ name: "Search", path: "/:locale(en|ee|de)?/search" });
const { t, locale } = useI18n();
const route = useRoute();
const router = useRouter();
const copyLinkStatus = ref("");
const copyingLink = ref(false);
async function copySearchLink() {
  copyingLink.value = true;
  copyLinkStatus.value = "";
  try {
    await navigator.clipboard.writeText(window.location.href);
    copyLinkStatus.value = "search.linkCopied";
  } catch {
    copyLinkStatus.value = "search.linkCopyFailed";
  } finally {
    copyingLink.value = false;
  }
}
watch(
  () => route.fullPath,
  () => {
    copyLinkStatus.value = "";
  },
);
watch(
  () => route.fullPath,
  (path) => {
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem("geocase:last-search-path", path);
    }
  },
  { immediate: true },
);
useHead(() => ({ title: t("header.search") }));

const store = useSearchStore();

const queryStore = useQueryStore();
const { readQueryParams } = queryStore;
const { selectedInputFilters, selectedFilters, age } = storeToRefs(queryStore);

const {
  responseResults,
  responseResultsCount,
  page,
  paginateBy,
  sortBy,
  sortDesc,
  isLoading,
  resultsError,
  paginateByItemsTranslated,
} = storeToRefs(store);
const {
  updatePage,
  updatePaginateBy,
  updateSortBy,
  updateSortDesc,
} = store;

const queryContext = {
  $route: route,
  $router: router,
  get $i18n() {
    return { locale: locale.value };
  },
  get searchIds() {
    return store.searchIds;
  },
  get lookUpTypes() {
    return store.lookUpTypes;
  },
  get searchParamsList() {
    return store.searchParamsList;
  },
  updateSearchField: store.updateSearchField,
  updateSearchParam: store.updateSearchParam,
};
const constructQueryParams =
  queryMixin.methods.constructQueryParams.bind(queryContext);
const deconstructQueryParams =
  queryMixin.methods.deconstructQueryParams.bind(queryContext);

const tab = ref(0);
const tableGalleryOpen = ref(false);
const tableGalleryIndex = ref(0);
const previousImageFilter = ref<LocationQuery[string]>();
const imageFilterAddedByTab = ref(false);

const tableGalleryImages = computed(() =>
  responseResults.value.flatMap((item) =>
    (item.images || []).filter(Boolean).map((image) => ({
      ...item,
      originalImage: image,
      thumbnailImage: `https://geocase.eu/thumbnails/${encodeURIComponent(image)}`,
      altText: item.fullscientificname || item.unitid || "",
    })),
  ),
);
const viewTabs = computed(() => [
  {
    label: t("search.tab.table"),
    icon: "i-lucide-table-2",
    value: 0,
    slot: "table",
  },
  {
    label: t("search.imageRecords"),
    icon: "i-lucide-images",
    value: 1,
    slot: "images",
  },
]);

async function isLoadingWrapper(callback: () => void){
  isLoading.value = true;
  callback();
  isLoading.value = false;

}

async function fetchResults() {
  const filter = [];

  for (const [key, value] of Object.entries(selectedFilters.value)){
    if (value.size === 0){
      continue;
    }

    filter.push({terms: {[key]: Array.from(value)}})
  }

  for (const [key, value] of Object.entries(selectedInputFilters.value)){
    if (value === ""){
      continue;
    }

    if (key === "q"){
      filter.push({ query_string: { default_field: "*", query: value, lenient: true } });
      continue;
    }


    const pattern = { value, case_insensitive: true };

    if (key === "stratigraphy"){
      filter.push({ wildcard: { ["stratigraphies"]: pattern } });
      continue;
    }

    filter.push({ wildcard: { [key]: pattern } });
  }

  try {
    const results = await opensearchSearch({
        size: paginateBy.value,
        from: (page.value - 1) * paginateBy.value,
        track_total_hits: true,
        query: filter.length ? { bool: { filter } } : undefined,
        sort: sortBy.value.length
          ? sortBy.value.map((field, i) => ({ [field]: sortDesc.value[i] ? "desc" : "asc" }))
          : undefined,
    });
    responseResults.value = results.hits;
    responseResultsCount.value = results.count;
    resultsError.value = false;
  } catch (e) {
    resultsError.value = true;
  }
}

onMounted(() => {
  readQueryParams(route.query);
  isLoadingWrapper(fetchResults);
})

watch(
  () => route.query,
  (query) => {
    if (tab.value === 1 && query.has_image !== "true") {
      imageFilterAddedByTab.value = false;
      tab.value = 0;
    }
    const geometry = store.search.map.value;
    store.resetSearch();
    store.updateSearchField({ id: "map", value: geometry });
    deconstructQueryParams(query);
    isLoadingWrapper(fetchResults);
    store.fetchMapResults();
  },
);
watch(
  page,
  debounce((newVal: number) => {
    constructQueryParams(null, { page: newVal.toString() });
  }, 300),
);
watch(
  paginateBy,
  debounce((newVal: number) => {
    constructQueryParams(null, { paginate_by: newVal.toString() });
  }, 300),
);
watch(
  sortDesc,
  debounce((newVal: boolean[]) => {
    constructQueryParams(null, {
      sort_desc: newVal.map(String),
      sort_by: sortBy.value,
    });
  }, 300),
);
watch(tab, (newVal, oldVal) => {
  if (newVal === 1) {
    previousImageFilter.value = route.query.has_image;
    imageFilterAddedByTab.value = previousImageFilter.value !== "true";
    if (imageFilterAddedByTab.value) {
      router.push({
        path: route.path,
        query: { ...route.query, has_image: "true", page: "1" },
        hash: route.hash,
      });
    }
  } else if (oldVal === 1 && imageFilterAddedByTab.value) {
    const query: LocationQuery = { ...route.query, page: "1" };
    if (previousImageFilter.value === undefined) delete query.has_image;
    else query.has_image = previousImageFilter.value;
    imageFilterAddedByTab.value = false;
    router.push({
      path: route.path,
      query,
      hash: route.hash,
    });
  }
});

function openGallery(image: string) {
  tableGalleryIndex.value = Math.max(
    0,
    tableGalleryImages.value.findIndex((item) => item.originalImage === image),
  );
  tableGalleryOpen.value = true;
}

const updateSearchParamDebounced = debounce(<T,>(action: (value: T) => void, value: T) => {
  action(value);
}, 300);
defineExpose({ updateSearchParamDebounced });
</script>

<template>
  <div class="mobile-touch-controls tw:bg-muted/30 tw:min-h-full tw:p-3 tw:sm:p-5">
    <ScrollToTop />
    <SearchFiltersToolbar />

    <UCard
      variant="outline"
      class="tw:overflow-hidden"
      :ui="{ body: 'tw:p-0 tw:sm:p-0' }"
    >
      <header
        class="tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-2 tw:px-3 tw:py-3 tw:sm:gap-4 tw:sm:px-6 tw:sm:py-5"
      >
        <div aria-live="polite">
          <h1
            class="tw:text-highlighted tw:text-lg tw:font-bold tw:tracking-tight tw:sm:text-3xl"
          >
            {{ responseResultsCount.toLocaleString() }}
            {{ $t("search.recordsFound", responseResultsCount) }}
          </h1>
          <p
            v-if="tab === 1"
            class="tw:mt-2 tw:flex tw:items-center tw:gap-2 tw:text-sm tw:text-muted"
          >
            <UIcon
              name="i-lucide-images"
              class="tw:size-4 tw:shrink-0"
              aria-hidden="true"
            />
            {{ $t("search.imagesOnlyNotice") }}
          </p>
        </div>
        <div class="tw:flex tw:flex-wrap tw:items-center tw:gap-3">
          <div>
            <UButton
              icon="i-lucide-link"
              color="neutral"
              variant="outline"
              :aria-label="t('search.copySearchLink')"
              :loading="copyingLink"
              @click="copySearchLink"
            ><span class="tw:hidden tw:sm:inline">{{ t("search.copySearchLink") }}</span></UButton>
            <p
              v-if="copyLinkStatus"
              role="status"
              aria-live="polite"
              class="tw:mt-1 tw:text-xs tw:text-muted"
            >
              {{ copyLinkStatus ? t(copyLinkStatus) : "" }}
            </p>
          </div>

        </div>
      </header>

      <ActiveSearchFilters />

      <SearchResultsMap />

      <div
        class="tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-3 tw:border-t tw:border-default tw:px-4 tw:py-3 tw:sm:px-6"
      >
        <h2 class="tw:sr-only tw:text-base tw:font-semibold tw:sm:not-sr-only">
          {{ $t("search.layout.results") }}
        </h2>
        <UTabs
          v-model="tab"
          :items="viewTabs"
          :content="false"
          size="sm"
          color="neutral"
          variant="pill"
          :ui="{ trigger: 'tw:min-h-11 tw:data-[state=active]:text-white! tw:lg:min-h-0' }"
        />
      </div>

      <UAlert
        v-if="resultsError"
        role="alert"
        color="error"
        variant="soft"
        icon="i-lucide-circle-alert"
        class="tw:mx-4 tw:mb-4 tw:sm:mx-6"
        :title="$t('search.loadError')"
        :description="
          responseResults.length ? $t('search.staleResults') : undefined
        "
      >
        <template #actions>
          <UButton
            :label="$t('search.retry')"
            :loading="isLoading"
            color="error"
            variant="soft"
            @click="fetchResults()"
          />
        </template>
      </UAlert>

      <div
        v-show="tab === 0"
        role="tabpanel"
        :aria-label="$t('search.tab.table')"
      >
        <TabTable
          :response-results="responseResults"
          :response-results-count="responseResultsCount"
          :page="page"
          :paginate-by="paginateBy"
          :sort-by="sortBy"
          :sort-desc="sortDesc"
          :is-loading="isLoading"
          :tab-index="tab"
          @sort-by:changed="updateSortBy($event)"
          @sort-desc:changed="updateSortDesc($event)"
          @update:page="updatePage($event)"
          @update:paginate-by="updatePaginateBy($event)"
          @open:gallery="openGallery"
        />
      </div>

      <div
        v-show="tab === 1"
        role="tabpanel"
        :aria-label="$t('search.tab.images')"
      >
        <TabImages
          ref="imageTab"
          :response-results="responseResults"
          :response-results-count="responseResultsCount"
        />
      </div>
      <ImageOverflow
        v-if="tableGalleryOpen"
        :images="tableGalleryImages"
        :dialog="tableGalleryOpen"
        :current-index="tableGalleryIndex"
        @close:dialog="tableGalleryOpen = false"
        @update:index="tableGalleryIndex = $event"
      />

      <Pagination
        v-if="tab === 1 && responseResultsCount > 10"
        :paginate-by="paginateBy"
        :paginate-by-items="paginateByItemsTranslated"
        :results="responseResults"
        :page="page"
        :number-of-results="responseResultsCount"
        class="tw:border-t tw:border-default tw:px-4 tw:py-3"
        @update:paginate-by="updatePaginateBy($event)"
        @update:page="updatePage($event)"
      />
    </UCard>
  </div>
</template>
