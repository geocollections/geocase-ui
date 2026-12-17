<script setup lang="ts">
import ProviderDataPanel from "@/components/ProviderDataPanel.vue";
import { useAsyncData, useRequestURL, useRouter } from "#imports";
import { $fetch } from "ofetch";
import type { CatalogInstitution } from "@/utils/institutionCatalog";
import { institutionProfiles } from "@/institutionProfiles";
import SearchService from "@/services/SearchService";
import { datasetProviderParams, datasetWebUrl, datasetWebLinks, parseDatasetCatalog } from "@/utils/datasetCatalog";

definePageMeta({ name: "Dataset detail", path: "/:locale(en|ee|de)?/dataset/:guid" });
const route = useRoute();
const router = useRouter();
const origin = useRequestURL().origin;
const { t, n } = useI18n();
const { localePath } = useAppNavigation();
const { data: dataset, status, error, refresh } = useAsyncData(
  () => `dataset-${route.params.guid}`,
  async () => {
    const response = await $fetch<unknown>(`/catalog/datasets/${encodeURIComponent(String(route.params.guid))}`, { responseType: "json" });
    const dataset = parseDatasetCatalog({ data: [response] })[0];
    if (!dataset) throw new Error("Invalid dataset response");
    return dataset;
  },
);
watch(dataset, (value) => {
  if (value && String(route.params.guid) !== value.dataset_guid) {
    void router.replace({
      path: localePath("/dataset/" + value.dataset_guid),
      query: route.query,
      hash: route.hash,
    });
  }
}, { immediate: true });
const providerData = computed(() => dataset.value ? {
  ...dataset.value,
  provider_params: datasetProviderParams(dataset.value.provider_params),
} : null);
const provider = computed(() => datasetProviderParams(dataset.value?.provider_params));
const providerText = (key: string) => {
  const value = provider.value[key];
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
};
const descriptions = computed(() => [...new Set([
  dataset.value?.description?.trim(), providerText("dataResourceDescription"),
].filter((value): value is string => !!value))]);
const providerRights = computed(() => providerText("dataResourceRights"));
const metadata = computed(() => [
  ["resourceName", providerText("dataResourceDisplayName") ?? providerText("dataResourceName")],
  ["sourceId", dataset.value?.source_id],
  ["language", dataset.value?.language],
  ["providerCountry", providerText("country")],
  ["providerAddress", providerText("providerAddress")],
  ["sourceRecords", typeof provider.value.targetCount === "number" ? n(provider.value.targetCount) : undefined],
  ["harvestedRecords", typeof dataset.value?.provider_harvested_count === "number" ? n(dataset.value.provider_harvested_count) : undefined],
  ["lastHarvested", dataset.value?.provider_last_harvested],
  ["acknowledgement", dataset.value?.acknowledgement],
  ["provenance", dataset.value?.provenance],
  ["remarks", dataset.value?.remarks],
].filter(([, value]) => typeof value === "string" && value.trim()));
const standards = computed(() => [
  { key: "standard", links: datasetWebLinks(dataset.value?.conforms_to_uri) },
  { key: "datasetType", links: datasetWebLinks(dataset.value?.dataset_type_uri) },
].filter(({ links }) => links.length));

