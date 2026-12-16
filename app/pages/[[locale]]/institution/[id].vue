<script setup lang="ts">
import DatasetCard from "@/components/DatasetCard.vue";
import ProviderDataPanel from "@/components/ProviderDataPanel.vue";
import { useAsyncData, createError } from "#imports";
import { useI18n } from "vue-i18n";
import InstitutionCollectionMap from "@/components/InstitutionCollectionMap.vue";
import { institutions as legacyInstitutions } from "@/institutions";
import { findCatalogInstitution, institutionDatasets, institutionSourceUrls, institutionCollectionSearchQuery, type CatalogInstitution } from "@/utils/institutionCatalog";
import {
  getInstitutionCountryMarkers,
} from "@/utils/institutionMap";
import { $fetch } from "ofetch";
import { parseDatasetCatalog, datasetProviderParams } from "@/utils/datasetCatalog";
import { loadInstitutionCollection } from "@/services/institutionCollection";

definePageMeta({
  name: "Institution detail",
  path: "/:locale(en|ee|de)?/institution/:id",
  layout: "default",
});

const route = useRoute();
const { t } = useI18n();
const { localePath } = useAppNavigation();
const { data: institutions, error: institutionError } = await useAsyncData("institution-catalog", () => $fetch<CatalogInstitution[]>("/catalog/institutions"));
const institution = computed(() => findCatalogInstitution(institutions.value ?? [], String(route.params.id)));
if (institutionError.value) throw createError({ statusCode: 502, statusMessage: "Institution catalog unavailable" });
const legacyInstitution = computed(() => !institution.value ? legacyInstitutions.find((item) => item.id === route.params.id) : undefined);
if (!institution.value && !legacyInstitution.value) throw createError({ statusCode: 404, statusMessage: "Institution not found" });
const {
  data: catalog,
  status: datasetsStatus,
  error: datasetsError,
  refresh: refreshDatasets,
} = useAsyncData("institution-provider-catalog", async () =>
  parseDatasetCatalog({ data: await $fetch<unknown>("/catalog/datasets") }),
  { lazy: true },
);
const linkedCatalog = computed(() => institution.value ? institutionDatasets(catalog.value ?? [], institution.value.institution_id) : []);
const sourceUrls = computed(() => institutionSourceUrls(linkedCatalog.value));
const failedHeroImage = ref<string | null>(null);
const heroImage = computed(() => institution.value?.headerUrl && institution.value.headerUrl !== failedHeroImage.value ? institution.value.headerUrl : undefined);
const {
  data: collection,
  status,
  error,
  refresh,
} = useAsyncData(
  () => `institution-collection-${route.params.id}-${sourceUrls.value.join("|")}`,
  () => loadInstitutionCollection(sourceUrls.value, "/api", $fetch, [institution.value?.name, ...linkedCatalog.value.map((item) => item.organisation_name)].filter((name): name is string => typeof name === "string" && !!name)),
  { lazy: true },
);
const providerData = computed(() => linkedCatalog.value.length ? linkedCatalog.value.map((item) => ({
  ...item,
  provider_params: datasetProviderParams(item.provider_params),
})) : null);
const topCountries = computed(() =>
  [...(collection.value?.countries ?? [])]
    .sort((a, b) => b.count - a.count)
    .slice(0, 8),
);
const collectionPoints = computed(() => collection.value?.points ?? []);
const hasCountryMarkers = computed(
  () =>
    getInstitutionCountryMarkers(collection.value?.countries ?? []).length > 0,
);
const failedImages = ref<string[]>([]);
const galleryImages = computed(() =>
  (collection.value?.images ?? []).filter(
    (image) => !failedImages.value.includes(image.id),
  ),
);
const searchLink = computed(() => ({
  path: localePath("/search"),
  query: institutionCollectionSearchQuery(sourceUrls.value, undefined, collection.value?.owners ?? []),
}));
function imageError(event: Event, image: { id: string; fallbackUrl?: string }) {
  const target = event.target as HTMLImageElement;
  if (image.fallbackUrl && target.dataset.fallback !== "true") {
    target.dataset.fallback = "true";
    target.src = image.fallbackUrl;
  } else failedImages.value.push(image.id);
}
watch(collection, () => {
  failedImages.value = [];
});
useHead(() => ({
  title: institution.value?.name ?? legacyInstitution.value?.name ?? t("partnersPage.pageTitle"),
}));
</script>

