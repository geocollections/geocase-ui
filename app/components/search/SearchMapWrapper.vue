<script setup>
const { t } = useI18n();

const view = ref("locations");
const open = ref(!window.matchMedia("(max-width: 639px)").matches);

const toggleLabel = computed(() => t(open.value ? "search.layout.hideMap" : "search.layout.showMap"));
</script>

<template>
  <section :aria-label="t('search.tab.map')">
    <div class="flex items-center border-y border-default bg-default">
      <button
        type="button"
        aria-controls="search-map"
        :aria-expanded="open"
        :aria-label="toggleLabel"
        :title="toggleLabel"
        class="flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-3 self-stretch text-geocase-700 transition-colors hover:bg-geocase-50 focus-visible:-outline-offset-3 lg:min-h-9"
        @click="open = !open"
      >
        <template v-if="!open">
          <UIcon name="i-lucide-map" class="size-5" />
          <span class="text-sm font-semibold">{{ toggleLabel }}</span>
        </template>
        <UIcon :name="open ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'" class="size-5" />
      </button>
      <USelect
        v-if="open"
        v-model="view"
        class="mr-2"
        variant="ghost"
        :aria-label="t('search.layout.mapView')"
        :items="[
          { label: t('search.layout.locationView'), value: 'locations' },
          { label: t('search.layout.countryView'), value: 'countries' },
        ]"
      />
    </div>
    <GeocaseMap v-show="open" :show-countries="view === 'countries'" map-id="search-map" />
  </section>
</template>
