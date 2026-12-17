<script setup>
import { computed } from "vue";
import { useSearchStore } from "@/stores/search";
import ActiveSearchFilters from "./ActiveSearchFilters.vue";
const search = useSearchStore();
const route = useRoute();
const filterIds = computed(() => {
  const ids = search.searchIds.filter((id) => {
    const value = search.search[id]?.value;
    return value != null && String(value).trim() !== "";
  });
  if (route.query.wkt) ids.push("wkt");
  return ids;
});
</script>

<template>
  <header class="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
    <slot />
    <ActiveSearchFilters v-if="filterIds.length" :filter-ids="filterIds" />
  </header>
</template>
