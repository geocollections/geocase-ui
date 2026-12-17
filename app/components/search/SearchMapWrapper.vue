<script setup>
const { t } = useI18n();
const router = useRouter();
const route = useRoute();

const view = ref("locations");
const open = ref(!window.matchMedia("(max-width: 639px)").matches);
const expanded = ref(false);

function clearArea() {
  const query = { ...route.query, page: "1" };
  delete query.wkt;
  void router.push({ path: route.path, query, hash: route.hash });
}

function toggleMap() {
  open.value = !open.value;
}
</script>

<template>
  <section
    :aria-label="t('search.tab.map')"
    class="relative isolate mx-3 mb-2 sm:mb-5 overflow-hidden rounded-xl border border-default sm:mx-6"
  >
    <div
      class="flex flex-wrap justify-between bg-muted/30 px-3 py-1 lg:px-4 lg:py-3"
    >
      <div class="flex items-center">
        <UButton
          color="neutral"
          variant="ghost"
          size="sm"
          :icon="open ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
          :label="t(open ? 'search.layout.hideMap' : 'search.layout.showMap')"
          :aria-expanded="open"
          aria-controls="search-map"
          @click="toggleMap"
        />

        <UPopover v-if="open">
          <UButton color="neutral" variant="ghost" icon="i-lucide-info" :aria-label="t('mobileSearch.mapHelp')" />
          <template #content>
            <p class="max-w-72 p-3 text-sm">{{ t("search.layout.mapNote") }}</p>
          </template>
        </UPopover>
        <UButton
          v-if="open"
          color="neutral"
          variant="ghost"
          size="sm"
          :icon="expanded ? 'i-lucide-minimize-2' : 'i-lucide-maximize-2'"
          :aria-label="
            t(expanded ? 'search.layout.reduceMap' : 'search.layout.expandMap')
          "
          :aria-pressed="expanded"
          @click="expanded = !expanded"
        />
      </div>

      <div class="flex justify-center space-x-3">
        <UButton
          v-if="route.query.wkt"
          color="error"
          variant="ghost"
          size="sm"
          icon="i-lucide-x"
          :label="t('search.layout.clearArea')"
          @click="clearArea"
        />

        <USelect v-if="open" v-model="view" :aria-label="t('search.layout.mapView')"
          :items="[
            { label: t('search.layout.locationView'), value: 'locations' },
            { label: t('search.layout.countryView'), value: 'countries' },
          ]"
          />
      </div>
    </div>
    <GeocaseMap v-show="open" :show-countries="view === 'countries'" map-id="search-map" :height-class="expanded ? 'h-[65vh]' : 'h-112.5'" />
  </section>
</template>
