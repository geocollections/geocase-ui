<script setup>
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

</script>

<template>
  <header class="flex items-center gap-2 px-4 py-3 sm:gap-4 sm:px-6">
    <div class="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2">
      <slot />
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
