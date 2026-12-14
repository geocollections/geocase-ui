<script setup lang="ts">
import { debounce } from "lodash";

const props = defineProps<{
  lon: number;
  lat: number;
}>();
const { t } = useI18n();
const { localePath } = useAppNavigation();
const pageSize = 5;
type SpecimenHit = {
  _source: {
    geocase_id?: string;
    unitid?: string;
    locality?: string;
    fullscientificname?: string;
  };
};

const popup = shallowReactive<{
  query: string;
  page: number;
  hits: SpecimenHit[];
  title?: string;
  total: number;
}>({ query: "", page: 0, hits: [], total: 0 });

const start = computed(() => popup.page * pageSize);

async function search() {
  const term = popup.query.trim();
  const filter: Record<string, unknown>[] = [
    { term: { latitude: props.lat } },
    { term: { longitude: props.lon } },
  ];

  if (term) {
    const fields = ["geocase_id", "unitid", "fullscientificname"];
    filter.push({
      bool: {
        should: fields.map(field => ({ wildcard: { [field]: { value: `*${term}*`, case_insensitive: true } } })),
        minimum_should_match: 1,
      },
    });
  }

  const data = await $fetch<{ hits: { total: { value: number }; hits: SpecimenHit[] } }>("https://api.geocase.eu/v1/opensearch/search",
    {
      method: "POST",
      body: {
        query: { bool: { filter } },
        size: pageSize,
        from: start.value,
        track_total_hits: true,
        _source: ["geocase_id", "unitid", "locality", "fullscientificname"],
      },
    },
  );

  popup.total = data.hits.total.value;
  popup.hits = data.hits.hits;
  return data.hits.hits;
}

onMounted(async () => {
  const data = await search();
  popup.title ??= data[0]?._source.locality || `${props.lat.toFixed(4)}°, ${props.lon.toFixed(4)}°`;
})

watch(() => popup.query, debounce(() => {
  popup.page = 0;
  return search();
}, 300));

watch(
  [
    () => popup.page,
    () => props.lon,
    () => props.lat,
  ],
  () => search(),
);
</script>

<template>
  <section class="tw:grid tw:h-full tw:w-[min(300px,calc(100vw_-_40px))] tw:grid-rows-[auto_auto_minmax(0,1fr)_auto] tw:font-sans tw:text-sm tw:text-default" :aria-label="popup.title">
    <h3 class="tw:truncate tw:bg-geocase-100 tw:py-3 tw:pr-10 tw:pl-4 tw:text-base tw:font-semibold tw:text-geocase-900" :title="popup.title">
      {{ popup.title }}
    </h3>
    <UInput v-model="popup.query" type="search" icon="i-lucide-search" class="tw:mx-3 tw:my-2"
      :aria-label="t('a11y.searchPointRecords')" :placeholder="t('a11y.searchPointRecords')" />

    <div class="tw:min-h-0 tw:overflow-y-auto tw:px-3 tw:pb-2">
      <ul class="tw:space-y-1">
        <li v-for="({ _source: record }, i) in popup.hits" :key="start + i">
          <component
            :is="record.geocase_id ? 'a' : 'div'"
            :href="record.geocase_id ? localePath('/specimen/' + encodeURIComponent(record.geocase_id)) : undefined"
            class="tw:block tw:rounded-lg tw:border tw:border-default tw:px-3 tw:py-2 tw:wrap-anywhere"
            :class="{ 'tw:text-primary tw:hover:border-primary tw:focus-visible:outline-primary': record.geocase_id }"
          >
            <strong class="tw:block tw:font-semibold">{{ record.fullscientificname || t("a11y.unidentifiedSpecimen") }}</strong>
            <span class="tw:text-xs tw:text-muted">{{ record.geocase_id || record.unitid }}</span>
          </component>
        </li>
      </ul>
    </div>

    <footer class="tw:flex tw:min-h-12 tw:items-center tw:justify-between tw:gap-2 tw:border-t tw:border-default tw:px-3">
      <span class="tw:text-xs tw:text-muted" aria-live="polite">
        {{ popup.total ? t("a11y.specimenRange", { start: start + 1, end: start + popup.hits.length, total: popup.total }, popup.hits.length) : "" }}
      </span>
      <div class="tw:flex tw:gap-1">
        <UButton color="neutral" variant="outline" icon="i-lucide-chevron-left" :aria-label="t('a11y.previousPage')" :disabled="popup.page === 0" @click="popup.page--" />
        <UButton color="neutral" variant="outline" icon="i-lucide-chevron-right" :aria-label="t('a11y.nextPage')" :disabled="start + pageSize >= popup.total" @click="popup.page++" />
      </div>
    </footer>
  </section>
</template>
