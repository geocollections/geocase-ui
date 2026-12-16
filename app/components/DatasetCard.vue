<script setup lang="ts">
import type { CatalogDataset } from "@/utils/datasetCatalog";

defineProps<{ item: CatalogDataset; number: number }>();
const { t } = useI18n();
const { localePath } = useAppNavigation();
</script>

<template>
  <li class="dataset-card relative flex min-h-48 min-w-0 flex-col rounded-2xl border border-home-border bg-white p-6 shadow-sm transition-colors duration-200 hover:bg-[#eaf0e9] focus-within:bg-[#eaf0e9]">
    <div class="flex items-baseline justify-between gap-2">
      <span class="text-xs font-extrabold tracking-widest text-home-link uppercase">{{ t("datasetDetail.title") }}</span>
      <span class="text-xl font-bold text-slate-300">{{ String(number).padStart(2, "0") }}</span>
    </div>
    <h3 class="mt-4 break-words text-lg leading-snug font-bold">
      <NuxtLink :to="localePath('/dataset/' + item.dataset_guid)" class="hover:text-home-link after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-home-link">
        {{ item.title }}
      </NuxtLink>
    </h3>
    <p v-if="item.organisation_name" class="mt-2 break-words text-sm text-home-muted">{{ item.organisation_name }}</p>
    <p v-if="item.description" class="mt-3 line-clamp-3 break-words text-sm leading-6 text-home-muted">{{ item.description }}</p>
  </li>
</template>
