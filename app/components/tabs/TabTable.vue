<script setup lang="ts">
import ImageWrapper from "~/components/image/ImageWrapper.vue";
import HeaderControls from "~/components/tables/HeaderControls.vue";
import PaginationControls from "~/components/tables/PaginationControls.vue";
import ExportControls from "~/components/tables/ExportControls.vue";
import SearchEmptyState from "~/components/search/SearchEmptyState.vue";
import { useSearchStore, type SearchResult } from "~/stores/search";

defineOptions({ name: "TabTable" });

const props = withDefaults(defineProps<{
  responseResults: SearchResult[];
  responseResultsCount: number;
  page: number;
  paginateBy: number;
  sortBy: string[];
  sortDesc: boolean[];
  isLoading?: boolean;
  tabIndex?: number;
}>(), { isLoading: false, tabIndex: 0 });

const emit = defineEmits([
  "sortBy:changed",
  "sortDesc:changed",
  "update:page",
  "update:paginateBy",
  "open:gallery",
]);

const { t } = useI18n();

const searchStore = useSearchStore();
const { isTableHeaderFixed, getAllShownTableHeaders, translatedTableHeaders } =
  storeToRefs(searchStore);
const { updateTableHeaders, resetTableHeaders, updateTableHeaderFixedState } =
  searchStore;

const tableDensity = ref(2);
const updateTableDensity = () => {
  const width = window.innerWidth;
  tableDensity.value =
    width >= 1920
      ? 4
      : width >= 1536
        ? 3
        : width >= 1280
          ? 2
          : width >= 1024
            ? 1
            : 0;
};

onMounted(() => {
  updateTableDensity();
  window.addEventListener("resize", updateTableDensity);
});
onBeforeUnmount(() => {
  window.removeEventListener("resize", updateTableDensity);
});

const responsiveHeaders = computed(() => {
  const headers = getAllShownTableHeaders.value.filter(
    (header) => !["icon", "url"].includes(header.value),
  );
  if (tableDensity.value >= 2) {
    const additionalPriorities =
      tableDensity.value === 2
        ? []
        : tableDensity.value === 3
          ? ["recordbasis", "collectorname", "datasetowner", "providername"]
          : [
              "recordbasis",
              "collectorname",
              "datasetowner",
              "providername",
              "gatheringareas",
              "country_code",
              "coordinates",
              "highertaxa",
            ];
    const shownValues = new Set(headers.map((header) => header.value));
    const additionalHeaders = translatedTableHeaders.value.filter(
      (header) =>
        additionalPriorities.includes(header.value) &&
        !shownValues.has(header.value),
    );
    const priority = [
      "unitid",
      "fullscientificname",
      "country",
      "locality",
      "collectioncode",
      "highertaxon",
      "stratigraphy",
      "recordURI",
      ...additionalPriorities,
    ];
    const priorityOrder = new Map(
      priority.map((value, index) => [value, index]),
    );
    const sorted = [
      ...headers,
      ...additionalHeaders.sort(
        (left, right) =>
          (priorityOrder.get(left.value) ?? priority.length) -
          (priorityOrder.get(right.value) ?? priority.length),
      ),
    ].sort(
      (left, right) =>
        (priorityOrder.get(left.value) ?? priority.length) -
        (priorityOrder.get(right.value) ?? priority.length),
    );

    return sorted.slice(
      0,
      tableDensity.value === 2 ? 6 : tableDensity.value === 3 ? 8 : 10,
    );
  }

  const priority =
    tableDensity.value === 0
      ? ["unitid", "fullscientificname", "country", "locality"]
      : [
          "unitid",
          "fullscientificname",
          "country",
          "locality",
          "collectioncode",
          "highertaxon",
          "stratigraphy",
          "recordURI",
        ];
  const priorityOrder = new Map(priority.map((value, index) => [value, index]));

  return headers
    .sort(
      (left, right) =>
        (priorityOrder.get(left.value) ?? priority.length) -
        (priorityOrder.get(right.value) ?? priority.length),
    )
    .slice(0, tableDensity.value === 0 ? 2 : 4);
});

const hasPageImages = computed(() =>
  props.responseResults.some((item) => item.images?.some(Boolean)),
);

