<script setup>
import { useRouter } from "#imports";
import { $fetch } from "ofetch";
const router = useRouter();
const { localePath } = useAppNavigation();
const props = defineProps({ source: { type: String, required: true } });
const { t, n } = useI18n();
const points = ref([]);
const coordinateRecords = ref(null);
const locationGrouping = "concat(latitude,',',longitude)";
const escapeFilter = (value) => value.replace(/["\\]/g, "\\$&");
const datasetFilters = () => [
  `datasourceurl:"${escapeFilter(props.source)}"`,
];
const loading = ref(true);
const open = ref(true);
const expanded = ref(false);
const failed = ref(false);
function selectLocation(item) {
  if (!item.geocase_id) return;
  void router.push(localePath("/specimen/" + encodeURIComponent(String(item.geocase_id))));
}
let disposed = false;
onMounted(async () => {
  try {
    const result = await $fetch("/api", {
      query: {
        q: "*:*",
        fq: [...datasetFilters(), "latitude:[-90 TO 90]", "longitude:[-180 TO 180]"],
        rows: 1000, start: 0, sort: "geocase_id asc",
        group: true, "group.func": locationGrouping, "group.limit": 1,
        fl: "geocase_id,unitid,fullscientificname,latitude,longitude,locality,country",
      },
      timeout: 15000,
    });
    if (disposed) return;
    const grouped = result.grouped?.[locationGrouping];
    const matches = grouped?.matches;
    coordinateRecords.value = Number.isInteger(matches) && matches >= 0 ? matches : null;
    points.value = (grouped?.groups ?? []).flatMap((group) => {
      const record = group.doclist?.docs?.[0];
      if (!record?.geocase_id || record.latitude == null || record.longitude == null) return [];
      const latitude = Number(record.latitude), longitude = Number(record.longitude);
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return [];
      return [{ ...record, latitude, longitude, has_map: true, mapCount: 1 }];
    });

  } catch { if (!disposed) failed.value = true; }
  finally { if (!disposed) loading.value = false; }
});
onBeforeUnmount(() => { disposed = true; });
</script>
<template>
  <section :aria-label="t('datasetDetail.map')" class="overflow-hidden rounded-xl border border-default">
    <div class="flex flex-wrap items-center justify-between gap-3 bg-muted/30 px-4 py-3">
      <div>
        <div class="flex flex-wrap items-center gap-3">
          <h2 class="flex items-center gap-2 text-sm font-semibold"><UIcon name="i-lucide-map" aria-hidden="true" />{{ t("datasetDetail.map") }}</h2>
          <UPopover v-if="!loading && !failed && coordinateRecords > 0">
            <UButton color="primary" variant="soft" size="sm" icon="i-lucide-info" :label="t('datasetDetail.mapHelp')" />
            <template #content>
              <div class="w-80 max-w-[calc(100vw-2rem)] space-y-2 p-4 text-sm leading-6">
                <p>{{ t("datasetDetail.mapRecordLimit") }}</p>
                <p>{{ t("datasetDetail.mapNote") }}</p>
              </div>
            </template>
          </UPopover>
        </div>
        <div v-if="!loading && !failed && coordinateRecords !== null" role="status" class="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold">
          <p>{{ t("datasetDetail.mapLoadedLocations", { count: n(points.length) }) }}</p>
        </div>
        <p v-if="!loading && !failed && coordinateRecords === 0" role="status" class="mt-2 text-sm text-muted">{{ t("datasetDetail.mapNoLocations") }}</p>
      </div>
      <div class="flex gap-1">
        <UButton v-if="open" color="neutral" variant="ghost" size="sm" :icon="expanded ? 'i-lucide-minimize-2' : 'i-lucide-maximize-2'" :aria-label="t(expanded ? 'search.layout.reduceMap' : 'search.layout.expandMap')" :aria-pressed="expanded" @click="expanded = !expanded" />
        <UButton color="neutral" variant="ghost" size="sm" :icon="open ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'" :label="t(open ? 'search.layout.hideMap' : 'search.layout.showMap')" :aria-expanded="open" aria-controls="dataset-map-content" @click="open = !open" />
      </div>
    </div>
    <p v-if="failed" role="status" class="p-4">{{ t("datasetDetail.mapError") }}</p>
    <div id="dataset-map-content" v-show="open" class="relative">
      <UProgress v-if="loading" class="absolute inset-x-0 top-0 z-1000" size="xs" />
      <DatasetMap selectable-locations @select-location="selectLocation" map-id="dataset-map" :open="open" :height-class="expanded ? 'h-[65vh]' : 'h-112.5'" :response-results="points" :response-results-count="points.length" />
    </div>
  </section>
</template>
