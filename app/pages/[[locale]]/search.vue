<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { LocationQuery } from "vue-router";
import { useI18n } from "vue-i18n";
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
import { useQueryStore } from "@/stores/query";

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
const { searchQuery } = storeToRefs(queryStore);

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

const deconstructQueryParams = queryMixin.methods.deconstructQueryParams.bind(queryContext);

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
  try {
    const results = await opensearchSearch({
        size: paginateBy.value,
        from: (page.value - 1) * paginateBy.value,
        track_total_hits: true,
        query: searchQuery.value,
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

watch(
  () => route.query,
  (query) => {
    // The toolbar, active chips and pagination still read the search store.
    store.resetSearch();
    deconstructQueryParams(query);
    queryStore.resetFilters();
    readQueryParams(query);
    if (tab.value === 1 && query.has_image !== "true") {
      imageFilterAddedByTab.value = false;
      tab.value = 0;
    }
    isLoadingWrapper(fetchResults);
  },
  { immediate: true },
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
  <div class="max-lg:[&_:is(button:not([role=checkbox]),[role=combobox],[role=tab])]:min-h-11 max-lg:[&_:is(button:not([role=checkbox]),[role=combobox],[role=tab])]:min-w-11 bg-muted/30 min-h-full p-3 sm:p-5">
    <ScrollToTop />
    <SearchFiltersToolbar />

    <UCard
      variant="outline"
      class="overflow-hidden"
      :ui="{ body: 'p-0 sm:p-0' }"
    >
      <header
        class="flex flex-wrap items-center justify-between gap-2 px-3 py-3 sm:gap-4 sm:px-6 sm:py-5"
      >
        <div aria-live="polite">
          <h1
            class="text-highlighted text-lg font-bold tracking-tight sm:text-3xl"
          >
            {{ responseResultsCount.toLocaleString() }}
            {{ $t("search.recordsFound", responseResultsCount) }}
          </h1>
          <p
            v-if="tab === 1"
            class="mt-2 flex items-center gap-2 text-sm text-muted"
          >
            <UIcon
              name="i-lucide-images"
              class="size-4 shrink-0"
              aria-hidden="true"
            />
            {{ $t("search.imagesOnlyNotice") }}
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <div>
            <UButton
              icon="i-lucide-link"
              color="neutral"
              variant="outline"
              :aria-label="t('search.copySearchLink')"
              :loading="copyingLink"
              @click="copySearchLink"
            ><span class="hidden sm:inline">{{ t("search.copySearchLink") }}</span></UButton>
            <p
              v-if="copyLinkStatus"
              role="status"
              aria-live="polite"
              class="mt-1 text-xs text-muted"
            >
              {{ copyLinkStatus ? t(copyLinkStatus) : "" }}
            </p>
          </div>

        </div>
      </header>

      <ActiveSearchFilters />

      <SearchMapWrapper />

      <div
        class="flex flex-wrap items-center justify-between gap-3 border-t border-default px-4 py-3 sm:px-6"
      >
        <h2 class="sr-only text-base font-semibold sm:not-sr-only">
          {{ $t("search.layout.results") }}
        </h2>
        <UTabs
          v-model="tab"
          :items="viewTabs"
          :content="false"
          size="sm"
          color="neutral"
          variant="pill"
          :ui="{ trigger: 'min-h-11 data-[state=active]:text-white! lg:min-h-0' }"
        />
      </div>

      <UAlert
        v-if="resultsError"
        role="alert"
        color="error"
        variant="soft"
        icon="i-lucide-circle-alert"
        class="mx-4 mb-4 sm:mx-6"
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
        class="border-t border-default px-4 py-3"
        @update:paginate-by="updatePaginateBy($event)"
        @update:page="updatePage($event)"
      />
    </UCard>
  </div>
</template>
