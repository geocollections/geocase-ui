<script setup lang="ts">
import { useAsyncData, useRouter } from "#imports";
import { $fetch } from "ofetch";
import { useI18n } from "vue-i18n";
import PartnersMap from "@/components/PartnersMap.vue";
import type { CatalogInstitution } from "@/utils/institutionCatalog";
const { data: institutions, status, error, refresh } = await useAsyncData("institution-catalog", () => $fetch<CatalogInstitution[]>("/catalog/institutions"), { default: () => [] });
const mappedInstitutions = computed(() => filteredInstitutions.value.flatMap((item) => item.coordinates ? [{ id: item.id, name: item.name, url: item.url, coordinates: item.coordinates as [number, number] }] : []));
const { t } = useI18n();
const { localePath } = useAppNavigation();
const route = useRoute();
const router = useRouter();
const institutionSearch = computed({
  get: () => typeof route.query.q === "string" ? route.query.q : "",
  set: (value: string) => {
    void router.replace({ path: route.path, query: { ...route.query, q: value || undefined }, hash: route.hash });
  },
});
const filteredInstitutions = computed(() => {
  const terms = institutionSearch.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return institutions.value.filter((item) => {
    const country = item.countryKey ? t(`partnersPage.countries.${item.countryKey}`) : "";
    const text = [item.name, item.country, country, item.description].join(" ").toLocaleLowerCase();
    return terms.every((term) => text.includes(term));
  });
});
definePageMeta({
  name: "Institutions",
  path: "/:locale(en|ee|de)?/institution",
  alias: "/:locale(en|ee|de)?/partners_and_providers",
  layout: "default",
});
useHead(() => ({ title: t("partnersPage.pageTitle") }));

const organizations = [
  { name: "CETAF", logoFile: "cetaf.png", url: "https://cetaf.org" },
  { name: "DiSSCo Research Infrastructure", logoFile: "dissco-logo.png", url: "https://dissco.eu" },
  { name: "Biodiversity Information Standards", logoFile: "tdwg.png", url: "https://tdwg.org" },
  { name: "Global Biodiversity Information Facility", logoFile: "gbif.png", url: "https://gbif.org" },
  { name: "BioCASe", logoFile: "biocase.png", url: "https://biocase.org" },
  { name: "Botanic Garden and Botanical Museum Berlin", logoFile: "bgbm.png", url: "https://bgbm.org" },
] as const;

const countryCount = computed(() => new Set(institutions.value.map((institution) => institution.country)).size);
</script>