<template>
  <article
    v-if="institution"
    class="mx-auto w-full max-w-6xl px-4 py-8 text-home-ink sm:px-6 sm:py-12"
  >
    <NuxtLink
      :to="localePath('/institution')"
      class="inline-flex items-center gap-2 font-semibold text-home-link"
    >
      <UIcon name="i-lucide-arrow-left" aria-hidden="true" />
      {{ t("partnersPage.backToInstitutions") }}
    </NuxtLink>

    <header
      class="mt-8 grid gap-8 rounded-3xl bg-home-banner p-6 sm:p-10 lg:p-12"
      :class="heroImage ? 'lg:grid-cols-2' : undefined"
    >
      <div class="min-w-0">
      <p
        class="text-xs font-extrabold tracking-[0.16em] text-home-link uppercase"
      >
        {{ t("partnersPage.institutionsTitle") }}
      </p>
      <h1
        class="mt-4 max-w-4xl text-[clamp(2.4rem,5vw,4.5rem)] leading-[1.08] font-bold tracking-[-0.04em]"
      >
        {{ institution.name }}
      </h1>
      <p class="mt-5 text-lg text-home-muted">
        {{ institution.countryKey ? t(`partnersPage.countries.${institution.countryKey}`) : institution.country }}
      </p>
      <p v-if="institution.address" class="mt-3 text-home-muted">{{ institution.address }}</p>
      <img v-if="institution.logoUrl" :src="institution.logoUrl" :alt="institution.name" class="mt-5 max-h-24 max-w-64 object-contain" />
      <div class="mt-7 flex flex-wrap gap-3">
        <UButton
          v-if="sourceUrls.length"
          :to="searchLink"
          icon="i-lucide-search"
          class="bg-home-link text-white"
          >{{ t("partnersPage.exploreCollection") }}</UButton
        >
        <UButton
          v-if="institution.url" :to="institution.url"
          target="_blank"
          rel="noopener noreferrer"
          trailing-icon="i-lucide-arrow-up-right"
          variant="outline"
          color="neutral"
        >
          {{ t("partnersPage.visitWebsite") }}
        </UButton>
      </div>
      <div
        v-if="collection && !error && sourceUrls.length"
        class="mt-8 flex flex-wrap gap-4 text-sm"
      >
        <span
          v-if="!collection.locationsUnavailable"
          class="rounded-xl bg-white/70 px-4 py-3"
          ><strong class="text-xl">{{
            collection.total.toLocaleString()
          }}</strong>
          {{ t("partnersPage.specimens") }}</span
        >
        <span
          v-if="!collection.coordinatesUnavailable"
          class="rounded-xl bg-white/70 px-4 py-3"
          ><strong class="text-xl">{{
            collectionPoints.length.toLocaleString()
          }}</strong>
          {{ t("partnersPage.mappedLocations") }}</span
        >
      </div>
      </div>
      <figure v-if="heroImage" class="relative aspect-[4/3] min-w-0 overflow-hidden rounded-2xl border border-home-border bg-home-surface lg:aspect-auto lg:min-h-80">
        <img :src="heroImage" :alt="institution.name" @error="failedHeroImage = heroImage ?? null" fetchpriority="high" class="absolute inset-0 size-full object-cover" />
      </figure>
    </header>

    <section
      class="mt-8 rounded-3xl border border-home-border p-6 sm:p-8"
    >
      <h2 class="text-2xl font-bold">{{ t("partnersPage.overview") }}</h2>
      <p
        class="mt-4 max-w-3xl text-lg leading-relaxed text-home-muted"
      >
        {{ institution.description }}
      </p>
    </section>

    <div
      v-if="
        error ||
        collection?.locationsUnavailable ||
        collection?.imagesUnavailable
      "
      role="alert"
      class="mt-8 flex flex-wrap items-center gap-4 rounded-2xl bg-home-surface p-5"
    >
      <p>{{ t("partnersPage.collectionLoadError") }}</p>
      <UButton
        color="neutral"
        variant="outline"
        icon="i-lucide-refresh-cw"
        :loading="status === 'pending'"
        @click="refresh()"
        >{{ t("partnersPage.retry") }}</UButton
      >
    </div>
    <section v-if="institution.coordinates" class="mt-8" aria-labelledby="collection-map-title">
      <h2 id="collection-map-title" class="text-2xl font-bold">
        {{ t("partnersPage.collectionMap") }}
      </h2>
      <p class="mt-2 text-home-muted">
        {{ t("partnersPage.mapDescription") }}
      </p>
      <div class="mt-3 flex flex-wrap gap-5 text-sm">
        <span class="flex items-center gap-2"
          ><span class="inline-grid shrink-0 place-items-center rounded-full border-3 border-white bg-home-link text-white shadow-lg size-7" aria-hidden="true"
            >●</span
          >{{ t("partnersPage.institutionLocation") }}</span
        >
        <span class="flex items-center gap-2"
          ><span class="map-country-count grid! box-border place-items-center rounded-full border-2 border-geocase-600/85 bg-geocase-200/90 text-center text-xs leading-none font-bold whitespace-nowrap text-geocase-900 shadow-md focus-visible:outline-3! focus-visible:outline-offset-3 focus-visible:outline-home-focus! size-8" aria-hidden="true">#</span
          >{{ t("partnersPage.countryRecords") }}</span
        >
      </div>
      <div
        class="mt-4 overflow-hidden rounded-3xl border border-home-border"
      >
        <ClientOnly
          ><InstitutionCollectionMap
            :key="institution.id"
            :countries="collection?.countries ?? []"
            :source-urls="sourceUrls"
            :owners="collection?.owners ?? []"
            :institution="institution"
            :home-label="t('partnersPage.institutionLocation')"
            :count-label="t('partnersPage.specimens')"
            :label="t('partnersPage.collectionMap')"
        /></ClientOnly>
      </div>
    </section>

    <p
      v-if="status === 'pending'"
      role="status"
      class="mt-3 text-home-muted"
    >
      {{ t("partnersPage.loadingCollection") }}
    </p>
    <p
      v-else-if="
        status === 'success' &&
        datasetsStatus === 'success' &&
        !hasCountryMarkers &&
        !collectionPoints.length &&
        !error &&
        !collection?.locationsUnavailable &&
        !collection?.coordinatesUnavailable
      "
      class="mt-3 text-home-muted"
    >
      {{
        t(
          sourceUrls.length
            ? (collection?.total ? "partnersPage.noCollectionCoordinates" : "catalogImprovements.noIndexedRecords")
            : "catalogImprovements.collectionUnavailable",
        )
      }}
    </p>
    <section class="mt-8" aria-labelledby="institution-datasets-title">
      <h2 id="institution-datasets-title" class="text-2xl font-bold">
        {{ t("partnersPage.linkedDatasets")
        }}<span
          v-if="datasetsStatus === 'success'"
          class="ml-2 text-home-muted"
          >({{ linkedCatalog.length }})</span
        >
      </h2>
      <p class="mt-2 max-w-3xl text-home-muted">
        {{ t("partnersPage.datasetsDescription") }}
      </p>
      <ul v-if="linkedCatalog.length" class="mt-5 grid list-none gap-4 p-0 md:grid-cols-2">
        <DatasetCard v-for="(item, index) in linkedCatalog" :key="item.dataset_guid" :item="item" :number="index + 1" />
      </ul>
      <p v-if="datasetsStatus === 'pending'" role="status" class="mt-5">
        {{ t("datasetsPage.loading") }}
      </p>
      <div
        v-else-if="datasetsError"
        role="alert"
        class="mt-5 rounded-2xl bg-home-surface p-5"
      >
        <p>{{ t("datasetsPage.error") }}</p>
        <UButton
          class="mt-3"
          color="neutral"
          variant="outline"
          @click="refreshDatasets()"
          >{{ t("partnersPage.retry") }}</UButton
        >
      </div>
      <p
        v-else-if="datasetsStatus === 'success' && !linkedCatalog.length"
        class="mt-5 text-home-muted"
      >
        {{ t("partnersPage.noLinkedDatasets") }}
      </p>
    </section>

    <section
      v-if="topCountries.length"
      class="mt-8 rounded-3xl border border-home-border p-6 sm:p-8"
      aria-labelledby="institution-coverage-title"
    >
      <h2 id="institution-coverage-title" class="text-2xl font-bold">
        {{ t("partnersPage.geographicCoverage") }}
      </h2>
      <p class="mt-2 text-home-muted">
        {{
          t("partnersPage.coverageDescription", {
            count: collection?.countries.length ?? 0,
          })
        }}
      </p>
      <ul
        class="mt-5 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-4"
      >
        <li v-for="country in topCountries" :key="country.country">
          <NuxtLink
            :to="{
              path: localePath('/search'),
              query: institutionCollectionSearchQuery(
                sourceUrls,
                country.country,
                collection?.owners ?? [],
              ),
            }"
            class="flex items-center justify-between gap-3 rounded-xl bg-home-surface p-4 text-home-link hover:underline"
            ><span>{{ country.country }}</span
            ><strong>{{ country.count.toLocaleString() }}</strong></NuxtLink
          >
        </li>
      </ul>
    </section>

    <section class="mt-8" aria-labelledby="collection-images-title">
      <h2 id="collection-images-title" class="text-2xl font-bold">
        {{ t("partnersPage.collectionImages") }}
      </h2>
      <p
        v-if="status === 'pending'"
        role="status"
        class="mt-4 text-home-muted"
      >
        {{ t("partnersPage.loadingCollection") }}
      </p>
      <p
        v-else-if="
          !galleryImages.length && !error && !collection?.imagesUnavailable
        "
        class="mt-4 text-home-muted"
      >
        {{ t("partnersPage.noCollectionImages") }}
      </p>
      <div
        class="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
      >
        <NuxtLink
          v-for="image in galleryImages"
          :key="image.id"
          :to="localePath(`/specimen/${encodeURIComponent(image.id)}`)"
          class="group flex flex-col overflow-hidden rounded-2xl border border-home-border bg-home-surface shadow-sm transition hover:-translate-y-1 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-home-link"
        >
          <img
            :src="image.previewUrl"
            :alt="image.title"
            loading="lazy"
            width="640"
            height="480"
            @error="imageError($event, image)"
            class="aspect-[4/3] w-full bg-white object-contain p-4 transition-transform duration-300 group-hover:scale-[1.03]"
          />
          <div class="flex-1 border-t border-home-border p-5">
            <p class="text-lg leading-snug font-semibold">
              {{ image.title }}
            </p>
            <p
              v-if="image.locality"
              class="mt-1 text-sm text-home-muted"
            >
              {{ image.locality }}
            </p>
            <p
              v-if="image.author || image.license"
              class="mt-2 text-xs text-home-muted"
            >
              {{ [image.author, image.license].filter(Boolean).join(" · ") }}
            </p>
          </div>
        </NuxtLink>
      </div>
    </section>
    <ProviderDataPanel :data="providerData" />
  </article>
  <article v-else-if="legacyInstitution" class="mx-auto max-w-6xl px-4 py-12 text-home-ink">
    <h1 class="text-3xl font-bold">{{ legacyInstitution.name }}</h1>
    <p role="status" class="mt-5 max-w-2xl leading-7 text-home-muted">{{ t("catalogImprovements.legacyInstitution") }}</p>
    <UButton :to="localePath('/institution')" class="mt-6" icon="i-lucide-arrow-left">{{ t("partnersPage.backToInstitutions") }}</UButton>
  </article>
</template>