const tableColumns = computed(() => {
  const columns = responsiveHeaders.value.map((header) => ({
    accessorKey: header.value,
    header: header.text,
    enableSorting: header.sortable !== false,
    meta: {
      class: {
        th: [
          header.align === "center" ? "text-center" : "",
          header.value === "unitid"
            ? "sticky left-0 z-20 bg-default shadow-[4px_0_6px_-4px_rgba(0,0,0,0.18)]"
            : "",
        ].join(" "),
        td: [
          header.align === "center" ? "text-center" : "",
          header.value === "unitid"
            ? "sticky left-0 z-10 bg-default shadow-[4px_0_6px_-4px_rgba(0,0,0,0.18)]"
            : "",
          "whitespace-normal break-words",
        ].join(" "),
      },
    },
  }));
  return [
    ...columns.filter((column) => column.accessorKey === "unitid"),
    ...(tableDensity.value > 0
      ? [
          {
            accessorKey: "preview",
            header: t("search.tab.images"),
            enableSorting: false,
            meta: {
              class: {
                th: hasPageImages.value ? "w-20" : "w-20 invisible",
                td: hasPageImages.value ? "" : "invisible",
              },
            },
          },
        ]
      : []),
    ...columns.filter((column) => column.accessorKey !== "unitid"),
  ];
});

const tableSort = computed(() =>
  props.sortBy.map((id, index) => ({
    id,
    desc: Boolean(props.sortDesc[index]),
  })),
);

const tableOptions = computed(() => ({
  page: props.page,
  itemsPerPage: props.paginateBy,
}));

const tablePagination = computed(() => ({
  page: props.page,
  itemsLength: props.responseResultsCount,
  pageCount: Math.max(
    1,
    Math.ceil(props.responseResultsCount / props.paginateBy),
  ),
  pageStart: (props.page - 1) * props.paginateBy,
  pageStop: Math.min(props.page * props.paginateBy, props.responseResultsCount),
}));

function updateTableSort(sort: { id: string; desc: boolean }[] = []) {
  emit(
    "sortBy:changed",
    sort.map((item) => item.id),
  );
  emit(
    "sortDesc:changed",
    sort.map((item) => item.desc),
  );
}

function handleHeadersChange(header: { value: string }) {
  let visibleHeaders = getAllShownTableHeaders.value.map((item) => item.value);

  visibleHeaders = visibleHeaders.includes(header.value)
    ? visibleHeaders.filter((value) => value !== header.value)
    : [...visibleHeaders, header.value];

  updateTableHeaders(visibleHeaders);
}

function updateTableOptions(options: typeof tableOptions.value) {
  if (props.page !== options.page) emit("update:page", options.page);
  if (props.paginateBy !== options.itemsPerPage)
    emit("update:paginateBy", options.itemsPerPage);
}
</script>

