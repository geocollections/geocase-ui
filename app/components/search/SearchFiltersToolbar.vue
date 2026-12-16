<script setup>
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { useSearchStore } from "@/stores/search";
import { useSettingsStore } from "@/stores/settings";
const { t } = useI18n();
const search = useSearchStore();
const settings = useSettingsStore();
const filterCount = computed(
  () =>
    search.searchIds.filter((id) => {
      const value = search.search[id]?.value;
      return value != null && String(value).trim() !== "";
    }).length,
);
</script>

<template>
  <div
    class="sticky top-16 z-20 -mx-3 mb-3 flex items-center gap-3 border-b border-default bg-default/95 px-3 py-2 backdrop-blur sm:-mx-5 sm:px-5"
  >
    <UButton
      id="search-filters-toggle"
      icon="i-lucide-sliders-horizontal"
      :trailing-icon="
        settings.searchDrawer ? 'i-lucide-chevron-left' : 'i-lucide-chevron-right'
      "
      color="primary"
      variant="solid"
      size="lg"
      class="min-h-11 flex-1 justify-center sm:flex-none"
      :aria-label="t('search.openFilters')"
      :aria-expanded="settings.searchDrawer"
      aria-controls="search-filters-panel"
      :aria-describedby="filterCount ? 'search-filter-count' : undefined"
      @click="settings.updateSearchDrawerState(!settings.searchDrawer)"
    >
      <span>{{ t("search.openFilters") }}</span>
      <span
        v-if="filterCount"
        id="search-filter-count"
        class="inline-flex min-w-6 items-center justify-center rounded-full bg-white/20 px-1.5 text-sm"
        :aria-label="t('search.activeFilterCount', { count: filterCount })"
        >{{ filterCount }}</span
      >
    </UButton>
    <span class="hidden text-sm text-muted sm:block">{{
      t("search.filtersHint")
    }}</span>
  </div>
</template>
