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
    class="tw:relative tw:isolate tw:mx-3 tw:mb-2 tw:sm:mb-5 tw:overflow-hidden tw:rounded-xl tw:border tw:border-default tw:sm:mx-6"
  >
    <div
      class="tw:flex tw:flex-wrap tw:justify-between tw:bg-muted/30 tw:px-3 tw:py-1 tw:lg:px-4 tw:lg:py-3"
    >
      <div class="tw:flex tw:items-center">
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
            <p class="tw:max-w-72 tw:p-3 tw:text-sm">{{ t("search.layout.mapNote") }}</p>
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

      <div class="tw:flex tw:justify-center tw:space-x-3">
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
    <GeocaseMap v-show="open" :show-countries="view === 'countries'" map-id="search-map" :height="expanded ? '65vh' : '450px'" />
  </section>
</template>