const { data: indexedDatasets } = useAsyncData("dataset-index-owners", () => SearchService.getDatasets());
const indexedDataset = computed(() => indexedDatasets.value?.find((item) => item.url === dataset.value?.provider_url));
const owner = computed(() => {
  const indexed = indexedDataset.value;
  return indexed?.owners.length === 1 ? indexed.owners[0]!.name : "";
});
const searchUrl = computed(() => {
  if (!dataset.value?.provider_url) return undefined;
  return localePath("/search") + "?" + new URLSearchParams({ datasourceurl__equals: dataset.value.provider_url }).toString();
});
const accessConditions = computed(() => {
  const uri = dataset.value?.access_rights_uri;
  if (!uri) return undefined;
  const code = uri.split("/").pop();
  return ["PUBLIC", "RESTRICTED", "NON_PUBLIC"].includes(code ?? "") ? t(`datasetDetail.rights${code}`) : uri;
});
const fields = computed(() => [
  ["coverage", dataset.value?.coverage],
  ["keywords", dataset.value?.keywords],
  ["spatial", dataset.value?.spatial_label],
  ["taxonomic", dataset.value?.taxonomic_terms],
  ["geoecological", dataset.value?.geoecological_terms],
].filter(([, value]) => typeof value === "string" && value.trim()));
const landingPageUrl = computed(() => {
  const url = datasetWebUrl(dataset.value?.landing_page_url);
  if (!url || !dataset.value) return undefined;
  const path = new URL(url).pathname.replace(/\/$/, "");
  // Catalog landing pages often point back to this very dataset.
  const identifier = path.match(/\/dataset\/([^/]+)$/)?.[1];
  if (identifier && [dataset.value.dataset_guid.toLowerCase(), String(dataset.value.dataset_id)].includes(identifier.toLowerCase())) return undefined;
  return url;
});
const { data: institutions } = useAsyncData("institution-catalog", () => $fetch<CatalogInstitution[]>("/catalog/institutions"));
const institutionUrl = computed(() => {
  const institution = institutions.value?.find((item) => item.institution_id === dataset.value?.institution_id);
  if (institution) return localePath("/institution/" + institution.id);
  const entry = Object.entries(institutionProfiles).find(([, profile]) => owner.value && profile.datasetOwner === owner.value);
  return entry ? localePath("/institution/" + entry[0]) : datasetWebUrl(provider.value.providerURL);
});
const providerIsArchive = computed(() => /\.zip(?:[?#]|$)/i.test(dataset.value?.provider_url ?? ""));
const links = computed(() => [
  { label: "source", url: landingPageUrl.value },
  { label: "portal", url: searchUrl.value },
  { label: "institution", url: institutionUrl.value },
  { label: providerIsArchive.value ? "download" : "api", url: datasetWebUrl(dataset.value?.provider_url) },
  { label: "download", url: datasetWebUrl(provider.value.abcdArchiveUrl) },
].filter((link, index, all) => link.url && all.findIndex((other) => other.url === link.url) === index));
useHead(() => ({
  title: dataset.value?.title ?? t("datasetDetail.title"),
  link: dataset.value ? [{
    rel: "canonical",
    href: new URL(localePath("/dataset/" + dataset.value.dataset_guid), origin).href,
  }] : [],
}));
</script>


<template>
  <article class="mx-auto w-full min-w-0 max-w-6xl px-4 py-8 text-home-ink sm:px-6 sm:py-12">
    <NuxtLink :to="localePath('/dataset')" class="inline-flex min-h-11 items-center gap-2 rounded-lg font-semibold text-home-link hover:underline focus-visible:outline-2 focus-visible:outline-offset-4">
      <UIcon name="i-lucide-arrow-left" aria-hidden="true" />{{ t("datasetDetail.back") }}
    </NuxtLink>
    <p v-if="status === 'pending'" role="status" class="mt-6 rounded-3xl bg-home-surface p-8">{{ t("datasetsPage.loading") }}</p>
    <div v-else-if="error" role="alert" class="mt-6 rounded-3xl bg-home-surface p-6 sm:p-10">
      <h1 class="text-3xl font-bold">{{ t(error.statusCode === 404 ? "datasetDetail.notFound" : "datasetsPage.error") }}</h1>
      <UButton v-if="error.statusCode !== 404" class="mt-4" @click="refresh()">{{ t("datasetsPage.retry") }}</UButton>
    </div>
    <template v-else-if="dataset">
      <header class="relative mt-4 overflow-hidden rounded-3xl bg-home-banner p-6 sm:p-10 lg:p-12">
        <img src="https://files.geocollections.info/img/geocase/front_page/geocase_landing2.jpg" alt="" aria-hidden="true" class="absolute inset-0 size-full object-cover" />
        <div class="absolute inset-0 bg-linear-to-r from-home-banner/95 via-home-banner/95 to-home-banner/75" aria-hidden="true" />
        <div class="relative">
          <p class="text-xs font-extrabold tracking-[0.16em] text-home-link uppercase">{{ t("datasetDetail.title") }}</p>
          <h1 class="mt-4 max-w-4xl break-words text-[clamp(2rem,4.5vw,3.5rem)] leading-[1.1] font-bold tracking-[-0.035em]">{{ dataset.title }}</h1>
          <p v-if="dataset.organisation_name?.trim()" class="mt-6 flex items-start gap-2.5 text-base font-medium text-home-muted sm:text-lg">
            <UIcon name="i-lucide-landmark" class="mt-1 size-5 shrink-0 text-home-link" aria-hidden="true" />
            <span class="break-words">{{ dataset.organisation_name }}</span>
          </p>
        </div>
      </header>

      <NuxtLink
        v-if="indexedDataset && searchUrl"
        :to="searchUrl"
        class="group mt-6 flex flex-col gap-6 rounded-3xl bg-home-hero p-6 text-white no-underline transition-colors hover:bg-home-link focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-home-focus sm:flex-row sm:items-center sm:justify-between sm:p-8"
      >
        <div>
          <p class="text-sm font-semibold text-home-hero-muted">{{ t("datasetDetail.totalRecords") }}</p>
          <p class="mt-2 break-words text-5xl font-extrabold tracking-tight text-home-accent sm:text-6xl">{{ n(indexedDataset.count) }}</p>
          <p class="mt-4 max-w-2xl text-sm leading-6 text-home-hero-muted">{{ t("datasetDetail.totalRecordsNote") }}</p>
        </div>
        <span class="flex shrink-0 items-center gap-3 font-bold">
          {{ t("datasetDetail.browseRecords") }}
          <UIcon name="i-lucide-arrow-right" class="size-5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
        </span>
      </NuxtLink>

      <div class="mt-8 grid items-start gap-8 lg:mt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,320px)] lg:gap-10">
        <div class="min-w-0 space-y-9">
          <DatasetLocations v-if="dataset.provider_url" :key="dataset.dataset_guid" :source="dataset.provider_url" />
          <section v-if="descriptions.length" aria-labelledby="dataset-description">
            <h2 id="dataset-description" class="text-2xl font-bold tracking-tight">{{ t("datasetDetail.description") }}</h2>
            <p v-for="description in descriptions" :key="description" class="mt-4 whitespace-pre-line break-words text-base leading-8 text-home-muted">{{ description }}</p>
          </section>
          <section v-if="fields.length" aria-labelledby="dataset-coverage" class="rounded-3xl bg-home-surface p-6 sm:p-8">
            <h2 id="dataset-coverage" class="flex items-center gap-3 text-xl font-bold tracking-tight">
              <UIcon name="i-lucide-globe" class="size-5 shrink-0 text-home-link" aria-hidden="true" />{{ t("datasetDetail.coverage") }}
            </h2>
            <dl class="mt-6 grid gap-6 sm:grid-cols-2">
              <div v-for="[key, value] in fields" :key="key!" class="min-w-0">
                <dt class="text-xs font-bold tracking-wide text-home-muted uppercase">{{ t(`datasetDetail.${key}`) }}</dt>
                <dd class="mt-2 whitespace-pre-line break-words leading-7">{{ value }}</dd>
              </div>
            </dl>
          </section>
          <section v-if="metadata.length || standards.length" aria-labelledby="dataset-provider-details" class="rounded-3xl bg-home-surface p-6 sm:p-8">
            <h2 id="dataset-provider-details" class="text-xl font-bold">{{ t("datasetDetail.providerDetails") }}</h2>
            <dl class="mt-6 grid gap-6 sm:grid-cols-2">
              <div v-for="[key, value] in metadata" :key="key!" class="min-w-0">
                <dt class="text-sm font-semibold text-home-muted">{{ t(`datasetDetail.${key}`) }}</dt>
                <dd class="mt-2 whitespace-pre-line break-words leading-7">{{ value }}</dd>
              </div>
              <div v-for="{ key, links } in standards" :key="key" class="min-w-0">
                <dt class="text-sm font-semibold text-home-muted">{{ t(`datasetDetail.${key}`) }}</dt>
                <dd class="mt-2 flex flex-col items-start gap-2">
                  <a v-for="(link, index) in links" :key="index" :href="link.href" class="break-all text-home-link underline">{{ link.label }}</a>
                </dd>
              </div>
            </dl>
            <p v-if="typeof provider.targetCount === 'number'" class="mt-6 text-sm leading-6 text-home-muted">{{ t("datasetDetail.sourceRecordsNote") }}</p>
          </section>
          <ProviderDataPanel :data="providerData" />
          <section v-if="dataset.citation?.trim()" aria-labelledby="dataset-citation">
            <h2 id="dataset-citation" class="flex items-center gap-3 text-xl font-bold tracking-tight">
              <UIcon name="i-lucide-quote" class="size-5 shrink-0 text-home-link" aria-hidden="true" />{{ t("datasetDetail.citation") }}
            </h2>
            <p class="mt-4 border-l-2 border-home-accent pl-5 whitespace-pre-line break-words leading-8 text-home-muted">{{ dataset.citation }}</p>
          </section>
        </div>

        <div class="min-w-0 space-y-5">
          <section v-if="accessConditions" class="rounded-3xl bg-home-surface p-6">
            <h2 class="text-lg font-bold">{{ t("datasetDetail.accessRights") }}</h2>
            <p class="mt-3">{{ accessConditions }}</p>
          </section>
          <section v-if="links.length" aria-labelledby="dataset-access" class="rounded-3xl bg-home-hero p-6 text-white">
            <h2 id="dataset-access" class="flex items-center gap-3 text-xl font-bold">
              <UIcon name="i-lucide-external-link" class="size-5 shrink-0 text-home-accent" aria-hidden="true" />{{ t("datasetDetail.access") }}
            </h2>
            <ul class="mt-5 grid list-none gap-3 p-0">
              <li v-for="link in links" :key="link.label">
                <a :href="link.url" class="flex min-h-12 items-center justify-between gap-3 rounded-xl bg-white/10 px-4 py-3 text-sm font-semibold transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
                  <span class="break-words">{{ t(`datasetDetail.${link.label}`) }}</span><UIcon name="i-lucide-arrow-up-right" class="size-4 shrink-0" aria-hidden="true" />
                </a>
              </li>
            </ul>
          </section>

          <section v-if="dataset.license_text?.trim() || dataset.license_uri?.trim() || dataset.rights_statement?.trim() || providerRights" aria-labelledby="dataset-licence" class="rounded-3xl border border-home-border p-6">
            <h2 id="dataset-licence" class="flex items-center gap-3 text-lg font-bold">
              <UIcon name="i-lucide-shield-check" class="size-5 shrink-0 text-home-link" aria-hidden="true" />{{ t("datasetDetail.licence") }}
            </h2>
            <p v-if="dataset.license_text" class="mt-4 whitespace-pre-line break-words font-semibold">{{ dataset.license_text }}</p>
            <a v-if="datasetWebUrl(dataset.license_uri)" :href="datasetWebUrl(dataset.license_uri)" class="mt-3 inline-block break-all text-sm leading-6 text-home-link underline underline-offset-4">{{ dataset.license_uri }}</a>
            <p v-if="providerRights && providerRights !== dataset.license_text && providerRights !== dataset.rights_statement" class="mt-4 whitespace-pre-line break-words text-sm leading-7 text-home-muted">{{ providerRights }}</p>
            <p v-if="dataset.rights_statement" class="mt-4 whitespace-pre-line break-words text-sm leading-7 text-home-muted">{{ dataset.rights_statement }}</p>
          </section>

          <div class="rounded-2xl bg-home-surface p-5">
            <p class="text-xs font-bold tracking-wider text-home-muted">GUID</p>
            <p class="mt-2 break-all font-mono text-xs leading-6 text-home-muted">{{ dataset.dataset_guid }}</p>
          </div>
        </div>
      </div>
    </template>
  </article>
</template>
