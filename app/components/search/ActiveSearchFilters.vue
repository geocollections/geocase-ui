<script setup>
const { t } = useI18n();
const queryStore = useQueryStore();
const { removeFilter } = queryStore;
const { activeFilters } = storeToRefs(queryStore);

const activeFiltersNormalized = computed(() => {
  const filters = [];
  for (const { id, value } of activeFilters.value) {
    const normalizedId = id.replace(/_/g, " ");
    const capitalizedId = normalizedId.charAt(0).toUpperCase() + normalizedId.slice(1);
    if (Array.isArray(value)) {
      filters.push({id, value: `${capitalizedId}: ${value.join(", ")}`})
      continue;
    }
    if (id === "has_image") {
      filters.push({id, value: "Show only records with images"})
    }
    if (id === "has_map") {
      filters.push({id, value: "Show only georeferenced data"})
    }
  }
  return filters;
})

console.log(activeFiltersNormalized.value);

</script>

<template>
  <section
    v-if="activeFilters.length"
    :aria-label="t('search.activeFilters.title')"
    class="border-default mx-3 mb-2 border-t pt-2 sm:mx-6 sm:mb-5 sm:pt-4"
  >
    <div class="mb-2.5 hidden items-center sm:flex gap-2 text-muted">
      <UIcon name="i-lucide-list-filter" class="size-4" aria-hidden="true" />
      <span class="text-xs font-semibold tracking-wide"> {{ t("search.activeFilters.title") }} </span>
      <UBadge color="neutral" variant="soft" size="sm">
          {{ activeFilters.length }}
      </UBadge>
    </div>

    <ul class="m-0 flex list-none flex-wrap gap-2 p-0">
      <li v-for="filter of activeFiltersNormalized"
        :key="filter.id"
        class="flex max-w-full items-center gap-1 rounded border bg-muted py-1 pr-1 pl-3 text-sm text-secondary"
      >
        <span class="text-muted wrap-break-words"> {{ filter.value }} </span>
        <UButton
          icon="i-lucide-x"
          color="neutral"
          variant="ghost"
          size="xs"
          class="shrink-0 rounded hover:bg-white"
          :aria-label="
            t('search.activeFilters.remove', { field: filter.id })
          "
          @click="removeFilter(filter.id)"
        />
      </li>
    </ul>
  </section>
</template>
