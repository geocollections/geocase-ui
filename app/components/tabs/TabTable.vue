<script setup lang="ts">
import type { TableColumn } from "@nuxt/ui";
import { sourceFieldNames } from "~/services/SearchService";
import { useSearchStore, type SearchResult } from "~/stores/search";
import ImageWrapper from "~/components/image/ImageWrapper.vue";
import SearchEmptyState from "~/components/search/SearchEmptyState.vue";
import ExportControls from "~/components/tables/ExportControls.vue";
import HeaderControls from "~/components/tables/HeaderControls.vue";
import PaginationControls from "~/components/tables/PaginationControls.vue";

const props = defineProps<{
  responseResults: SearchResult[];
  responseResultsCount: number;
  page: number;
  paginateBy: number;
  isLoading?: boolean;
}>();

const emit = defineEmits<{
  "update:page": [page: number];
  "update:paginateBy": [size: number];
  "open:gallery": [image: string];
}>();

const { t, te } = useI18n();
const search = useSearchStore();
const route = useRoute();
const router = useRouter();
const sortField = computed(() => search.sortBy[0]);
const descending = computed(() => search.sortDesc[0] ?? false);

function updateSort(field?: string, desc = false) {
  void router.push({
    path: route.path,
    query: {
      ...route.query,
      page: "1",
      sort_by: field,
      sort_desc: field ? String(desc) : undefined,
    },
    hash: route.hash,
  });
}

function toggleSort(field: string) {
  if (sortField.value !== field) updateSort(field);
  else if (!descending.value) updateSort(field, true);
  else updateSort();
}

const container = useTemplateRef("container");
const width = ref(0);
let observer: ResizeObserver;
onMounted(() => {
  if (!search.allFieldNames?.length) search.getAllFieldNames();
  observer = new ResizeObserver(([entry]) => {
    if (entry) width.value = entry.contentRect.width;
  });
  observer.observe(container.value!);
});
onBeforeUnmount(() => observer.disconnect());

const defaultMinWidth = {
  unitid: 0,
  images: 0,
  fullscientificname: 0,
  country: 448,
  locality: 576,
  collectioncode: 768,
  highertaxon: 1024,
  recordbasis: 1280,
};
const fieldNames = computed(() => {
  const fields = search.allFieldNames?.length
    ? search.allFieldNames
    : sourceFieldNames(props.responseResults[0] ?? {});
  return fields.filter(key => !["stratigraphy", "stratigraphytext", "stratigraphytexts"].includes(key));
});
const selected = ref<string[]>();
const visibleFields = computed(() => {
  if (selected.value) {
    const fields = selected.value.filter(key => key !== "images");
    if (selected.value.includes("images")) fields.splice(1, 0, "images");
    return fields;
  }
  const defaults = Object.entries(defaultMinWidth)
    .filter(([key, minWidth]) => width.value >= minWidth && fieldNames.value.includes(key))
    .map(([key]) => key);
  return defaults.length ? defaults : fieldNames.value.slice(0, 2);
});

function fieldLabel(key: string) {
  if (key === "stratigraphies") return t("search.table.stratigraphy");
  return te("search.table." + key) ? t("search.table." + key) : key;
}

function stratigraphyTerms(value: unknown) {
  return (Array.isArray(value) ? value : [value])
    .flatMap(term => typeof term === "string" ? term.split(";") : [])
    .map(term => term.trim())
    .filter(Boolean);
}

const headers = computed(() => fieldNames.value.map(value => ({ value, text: fieldLabel(value) })));
const visibleHeaders = computed(() => visibleFields.value.map(value => ({ value, text: fieldLabel(value) })));

function toggleField(key: string) {
  const fields = [...visibleFields.value];
  const index = fields.indexOf(key);
  if (index >= 0) fields.splice(index, 1);
  else if (key === "unitid") fields.unshift(key);
  else fields.push(key);
  selected.value = fields;
}

const columns = computed<TableColumn<SearchResult>[]>(() =>
  visibleHeaders.value.map(({ value, text }) => ({
    id: value,
    header: text,
    accessorKey: value,
    meta: value === "images" ? { class: { th: "w-20 @md:w-24" } } : undefined,
  })),
);

function nameLink(item: SearchResult) {
  if (item.mindat_id) return item.mindat_url;
  if (item.meteorite_id) return "https://www.lpi.usra.edu/meteor/metbull.php?code=" + item.meteorite_id;
}

