<script setup>
import { computed } from "vue";
import { useSearchStore } from "@/stores/search";
const search = useSearchStore();
const route = useRoute();
const { t } = useI18n();
const toast = useToast();

async function copySearchLink() {
  try {
    await navigator.clipboard.writeText(window.location.href);
    toast.add({ title: t("search.linkCopied"), color: "success", icon: "i-lucide-check" });
  } catch {
    toast.add({ title: t("search.linkCopyFailed"), color: "error", icon: "i-lucide-circle-alert" });
  }
}

const filterIds = computed(() => {
  const ids = search.searchIds.filter((id) => {
    const value = search.search[id]?.value;
    return value != null && String(value).trim() !== "";
  });
  if (route.query.wkt) {
    ids.push("wkt");
  }
  return ids;
});
</script>

<template>
  <header class="flex items-center gap-2 px-4 py-3 sm:gap-4 sm:px-6">
    <div class="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2">
      <slot />
      <ActiveSearchFilters v-if="filterIds.length" :filter-ids="filterIds" />
    </div>
    <UButton
      type="button"
      icon="i-lucide-link-2"
      color="neutral"
      variant="ghost"
      class="shrink-0 border-0 active:ring-0 focus:not-focus-visible:outline-none"
      :aria-label="t('search.copySearchLink')"
      :title="t('search.copySearchLink')"
      @click="copySearchLink"
    />
  </header>
</template>
