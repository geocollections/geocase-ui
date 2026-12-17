<script setup lang="ts">
import { watch } from "vue";
import { useSearchStore } from "@/stores/search";
import { useI18n } from "vue-i18n";
import SearchFilters from "./SearchFilters.vue";
const drawer = defineModel<boolean>("drawer", { required: true });
const { isDesktop } = defineProps<{ isDesktop: boolean }>();
const { t } = useI18n();
const search = useSearchStore();
let trigger: HTMLElement | null = null;
watch(drawer, (open) => {
  if (open && !isDesktop && typeof document !== "undefined")
    trigger = document.activeElement as HTMLElement;
});
function restoreFocus(event: Event) {
  event.preventDefault();
  const target = trigger?.isConnected
    ? trigger
    : document.getElementById("search-filters-toggle");
  target?.focus();
}

function toggleDrawer(){
  drawer.value = !drawer.value;
}
</script>

<template>
  <div class="sticky top-16 z-10 flex h-[calc(100dvh-4rem)] shrink-0 self-start shadow-sm">
    <SearchDrawerRail
      id="search-filters-toggle"
      :expanded="drawer"
      @click="toggleDrawer"
    />
    <aside
      v-if="isDesktop"
      v-show="drawer"
      id="search-filters-panel"
      :aria-label="t('search.drawer.filters')"
      class="flex w-87.5 flex-col bg-default"
    >
      <SearchFilters />
    </aside>
  </div>
  <USlideover
    v-if="!isDesktop"
    v-model:open="drawer"
    side="left"
    :close="false"
    :title="t('search.drawer.filters')"
    :content="{ onCloseAutoFocus: restoreFocus }"
    :ui="{
      overlay: 'z-[3290]',
      content: 'z-[3300] max-w-98.5 max-lg:[&_:is(button:not([role=checkbox]),[role=combobox],[role=tab])]:min-h-11 max-lg:[&_:is(button:not([role=checkbox]),[role=combobox],[role=tab])]:min-w-11',
      header: 'bg-default/95 backdrop-blur',
      title:
        'text-highlighted text-xl font-extrabold tracking-tight',
      body: 'flex min-h-0 overflow-hidden bg-default p-0 sm:p-0',
    }"
  >
    <template #body>
      <SearchDrawerRail expanded @click="drawer = false" />
      <SearchFilters id="search-filters-panel" class="min-w-0" />
    </template>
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
