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

  const data = await $fetch<{ hits: { total: { value: number }; hits: SpecimenHit[] } }>("/opensearch",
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
  <section class="grid h-full w-[min(300px,calc(100vw_-_40px))] grid-rows-[auto_auto_minmax(0,1fr)_auto] font-sans text-sm text-default" :aria-label="popup.title">
    <h3 class="truncate bg-geocase-100 py-3 pr-10 pl-4 text-base font-semibold text-geocase-900" :title="popup.title">
      {{ popup.title }}
    </h3>
    <UInput v-model="popup.query" type="search" icon="i-lucide-search" class="mx-3 my-2"
      :aria-label="t('a11y.searchPointRecords')" :placeholder="t('a11y.searchPointRecords')" />

    <div class="min-h-0 overflow-y-auto px-3 pb-2">
      <ul class="space-y-1">
        <li v-for="({ _source: record }, i) in popup.hits" :key="start + i">
          <component
            :is="record.geocase_id ? 'a' : 'div'"
            :href="record.geocase_id ? localePath('/specimen/' + encodeURIComponent(record.geocase_id)) : undefined"
            class="block rounded-lg border border-default px-3 py-2 wrap-anywhere"
            :class="{ 'text-primary hover:border-primary focus-visible:outline-primary': record.geocase_id }"
          >
            <strong class="block font-semibold">{{ record.fullscientificname || t("a11y.unidentifiedSpecimen") }}</strong>
            <span class="text-xs text-muted">{{ record.geocase_id || record.unitid }}</span>
          </component>
        </li>
      </ul>
    </div>

    <footer class="flex min-h-12 items-center justify-between gap-2 border-t border-default px-3">
      <span class="text-xs text-muted" aria-live="polite">
        {{ popup.total ? t("a11y.specimenRange", { start: start + 1, end: start + popup.hits.length, total: popup.total }, popup.hits.length) : "" }}
      </span>
      <div class="flex gap-1">
        <UButton color="neutral" variant="outline" icon="i-lucide-chevron-left" :aria-label="t('a11y.previousPage')" :disabled="popup.page === 0" @click="popup.page--" />
        <UButton color="neutral" variant="outline" icon="i-lucide-chevron-right" :aria-label="t('a11y.nextPage')" :disabled="start + pageSize >= popup.total" @click="popup.page++" />
      </div>
    </footer>
  </section>
</template>
