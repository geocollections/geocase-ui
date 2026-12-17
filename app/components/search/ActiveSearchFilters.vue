<script setup>
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { $fetch } from "ofetch";
import { institutionOwnerMatchesLabel } from "@/utils/institutionCatalog";
import { parseSourceFilter, quoteFilterValue } from "@/utils/sourceFilters";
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

const props = defineProps({
  filterIds: { type: Array, required: true },
});

function quotedValues(value) {
  const decoded = String(value ?? "").replaceAll("&quot;", '"');
  const matches = decoded.match(/"(?:\\.|[^"\\])*"/g) ?? [];
  return [...new Set(matches.map((token) => {
    try { return JSON.parse(token); } catch { return token.slice(1, -1); }
  }))];
}

function datasetLinks(url, owners) {
  const candidates = (sourceCatalog.value ?? []).filter((item) => item.provider_url === url);
  const scoped = candidates.filter((item) =>
    item.organisation_name && owners.some((owner) => institutionOwnerMatchesLabel(owner, item.organisation_name)),
  );
  const matches = scoped.length ? scoped : candidates;
  return matches.length
    ? matches.map((item) => ({ href: localePath("/dataset/" + item.dataset_guid), label: item.title, source: url }))
    : [{ href: null, label: url, source: url }];
}

const activeFilters = computed(() =>
  props.filterIds.flatMap((id) => {
    if (id === "wkt") {
      return { id, value: t("search.activeFilters.mapArea"), removeLabel: t("search.layout.clearArea") };
    }
    const field = store.search[id];
    const label = id === "q"
      ? t("search.activeFilters.keyword")
      : id === "datasourceurl" ? t("datasetsPage.title") : t(`search.table.${id}`);
    const removeLabel = t("search.activeFilters.remove", { field: label });
    let value = field.value;
    if (id === "datasourceurl" && field.lookUpType === "equals") {
      const values = parseSourceFilter(String(value));
      const owners = quotedValues(store.search.datasetowner.value);
      return values.map((url) => ({
        id, value: url, values, removeLabel, sourceLinks: datasetLinks(url, owners),
      }));
    }
    if (id === "map") {
      value = t("search.activeFilters.mapArea");
    }
    else if (field.type === "single_checkbox") {
      value = value === "true" ? t(`search.drawer.${id}`) : `${label} ${t("search.activeFilters.no")}`;
    } else if (field.type === "checkbox" || id === "highertaxon") {
      const values = quotedValues(value);
      if (values.length) {
        return values.map((item) => ({ id, value: item, values, removeLabel }));
      }
    }
    return { id, value, removeLabel };
  }),
);

async function removeFilter({ id, value, values }) {
  if (id === "map") {
    store.updateSearchField({ id, value: null });
    if (store.page === 1) {
      await store.fetchResults();
      return;
    }
  }
  const query = { ...route.query };
  const remaining = values?.filter((item) => item !== value);
  for (const key of Object.keys(query)) {
    if (key.split("__")[0] !== id) {
      continue;
    }
    if (!remaining?.length) {
      delete query[key];
    }
    else if (id === "datasourceurl") {
      query[key] = remaining.length === 1 ? remaining[0] : remaining;
    }
    else {
      query[key] = remaining.map(quoteFilterValue).join(" ");
    }
  }
  query.page = "1";
  await router.push({ path: route.path, query, hash: route.hash });
}
</script>

<template>
  <section
    :aria-label="t('search.activeFilters.title')"
    class="min-w-0 grow basis-56"
  >
    <ul class="m-0 flex list-none flex-wrap items-center gap-2 p-0">
      <li
        v-for="filter in activeFilters"
        :key="filter.id + ':' + filter.value"
        class="flex max-w-full items-center gap-1 whitespace-nowrap rounded-xl border border-[#ddc4eb] bg-[#f8f2fb] pr-1 pl-3 text-sm font-semibold text-slate-800"
      >
        <template v-if="filter.sourceLinks">
          <template v-for="(link, index) in filter.sourceLinks" :key="link.href ?? link.source">
            <span v-if="index" aria-hidden="true">,</span>
            <NuxtLink
              v-if="link.href"
              :to="link.href"
              :title="link.label"
              class="max-w-64 truncate text-home-link underline underline-offset-2 hover:text-geocase-700"
            >{{ link.label }}</NuxtLink>
            <span v-else class="max-w-64 truncate" :title="link.source">{{ link.label }}</span>
          </template>
        </template>
        <span v-else class="max-w-64 truncate" :title="filter.value">{{ filter.value }}</span>
        <UButton
          icon="i-lucide-x"
          color="neutral"
          variant="ghost"
          size="xs"
          class="min-h-8 shrink-0 rounded-lg text-slate-500 hover:bg-[#efe2f6] hover:text-slate-900"
          :aria-label="filter.values?.length > 1
            ? filter.removeLabel + ' · ' + (filter.sourceLinks?.[0]?.label ?? filter.value)
            : filter.removeLabel"
          @click="removeFilter(filter)"
        />
      </li>
    </ul>
  </section>
</template>
