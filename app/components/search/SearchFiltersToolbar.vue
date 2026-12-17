<script setup>
import { useI18n } from "vue-i18n";
const { t } = useI18n();
</script>

<template>
  <div
    class="sticky top-16 z-20 -mx-3 mb-3 flex items-center gap-3 border-b border-default bg-default/95 px-3 py-2 backdrop-blur sm:-mx-5 sm:px-5"
  >
    <span class="hidden text-sm text-muted sm:block">{{
      t("search.filtersHint")
    }}</span>
  </div>
</template>