<template>
  <article class="mx-auto w-full max-w-6xl px-4 py-8 text-home-ink sm:px-6 sm:py-12">
    <header class="grid overflow-hidden rounded-3xl bg-[#eaf0e9] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div class="p-6 sm:p-10 lg:p-12">
        <p class="mb-4 inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 text-xs font-extrabold tracking-[0.12em] text-home-link uppercase">
          <span class="size-2 rounded-full bg-geocase" aria-hidden="true" />
          {{ t("partnersPage.eyebrow") }}
        </p>
        <h1 class="text-[clamp(2.8rem,5vw,4.6rem)] leading-[1.06] font-bold tracking-[-0.045em]">{{ t("header.partners") }}</h1>
        <p class="text-home-muted mt-5 text-base leading-7 sm:text-lg sm:leading-8">
          {{ t("partnersPage.heroDescription") }}
        </p>
        <UBadge color="neutral" variant="soft" size="lg" class="mt-7">
          {{ t("partnersPage.summary", { partners: institutions.length, countries: countryCount }) }}
        </UBadge>
        <div class="mt-7 w-full min-w-0 rounded-2xl bg-white/85 p-5 sm:p-6">
          <label for="institution-search" class="mb-2 block text-sm font-semibold">{{ t("institutionFilter.label") }}</label>
          <div class="flex gap-2">
            <UInput id="institution-search" v-model="institutionSearch" type="search" icon="i-lucide-search" :placeholder="t('institutionFilter.placeholder')" class="min-w-0 flex-1" size="lg" />
            <UButton v-if="institutionSearch" color="neutral" variant="outline" icon="i-lucide-x" :aria-label="t('institutionFilter.clear')" @click="institutionSearch = ''" />
          </div>
          <p v-if="status === 'success'" role="status" aria-live="polite" class="mt-3 text-sm text-home-muted">{{ t("institutionFilter.count", { shown: filteredInstitutions.length, total: institutions.length }) }}</p>
        </div>
      </div>
      <div class="p-4 pt-0 sm:p-6 sm:pt-0 lg:p-6">
        <ClientOnly>
          <PartnersMap v-if="mappedInstitutions.length" :key="mappedInstitutions.map((item) => item.id).join(',')" :institutions="mappedInstitutions" class="h-full min-h-80 overflow-hidden rounded-2xl lg:min-h-112" />
        </ClientOnly>
      </div>
    </header>

    <section class="py-12 sm:py-16" aria-labelledby="partner-institutions">
      <p class="text-home-muted text-xs font-extrabold tracking-[0.16em] uppercase">{{ t("partnersPage.networkEyebrow") }}</p>
      <h2 id="partner-institutions" class="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{{ t("partnersPage.institutionsTitle") }}</h2>
      <p v-if="status === 'pending'" role="status" class="mt-5">{{ t("institutionsCatalog.loading") }}</p>
      <div v-if="error" role="alert" class="mt-5">
        <p>{{ t("institutionsCatalog.error") }}</p>
        <UButton @click="refresh()">{{ t("partnersPage.retry") }}</UButton>
      </div>
      <p v-if="status === 'success' && !institutions.length" class="mt-5">{{ t("institutionsCatalog.empty") }}</p>
      <p v-if="status === 'success' && institutions.length && !filteredInstitutions.length" class="mt-5 text-home-muted">{{ t("institutionFilter.noMatches") }}</p>
      <div class="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div
          v-for="(institution, index) in filteredInstitutions"
          :key="institution.id"
          class="institution-card relative flex min-h-48 min-w-0 flex-col rounded-2xl border border-home-border bg-white p-6 shadow-sm transition-colors duration-200 hover:bg-[#eaf0e9] focus-within:bg-[#eaf0e9]"
        >
          <div class="flex items-baseline justify-between gap-2">
            <span class="text-xs font-extrabold tracking-widest text-home-link uppercase">{{ institution.countryKey ? t(`partnersPage.countries.${institution.countryKey}`) : institution.country }}</span>
            <span class="text-xl font-bold text-slate-300">{{ String(index + 1).padStart(2, "0") }}</span>
          </div>
          <h3 class="mt-4 text-lg leading-snug font-bold">
            <NuxtLink :to="localePath(`/institution/${institution.id}`)" class="hover:text-home-link after:absolute after:inset-0 after:z-1 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-home-link">
              {{ institution.name }}
            </NuxtLink>
          </h3>
          <p v-if="institution.description" class="mt-3 line-clamp-3 text-sm leading-6 text-home-muted">{{ institution.description }}</p>
          <div class="mt-auto flex items-end justify-between gap-4 pt-5">
          <UButton
            v-if="institution.url" :to="institution.url"
            target="_blank"
            rel="noopener noreferrer"
            color="neutral"
            variant="outline"
            trailing-icon="i-lucide-arrow-up-right"
            class="relative z-2 min-h-11 min-w-0 shrink whitespace-normal border-home-link font-bold text-home-link transition-colors hover:bg-home-link hover:text-white active:bg-home-hero active:text-white"
          >
            {{ t("partnersPage.visitWebsite") }}
          </UButton>
            <img
              v-if="institution.logoUrl"
              :src="institution.logoUrl"
              :alt="institution.name"
              loading="lazy"
              width="96"
              height="56"
              class="ml-auto h-14 w-24 shrink-0 object-contain object-right-bottom"
            />
          </div>
        </div>
      </div>
    </section>

    <section class="rounded-3xl bg-home-surface p-6 sm:p-10" aria-labelledby="related-organizations">
      <p class="text-home-muted text-xs font-extrabold tracking-[0.16em] uppercase">{{ t("partnersPage.collaborationEyebrow") }}</p>
      <h2 id="related-organizations" class="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{{ t("partnersPage.relatedTitle") }}</h2>
      <p class="text-home-muted mt-4 max-w-3xl leading-7">
        {{ t("partnersPage.relatedDescription") }}
      </p>
      <div class="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <UButton
          v-for="organization in organizations"
          :key="organization.name"
          :to="organization.url"
          :aria-label="organization.name"
          target="_blank"
          rel="noopener noreferrer"
          color="neutral"
          variant="ghost"
          class="flex min-h-32 items-center justify-center rounded-2xl border border-home-border bg-white p-5 hover:bg-white"
        >
          <img
            :src="'https://files.geocollections.info/img/geocase/static/partners/' + organization.logoFile"
            :alt="organization.name"
            loading="lazy"
            class="max-h-20 max-w-full object-contain"
          />
        </UButton>
      </div>
    </section>
  </article>
</template>
