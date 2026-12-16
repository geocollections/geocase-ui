<script setup lang="ts">
import { watch } from "vue";
import { useSearchStore } from "@/stores/search";
import { useI18n } from "vue-i18n";
import { useDesktopLayout } from "@/composables/useDesktopLayout";
import SearchFilters from "./SearchFilters.vue";
const drawer = defineModel<boolean>("drawer", { required: true });
const { isDesktop } = useDesktopLayout();
const { t } = useI18n();
const search = useSearchStore();
let trigger: HTMLElement | null = null;
watch(drawer, (open) => {
  if (open && typeof document !== "undefined")
    trigger = document.activeElement as HTMLElement;
});
function restoreFocus(event: Event) {
  event.preventDefault();
  const target = trigger?.isConnected
    ? trigger
    : document.getElementById("search-filters-toggle");
  target?.focus();
}
</script>

<template>
  <aside
    id="search-filters-panel"
    v-if="isDesktop"
    v-show="drawer"
    :aria-label="t('search.drawer.filters')"
    class="bg-default sticky top-16 z-10 flex h-[calc(100dvh-4rem)] w-87.5 shrink-0 flex-col self-start shadow-lg"
  >
    <div class="min-h-0 flex-1 overflow-x-hidden overflow-y-auto p-4">
      <SearchFilters />
    </div>
  </aside>
  <USlideover
    v-else
    v-model:open="drawer"
    side="left"
    :title="t('search.drawer.filters')"
    :content="{ onCloseAutoFocus: restoreFocus }"
    :ui="{
      overlay: 'z-[3290]',
      content: 'z-[3300] max-w-87.5 max-lg:[&_:is(button:not([role=checkbox]),[role=combobox],[role=tab])]:min-h-11 max-lg:[&_:is(button:not([role=checkbox]),[role=combobox],[role=tab])]:min-w-11',
      header: 'bg-default/95 backdrop-blur',
      title:
        'text-highlighted text-xl font-extrabold tracking-tight',
      body: 'bg-default p-4 sm:p-4',
    }"
  >
    <template #body
      ><div id="search-filters-panel"><SearchFilters /></div
    ></template>
    <template #footer>
      <UButton
        block
        size="lg"
        color="primary"
        icon="i-lucide-search"
        class="min-h-11"
        :label="
          search.isLoading
            ? t('search.backToResults')
            : t('search.showResults', {
                count: search.responseResultsCount.toLocaleString(),
              })
        "
        @click="drawer = false"
      />
    </template>
  </USlideover>
</template>
