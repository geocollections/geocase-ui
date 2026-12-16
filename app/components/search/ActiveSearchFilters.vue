<script setup>
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { $fetch } from "ofetch";
import { institutionOwnerMatchesLabel } from "@/utils/institutionCatalog";
import { parseSourceFilter } from "@/utils/sourceFilters";
import { parseDatasetCatalog } from "@/utils/datasetCatalog";
import { useAsyncData, useRoute, useRouter } from "#imports";
import { useSearchStore } from "@/stores/search";

const { t } = useI18n();
const store = useSearchStore();
const route = useRoute();
const router = useRouter();
const { localePath } = useAppNavigation();
const { data: sourceCatalog } = useAsyncData("active-filter-dataset-catalog", async () =>
  store.search.datasourceurl.value ? parseDatasetCatalog({ data: await $fetch("/catalog/datasets") }) : [],
  { lazy: true, watch: [() => store.search.datasourceurl.value] },
);

const activeFilters = computed(() =>
  store.searchIds.flatMap((id) => {
    const field = store.search[id];
    const value = field.value;
    if (value == null || (typeof value === "string" && !value.trim()))
      return [];
    const label =
      id === "q" ? t("search.activeFilters.keyword") : id === "datasourceurl" ? t("datasetsPage.title") : t(`search.table.${id}`);
    let displayValue;
    if (id === "datasourceurl" && field.lookUpType === "equals") {
      displayValue = parseSourceFilter(String(value)).map((url) => {
        const candidates = (sourceCatalog.value ?? []).filter((item) => item.provider_url === url);
        const owners = Array.from(String(store.search.datasetowner.value ?? "").matchAll(/"(?:\\.|[^"\\])*"/g), (match) => {
          try { return JSON.parse(match[0]); } catch { return ""; }
        });
        const scoped = candidates.filter((item) => item.organisation_name && owners.some((owner) => institutionOwnerMatchesLabel(owner, item.organisation_name)));
        const titles = (scoped.length ? scoped : candidates).map((item) => item.title);
        return titles.length ? titles.join(" / ") : url;
      }).join(", ");
    }
    else if (id === "map") displayValue = t("search.activeFilters.mapArea");
    else if (field.type === "single_checkbox")
      displayValue = t(
        value === "true"
          ? "search.activeFilters.yes"
          : "search.activeFilters.no",
      );
    else if (field.type === "checkbox") {
      const decoded = value.replaceAll("&quot;", '"');
      const values = Array.from(
        decoded.matchAll(/"([^"\n]*)"/g),
        (match) => match[1],
      );
      displayValue = values.length ? values.join(", ") : decoded;
    } else displayValue = value;
    const operator = field.lookUpType
      ? t(
          `search.activeFilters.operators.${field.lookUpType.replaceAll(" ", "_")}`,
        )
      : "";
    const sourceLinks = id === "datasourceurl" && field.lookUpType === "equals"
      ? parseSourceFilter(String(value)).flatMap((url) => {
          const matches = (sourceCatalog.value ?? []).filter((item) => item.provider_url === url);
          return matches.length
            ? matches.map((item) => ({ href: localePath("/dataset/" + item.dataset_guid), label: item.title, source: url }))
            : [{ href: null, label: url, source: url }];
        })
      : [];
    return [{ id, label, value: displayValue, operator, sourceLinks }];
  }),
);

async function removeFilter(id) {
  if (id === "map") {
    store.updateSearchField({ id, value: null });
    if (store.page === 1) {
      await store.fetchResults();
      return;
    }
  }
  const query = { ...route.query };
  for (const key of Object.keys(query)) {
    if (key.split("__")[0] === id) delete query[key];
  }
  query.page = "1";
  await router.push({ path: route.path, query, hash: route.hash });
}
</script>

<template>
  <section
    v-if="activeFilters.length"
    :aria-label="t('search.activeFilters.title')"
    class="border-default mx-3 mb-2 border-t pt-2 sm:mx-6 sm:mb-5 sm:pt-4"
  >
    <div class="mb-2.5 hidden items-center sm:flex gap-2 text-muted">
      <UIcon name="i-lucide-list-filter" class="size-4" aria-hidden="true" />
      <span class="text-xs font-semibold tracking-wide">
        {{ t("search.activeFilters.title") }}
      </span>
      <UBadge color="neutral" variant="soft" size="sm">{{
        activeFilters.length
      }}</UBadge>
    </div>
    <ul class="m-0 flex list-none flex-wrap gap-2 p-0">
      <li
        v-for="filter in activeFilters"
        :key="filter.id"
        class="flex max-w-full items-center gap-1 rounded-xl border border-[#ddc4eb] bg-[#f8f2fb] py-1 pr-1 pl-3 text-sm text-slate-800"
      >
        <span class="min-w-0 break-words [overflow-wrap:anywhere]">
          <span class="text-slate-600"
            >{{ filter.label
            }}<span v-if="filter.operator" class="ml-1">{{
              filter.operator
            }}</span
            >:</span
          >
          <span class="ml-1 font-semibold">{{ filter.value }}</span>
          <span v-for="link in filter.sourceLinks" :key="link.href ?? link.source" class="mt-1 block text-xs">
            <NuxtLink v-if="link.href" :to="link.href" :title="link.source" class="text-home-link underline underline-offset-2 hover:text-geocase-700">{{ t("datasetDetail.view") }} →</NuxtLink>

          </span>
        </span>
        <UButton
          icon="i-lucide-x"
          color="neutral"
          variant="ghost"
          size="xs"
          class="shrink-0 rounded-lg text-slate-500 hover:bg-[#efe2f6] hover:text-slate-900"
          :aria-label="
            t('search.activeFilters.remove', { field: filter.label })
          "
          @click="removeFilter(filter.id)"
        />
      </li>
    </ul>
  </section>
</template>