const paginationProps = computed(() => {
  const pageCount = Math.max(1, Math.ceil(props.responseResultsCount / props.paginateBy));
  return {
    options: { page: props.page, itemsPerPage: props.paginateBy },
    pagination: { pageCount },
    itemsPerPageOptions: search.paginateByItems.map(item => item.value),
    itemsPerPageText: t("frontPage.map.itemsPerPageText"),
    pageSelectText: t("search.table.pageSelect", { current: props.page, count: pageCount }),
    goToText: t("search.table.goTo"),
    goToButtonText: t("search.table.goToBtn"),
  };
});

function updateTableOptions({ page, itemsPerPage }: { page: number; itemsPerPage: number }) {
  if (page !== props.page) emit("update:page", page);
  if (itemsPerPage !== props.paginateBy) emit("update:paginateBy", itemsPerPage);
}
</script>

<template>
  <section ref="container" class="@container">
    <div class="table-top flex flex-wrap items-center justify-between gap-2 border-b border-default p-2 @lg:px-3">
      <div class="flex min-w-0 flex-wrap items-center gap-1.5">
        <ExportControls :headers="visibleHeaders" />
        <HeaderControls
          :headers="headers"
          :selected="visibleFields"
          @toggle="toggleField"
          @reset="selected = undefined"
        />
      </div>
      <PaginationControls
        v-bind="paginationProps"
        class="ms-auto"
        select-page-id="header-select-btn"
        @update:options="updateTableOptions"
      />
    </div>

    <UTable
      id="table"
      :data="responseResults"
      :columns="columns"
      :style="{ '--table-width': selected ? visibleFields.length * 8 + 'rem' : '100%' }"
      :loading="isLoading"
      :ui="{
        base: 'w-full min-w-(--table-width) table-fixed',
        th: 'truncate px-1 @md:px-2',
        td: 'truncate px-1 py-2 @md:px-2',
      }"
    >
      <template v-for="{ value, text } in visibleHeaders" :key="value" #[`${value}-header`]>
        <button
          type="button"
          class="flex w-full cursor-pointer items-center gap-1 rounded-sm text-left hover:text-primary focus-visible:outline-inset"
          :class="{ 'text-primary': sortField === value }"
          :title="t('mobileSearch.sortBy') + ' ' + text"
          :aria-pressed="sortField === value"
          :aria-description="sortField === value ? t(descending ? 'mobileSearch.descending' : 'mobileSearch.ascending') : undefined"
          @click="toggleSort(value)"
        >
          <span class="truncate">{{ text }}</span>
          <UIcon
            :name="sortField !== value ? 'i-lucide-arrow-up-down' : descending ? 'i-lucide-arrow-down' : 'i-lucide-arrow-up'"
            class="size-3.5 shrink-0"
            :class="{ 'text-muted': sortField !== value }"
            aria-hidden="true"
          />
        </button>
      </template>

      <template #unitid-cell="{ row: { original: item } }">
        <NuxtLink
          :to="{ path: 'specimen/' + encodeURIComponent(item.geocase_id) }"
          :title="t('search.goToDetailView')"
          class="font-semibold text-primary hover:underline"
        >
          {{ item.unitid || item.id || item.geocase_id }}
        </NuxtLink>
      </template>

      <template #stratigraphies-cell="{ row: { original: item } }">
        <ul v-if="item.stratigraphies" class="list-disc ps-4 marker:text-muted">
          <li v-for="(term, index) in stratigraphyTerms(item.stratigraphies)" :key="index">
            <span class="block truncate" :title="term">{{ term }}</span>
          </li>
        </ul>
      </template>

      <template #fullscientificname-cell="{ row: { original: item } }">
        <a
          v-if="nameLink(item)"
          :href="nameLink(item)"
          target="_blank"
          rel="noopener noreferrer"
          class="text-primary hover:underline"
        >{{ item.fullscientificname }}</a>
        <template v-else>{{ item.fullscientificname }}</template>
      </template>

      <template #images-cell="{ row: { original: item } }">
        <div class="flex size-11">
          <UButton
            v-if="item.images?.[0]"
            color="neutral"
            variant="ghost"
            class="size-full overflow-hidden p-0"
            :aria-label="t('search.openGallery') + ': ' + (item.unitid || item.id)"
            @click="emit('open:gallery', item.images[0])"
          >
            <ImageWrapper
              :image-src="'https://geocase.eu/thumbnails/' + encodeURIComponent(item.images[0])"
              :alt-text="item.fullscientificname || item.unitid || ''"
              width="44px"
              max-height="44px"
              :contain="false"
            />
          </UButton>
        </div>
      </template>

      <template #empty>
        <SearchEmptyState />
      </template>
    </UTable>

    <PaginationControls
      v-bind="paginationProps"
      class="table-footer justify-between border-t border-default p-2 @lg:justify-end @lg:px-3"
      select-page-id="footer-select-btn"
      @update:options="updateTableOptions"
    />
  </section>
</template>
