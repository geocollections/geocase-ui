<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useAppNavigation } from "@/composables/useAppNavigation";

type PopupData = {
  id: string | number | null;
  locality: string;
  lat: string | number | null;
  lng: string | number | null;
};

type Specimen = {
  geocase_id: string;
  unitid?: string;
  fullscientificname?: string;
  recordbasis?: string;
  mindat_id?: string | number;
  mindat_url?: string;
};

type MapResult = {
  numFound: number;
  docs: Specimen[];
};

const props = defineProps<{
  activePopupData: PopupData;
  mapResults: Record<string | number, MapResult>;
}>();

defineEmits<{ "clicked:searchButton": [] }>();

const { t } = useI18n();
const { localePath } = useAppNavigation();
const page = ref(1);
const pageSize = 10;
const activeResult = computed(() =>
  props.activePopupData.id == null
    ? undefined
    : props.mapResults[props.activePopupData.id],
);
const activeNumFound = computed(() => activeResult.value?.numFound ?? 0);
const activeDocs = computed(() => activeResult.value?.docs ?? []);
const visibleDocs = computed(() =>
  activeDocs.value.slice((page.value - 1) * pageSize, page.value * pageSize),
);

watch(
  () => props.activePopupData.id,
  () => {
    page.value = 1;
  },
);

function specimenIcon(recordbasis?: string) {
  return (
    {
      Fossil: "i-lucide-fish",
      Mineral: "i-lucide-gem",
      Rock: "i-lucide-mountain",
      Meteorite: "i-lucide-orbit",
    }[recordbasis ?? ""] ?? "i-lucide-circle"
  );
}

function openMindat(url?: string) {
  if (url) window.open(url, "MindatWindow", "width=800,height=750");
}
</script>

<template>
  <UCard
    class="w-62.5 max-w-[calc(100vw-3rem)] overflow-hidden rounded-2xl text-home-ink min-[960px]:w-100"
    :ui="{ body: 'p-0 sm:p-0' }"
  >
    <div class="border-b border-slate-200 p-4">
      <h3 class="text-lg font-extrabold">
        {{ activePopupData.locality }}
      </h3>
      <p class="mt-1 text-xs text-slate-600">
        Lat: {{ activePopupData.lat }} · Long: {{ activePopupData.lng }}
      </p>
    </div>

    <template v-if="activeNumFound">
      <div class="flex items-center justify-between px-4 py-3">
        <span class="text-sm font-semibold">
          {{ t("frontPage.map.numFound") }}
        </span>
        <UBadge color="neutral" variant="soft">{{ activeNumFound }}</UBadge>
      </div>
      <div class="max-h-56 overflow-auto border-y border-slate-200">
        <table class="w-full border-collapse text-left text-xs">
          <thead class="sticky top-0 bg-white">
            <tr class="border-b border-slate-200">
              <th class="w-8 p-2">
                <span class="sr-only">Type</span>
              </th>
              <th class="p-2 font-bold">
                {{ t("search.table.unitid") }}
              </th>
              <th class="p-2 font-bold">
                {{ t("search.table.fullscientificname") }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="item in visibleDocs"
              :key="item.geocase_id"
              class="border-b border-slate-100 last:border-0"
            >
              <td class="p-2">
                <NuxtLink
                  :to="
                    localePath(
                      `/specimen/${encodeURIComponent(item.geocase_id)}`,
                    )
                  "
                  :title="t('search.goToDetailView')"
                  class="text-primary"
                >
                  <UIcon
                    :name="specimenIcon(item.recordbasis)"
                    aria-hidden="true"
                  />
                </NuxtLink>
              </td>
              <td class="p-2">
                <NuxtLink
                  :to="
                    localePath(
                      `/specimen/${encodeURIComponent(item.geocase_id)}`,
                    )
                  "
                  :title="t('search.goToDetailView')"
                  class="font-semibold text-primary no-underline hover:underline"
                >
                  {{ item.unitid }}
                </NuxtLink>
              </td>
              <td class="p-2">
                <button
                  v-if="item.mindat_id"
                  type="button"
                  class="inline-flex items-center gap-1 text-left text-primary hover:underline"
                  :title="t('search.mindatLink')"
                  @click="openMindat(item.mindat_url)"
                >
                  {{ item.fullscientificname }}
                  <UIcon name="i-lucide-external-link" aria-hidden="true" />
                </button>
                <span v-else>{{ item.fullscientificname }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div
        v-if="activeNumFound > pageSize"
        class="flex justify-center p-2"
      >
        <UPagination
          v-model:page="page"
          :total="activeNumFound"
          :items-per-page="pageSize"
          size="xs"
        />
      </div>
    </template>

    <div v-else class="flex justify-end p-3">
      <UButton
        size="sm"
        variant="ghost"
        icon="i-lucide-search"
        :label="t('frontPage.map.search')"
        @click="$emit('clicked:searchButton')"
      />
    </div>
  </UCard>
</template>
