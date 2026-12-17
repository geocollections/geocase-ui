<script setup lang="ts">
import { useI18n } from "vue-i18n";

defineProps<{ expanded: boolean }>();
const { t } = useI18n();
</script>

<template>
  <button
    type="button"
    aria-controls="search-filters-panel"
    :aria-expanded="expanded"
    :aria-label="t(expanded ? 'search.hideFilters' : 'search.openFilters')"
    :title="t(expanded ? 'search.hideFilters' : 'search.showFilters')"
    class="order-last flex w-11 shrink-0 cursor-pointer flex-col items-center justify-center gap-3 self-stretch border-x border-default bg-default text-geocase-700 transition-colors hover:bg-geocase-50 focus-visible:-outline-offset-3 lg:w-9"
  >
    <template v-if="!expanded">
      <UIcon name="i-lucide-sliders-horizontal" class="size-5" />
      <span class="text-sm font-semibold [writing-mode:vertical-rl]">{{ t("search.openFilters") }}</span>
    </template>
    <UIcon
      :name="expanded ? 'i-lucide-chevron-left' : 'i-lucide-chevron-right'"
      class="size-5"
    />
  </button>
</template>
