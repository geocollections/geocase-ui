<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from "vue";
import { useI18n } from "vue-i18n";
import { useSearchStore } from "@/stores/search";
import type { ExportColumn } from "#shared/utils/exportRecords";

const props = defineProps<{ headers: ExportColumn[] }>();
const { t } = useI18n();
const store = useSearchStore();
const route = useRoute();
const payload = useTemplateRef<HTMLInputElement>("payload");
const downloadTarget = useId();
const copying = ref(false);
const failed = ref(false);
const disabled = computed(() => store.isLoading || store.resultsError || !store.responseResults.length || copying.value);
let controller: AbortController | undefined;

function columns(): ExportColumn[] {
  const headers = [...props.headers];
  if (!headers.some(({ value }) => value === "geocase_id")) {
    headers.unshift({ value: "geocase_id", text: "GeoCASe ID" });
  }
  return headers;
}

function exportRequest(format: "csv" | "xlsx" | "clipboard", all = false) {
  const page = all ? undefined : { number: store.page, size: store.paginateBy };
  return JSON.stringify({ filters: route.query, columns: columns(), format, page });
}

function download(format: "csv" | "xlsx", all = false) {
  const input = payload.value;
  if (!input?.form) return;
  failed.value = false;
  input.value = exportRequest(format, all);
  input.form.submit();
}

function onFrameLoad(event: Event) {
  // A successful attachment goes to the download manager. Only errors render in the frame.
  const frame = event.target as HTMLIFrameElement;
  if (frame.contentDocument?.location.pathname === "/api/export") failed.value = true;
}

async function copyPage() {
  const active = new AbortController();
  controller = active;
  copying.value = true;
  failed.value = false;
  try {
    const response = await fetch("/api/export", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: exportRequest("clipboard"),
      signal: active.signal,
    });
    if (!response.ok) throw new Error("Export failed");
    await navigator.clipboard.writeText(await response.text());
  } catch {
    if (!active.signal.aborted) failed.value = true;
  } finally {
    copying.value = false;
    controller = undefined;
  }
}

onBeforeUnmount(() => controller?.abort());

const exportItems = computed(() => [
  {
    label: t("search.export.currentPage"),
    children: [
      { label: "CSV", onSelect: () => download("csv") },
      { label: "XLSX (Excel)", onSelect: () => download("xlsx") },
      { label: t("search.table.clipboard"), onSelect: copyPage },
    ],
  },
  { label: t("search.export.allResults"), onSelect: () => download("csv", true) },
]);
</script>

<template>
  <div class="flex max-w-full flex-wrap items-center gap-2">
    <UDropdownMenu
      :modal="false"
      :items="exportItems"
      :content="{ align: 'end', side: 'bottom', sideOffset: 8 }"
    >
      <UButton
        icon="i-lucide-file-output"
        :disabled="disabled"
        :loading="copying"
        color="neutral"
        variant="outline"
        size="lg"
        :aria-label="t('search.export.export')"
        :title="t('search.table.tooltipExport')"
      />
    </UDropdownMenu>
    <form hidden method="post" action="/api/export" :target="downloadTarget">
      <input ref="payload" type="hidden" name="payload">
    </form>
    <iframe hidden :name="downloadTarget" :title="t('search.export.export')" @load="onFrameLoad" />
    <span v-if="failed" role="alert" class="text-sm text-error">
      {{ t("search.export.downloadFailed") }}
    </span>
  </div>
</template>
