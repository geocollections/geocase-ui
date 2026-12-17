<script setup lang="ts">
import ProviderDataTree from "@/components/ProviderDataTree.vue";
defineProps<{ data: unknown }>();
const { t } = useI18n();
</script>
<template>
  <details v-if="data" class="group mt-8 min-w-0 overflow-hidden rounded-[20px] border border-default bg-default shadow-sm">
    <summary class="flex cursor-pointer list-none items-center justify-between gap-3 px-6 py-5 font-semibold text-highlighted marker:hidden">
      {{ t("detail.dataFromProvider") }}
      <UIcon name="i-lucide-chevron-down" class="size-5 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
    </summary>
    <div class="max-h-125 overflow-auto border-t border-default p-5">
      <ProviderDataTree :data="data" />
    </div>
  </details>
</template>
