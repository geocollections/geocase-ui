<script setup lang="ts">
import DatasetCard from "@/components/DatasetCard.vue";
import { useAsyncData, useRouter } from "#imports";
import { $fetch } from "ofetch";
import { useI18n } from "vue-i18n";
import { useAppNavigation } from "@/composables/useAppNavigation";
import { parseDatasetCatalog } from "@/utils/datasetCatalog";

definePageMeta({ name: "Datasets", path: "/:locale(en|ee|de)?/dataset" });
const { t } = useI18n();
const { localePath } = useAppNavigation();
const { data: catalog, status: catalogStatus, error: catalogError, refresh: refreshCatalog } = useAsyncData("dataset-catalog", async () => parseDatasetCatalog({ data: await $fetch<unknown>("/catalog/datasets", { responseType: "json" }) }));
const route = useRoute();
const router = useRouter();
const datasetSearch = computed({
  get: () => typeof route.query.q === "string" ? route.query.q : "",
  set: (value: string) => {
    void router.replace({ path: route.path, query: { ...route.query, q: value || undefined }, hash: route.hash });
  },
});
const filteredCatalog = computed(() => {
  const terms = datasetSearch.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return (catalog.value ?? []).filter((item) => {
    const text = [item.title, item.organisation_name, item.description, item.keywords].filter(Boolean).join(" ").toLocaleLowerCase();
    return terms.every((term) => text.includes(term));
  });
});
useHead(() => ({ title: t("datasetsPage.title") }));
</script>

<template>
  <article class="mx-auto w-full min-w-0 max-w-6xl px-4 py-8 text-home-ink sm:px-6 sm:py-12">
    <header class="relative overflow-hidden rounded-3xl bg-home-banner p-6 sm:p-10 lg:p-12">
      <img src="https://files.geocollections.info/img/geocase/front_page/geocase_landing2.jpg" alt="" aria-hidden="true" class="absolute inset-0 size-full object-cover" />
      <div class="absolute inset-0 bg-linear-to-r from-home-banner/95 via-home-banner/90 to-home-banner/60" aria-hidden="true" />
      <div class="relative grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,23rem)] lg:gap-10">
        <div>
          <h1 class="text-[clamp(2.25rem,5vw,4rem)] leading-[1.06] font-bold tracking-[-0.045em]">{{ t("datasetsPage.title") }}</h1>
          <p class="mt-5 max-w-2xl text-base leading-7 text-home-muted sm:text-lg sm:leading-8">{{ t("datasetsPage.description") }}</p>
          <NuxtLink :to="localePath('/search')" class="mt-7 inline-flex min-h-11 items-center gap-3 rounded-xl bg-home-hero px-5 py-3 font-bold text-white transition-colors hover:bg-home-link focus-visible:outline-2 focus-visible:outline-offset-4">
            {{ t("aboutPage.explore") }}<UIcon name="i-lucide-arrow-up-right" aria-hidden="true" />
          </NuxtLink>
        </div>
      <div class="w-full min-w-0 rounded-2xl bg-white/85 p-5 sm:p-6">
        <label for="dataset-search" class="mb-2 block text-sm font-semibold">{{ t("datasetFilter.label") }}</label>
        <div class="flex gap-2">
          <UInput id="dataset-search" v-model="datasetSearch" type="search" icon="i-lucide-search" :placeholder="t('datasetFilter.placeholder')" class="min-w-0 flex-1" size="lg" />
          <UButton v-if="datasetSearch" color="neutral" variant="outline" icon="i-lucide-x" :aria-label="t('datasetFilter.clear')" @click="datasetSearch = ''" />
        </div>
        <p v-if="catalogStatus === 'success'" role="status" aria-live="polite" class="mt-3 text-sm text-home-muted">{{ t("datasetFilter.count", { shown: filteredCatalog.length, total: catalog?.length ?? 0 }) }}</p>
      </div>
      </div>
    </header>

    <section class="py-10 sm:py-12" aria-labelledby="datasets-title">
      <h2 id="datasets-title" class="text-2xl font-bold tracking-tight sm:text-3xl">{{ t("datasetsPage.browseTitle") }}</h2>
      <p class="mt-3 max-w-2xl leading-7 text-home-muted">{{ t("datasetsPage.browseDescription") }}</p>

      <div class="mt-6 grid gap-3">
        <p v-if="catalogStatus === 'pending'" role="status">{{ t("datasetsPage.loading") }}</p>
        <div v-if="catalogError" role="alert" class="rounded-2xl bg-home-surface p-5">
          <p>{{ t("datasetDetail.catalogError") }}</p>
          <UButton class="mt-3" @click="refreshCatalog()">{{ t("datasetsPage.retry") }}</UButton>
        </div>
        <p v-if="catalogStatus === 'success' && !catalog?.length">{{ t("datasetsPage.empty") }}</p>
        <p v-if="catalogStatus === 'success' && catalog?.length && !filteredCatalog.length">{{ t("datasetFilter.noMatches") }}</p>
      </div>

      <ul class="mt-6 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
        <DatasetCard v-for="(item, index) in filteredCatalog" :key="item.dataset_guid" :item="item" :number="index + 1" />
      </ul>
    </section>

    <section class="rounded-3xl bg-home-surface p-6 sm:p-9" aria-labelledby="datasets-explanation">
      <div class="flex items-start gap-4">
        <UIcon name="i-lucide-info" class="mt-1 size-6 shrink-0 text-home-link" aria-hidden="true" />
        <div class="min-w-0">
          <h2 id="datasets-explanation" class="text-xl font-bold tracking-tight">{{ t("datasetsPage.explanationTitle") }}</h2>
          <div class="mt-4 grid gap-4 leading-7 text-home-muted">
            <p>{{ t("datasetsPage.explanation") }}</p>
            <p>{{ t("datasetsPage.institutionExplanation") }}</p>
            <p>{{ t("datasetsPage.usageExplanation") }}</p>
          </div>
        </div>
      </div>
    </section>
  </article>
</template>