<template>
  <section>
    <div
      class="table-top border-default bg-default flex flex-col gap-3 border-b p-3 lg:flex-row lg:items-center"
    >
      <div class="flex items-center gap-2 lg:shrink-0">
        <ExportControls />
        <MobileSearchSort />
        <HeaderControls
          class="hidden lg:inline-flex"
          :headers="translatedTableHeaders"
          :visible-headers="getAllShownTableHeaders"
          :sort-by="sortBy"
          :is-table-header-fixed="isTableHeaderFixed"
          @change="handleHeadersChange"
          @reset="resetTableHeaders"
          @toggle="updateTableHeaderFixedState(!$event)"
        />
      </div>

      <PaginationControls
        class="flex-1"
        :options="tableOptions"
        :pagination="tablePagination"
        :items-per-page-options="[10, 25, 50, 100, 250, 500, 1000]"
        :items-per-page-text="$t('frontPage.map.itemsPerPageText')"
        :page-select-text="
          $t('search.table.pageSelect', {
            current: page,
            count: tablePagination.pageCount,
          })
        "
        :go-to-text="$t('search.table.goTo')"
        :go-to-button-text="$t('search.table.goToBtn')"
        select-page-id="header-select-btn"
        @update:options="updateTableOptions"
      />
    </div>

    <div
      class="border-default overflow-hidden rounded-lg border shadow-sm"
    >
      <div
        v-if="responseResults.length"
        class="space-y-3 p-3 lg:hidden"
      >
        <article
          v-for="item in responseResults"
          :key="item.geocase_id || item.id"
          class="flex gap-3 rounded-xl border border-default bg-default p-3 shadow-sm"
        >
          <UButton
            v-if="item.images?.[0]"
            color="neutral"
            variant="ghost"
            class="size-16 shrink-0 overflow-hidden rounded-lg p-0"
            :aria-label="`${$t('search.openGallery')}: ${item.unitid || item.id}`"
            @click="$emit('open:gallery', item.images[0])"
          >
            <ImageWrapper
              :image-src="`https://geocase.eu/thumbnails/${encodeURIComponent(item.images[0])}`"
              :alt-text="item.fullscientificname || item.unitid || ''"
              width="64px"
              max-height="64px"
              :contain="false"
            />
          </UButton>
          <span
            v-else
            class="flex size-16 shrink-0 items-center justify-center rounded-lg bg-muted/40 text-dimmed"
            aria-hidden="true"
          >
            <UIcon name="i-lucide-image-off" class="size-5" />
          </span>

          <div class="min-w-0 flex-1">
            <div
              class="flex flex-wrap items-center gap-x-2 gap-y-1"
            >
              <NuxtLink
                :to="{
                  path: `specimen/${encodeURIComponent(item.geocase_id)}`,
                }"
                :title="$t('search.goToDetailView')"
                class="text-primary font-semibold break-words no-underline hover:underline"
              >
                {{ item.unitid || item.id }}
              </NuxtLink>
              <UBadge
                v-if="item.recordbasis"
                color="neutral"
                variant="soft"
                size="sm"
              >
                {{ item.recordbasis }}
              </UBadge>
            </div>
            <p
              v-if="item.fullscientificname"
              class="mt-1 break-words text-sm font-medium"
            >
              {{ item.fullscientificname }}
            </p>
            <p
              v-if="item.country || item.locality"
              class="mt-1 break-words text-sm text-muted"
            >
              {{ [item.locality, item.country].filter(Boolean).join(", ") }}
            </p>
          </div>
        </article>
      </div>
      <div
        v-else-if="isLoading"
        class="space-y-3 p-3 lg:hidden"
        aria-live="polite"
        aria-busy="true"
      >
        <USkeleton
          v-for="index in 3"
          :key="index"
          class="h-24 w-full rounded-xl"
        />
      </div>
      <div v-else class="p-3 lg:hidden">
        <SearchEmptyState />
      </div>

      <div class="hidden overflow-x-auto lg:block">
        <UTable
          id="table"
          class="w-full [&_td_a]:[font-size:inherit]"
          :class="
            isTableHeaderFixed
              ? 'min-h-80 max-h-[calc(100vh-22rem)]'
              : undefined
          "
          :data="responseResults"
          :columns="tableColumns"
          :sorting="tableSort"
          :sorting-options="{ manualSorting: true }"
          :sticky="isTableHeaderFixed ? 'header' : false"
          :loading="isLoading"
          loading-color="primary"
          loading-animation="carousel"
          :ui="{
            base:
              tableDensity === 0
                ? 'w-full min-w-[32rem] table-fixed'
                : tableDensity === 1
                  ? 'w-full min-w-[48rem] table-fixed'
                  : 'w-full min-w-[52rem] table-fixed',
            th: 'px-3 py-2',
            td: 'px-3 py-2 align-top',
            tbody: '[&>tr:nth-child(even)]:bg-muted/40',
            empty: 'p-0',
          }"
          @update:sorting="updateTableSort"
        >
          <template
            v-for="header in tableColumns"
            :key="header.accessorKey"
            #[`${header.accessorKey}-header`]="{ column }"
          >
            <UButton
              v-if="column.getCanSort()"
              :trailing-icon="
                column.getIsSorted() === 'asc'
                  ? 'i-lucide-arrow-up'
                  : column.getIsSorted() === 'desc'
                    ? 'i-lucide-arrow-down'
                    : 'i-lucide-chevrons-up-down'
              "
              :color="column.getIsSorted() ? 'primary' : 'neutral'"
              variant="ghost"
              size="sm"
              :title="header.header"
              :aria-label="header.header"
              class="-mx-2 w-full min-w-0 justify-between whitespace-nowrap text-left font-semibold"
              @click="column.toggleSorting(undefined, true)"
            >
              <span
                class="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap"
              >
                {{ header.header }}
              </span>
            </UButton>
            <span
              v-else
              :title="header.header"
              class="block overflow-hidden text-ellipsis whitespace-nowrap"
            >
              {{ header.header }}
            </span>
          </template>

          <template #preview-cell="{ row: { original: item } }">
            <UButton
              v-if="item.images?.[0]"
              color="neutral"
              variant="ghost"
              class="size-14 overflow-hidden rounded-lg p-0"
              :aria-label="`${$t('search.openGallery')}: ${item.unitid || item.id}`"
              @click="$emit('open:gallery', item.images[0])"
            >
              <ImageWrapper
                :image-src="`https://geocase.eu/thumbnails/${encodeURIComponent(item.images[0])}`"
                :alt-text="item.fullscientificname || item.unitid || ''"
                width="56px"
                max-height="56px"
                :contain="false"
              />
            </UButton>
            <span
              v-else
              class="flex size-14 items-center justify-center rounded-lg bg-muted/40 text-dimmed"
              :aria-label="$t('search.imageNoResults')"
              ><UIcon name="i-lucide-image-off" aria-hidden="true"
            /></span>
          </template>

          <template #unitid-cell="{ row: { original: item } }">
            <NuxtLink
              :to="{ path: `specimen/${encodeURIComponent(item.geocase_id)}` }"
              :title="$t('search.goToDetailView')"
              class="text-primary font-semibold no-underline hover:underline"
            >
              {{ item.unitid }}
            </NuxtLink>
          </template>

          <template #fullscientificname-cell="{ row: { original: item } }">
            <UButton
              v-if="item.mindat_id"
              :href="item.mindat_url"
              target="MindatWindow"
              color="primary"
              variant="link"
              size="sm"
              trailing-icon="i-lucide-external-link"
              class="max-w-56 p-0 whitespace-normal break-words"
              :title="$t('search.mindatLink')"
            >
              {{ item.fullscientificname }}
            </UButton>
            <UButton
              v-else-if="item.meteorite_id"
              :href="`https://www.lpi.usra.edu/meteor/metbull.php?code=${item.meteorite_id}`"
              target="MeteoriteWindow"
              color="primary"
              variant="link"
              size="sm"
              trailing-icon="i-lucide-external-link"
              class="max-w-56 p-0 whitespace-normal break-words"
              :title="$t('search.mindatLink')"
            >
              {{ item.fullscientificname }}
            </UButton>
            <span v-else>{{ item.fullscientificname }}</span>
          </template>

          <template #recordURI-cell="{ row: { original: item } }">
            <UButton
              v-if="item.recordURI"
              :href="item.recordURI"
              target="RecordWindow"
              icon="i-lucide-external-link"
              color="primary"
              variant="ghost"
              size="sm"
              :aria-label="$t('search.table.recordURI')"
              :title="item.recordURI"
            />
          </template>

          <template #stratigraphy-cell="{ row: { original: item } }">
            <ul
              v-if="item.stratigraphies"
              class="list-disc space-y-1 pl-4"
            >
              <li v-for="value in item.stratigraphies.split(';')" :key="value">
                {{ value }}
              </li>
            </ul>
          </template>

          <template #url-cell="{ row: { original: item } }">
            <UButton
              v-if="item.has_image && item.images?.[0]"
              icon="i-lucide-image"
              color="primary"
              variant="ghost"
              size="sm"
              :aria-label="$t('search.openGallery')"
              :title="$t('search.openGallery')"
              @click="$emit('open:gallery', item.images[0])"
            />
          </template>

          <template #loading>
            <div class="space-y-2 p-4">
              <USkeleton
                v-for="index in 3"
                :key="index"
                class="h-8 w-full"
              />
            </div>
          </template>

          <template #empty>
            <div class="mx-auto max-w-2xl p-6">
              <SearchEmptyState />
            </div>
          </template>
        </UTable>
      </div>
    </div>

    <div class="table-footer border-default border-t py-3">
      <PaginationControls
        :options="tableOptions"
        :pagination="tablePagination"
        :items-per-page-options="[10, 25, 50, 100, 250, 500, 1000]"
        :items-per-page-text="$t('frontPage.map.itemsPerPageText')"
        :page-select-text="
          $t('search.table.pageSelect', {
            current: page,
            count: tablePagination.pageCount,
          })
        "
        :go-to-text="$t('search.table.goTo')"
        :go-to-button-text="$t('search.table.goToBtn')"
        select-page-id="footer-select-btn"
        @update:options="updateTableOptions"
      />
    </div>
  </section>
</template>
