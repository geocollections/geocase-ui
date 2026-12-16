<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "#imports";

const route = useRoute();
const searchPath = computed(() =>
  route.params.locale ? `/${route.params.locale}/search` : "/search",
);
const returnPath = computed(() => {
  if (typeof window === "undefined") return searchPath.value;
  const savedPath = window.sessionStorage.getItem("geocase:last-search-path");
  return savedPath?.split(/[?#]/)[0] === searchPath.value
    ? savedPath
    : searchPath.value;
});
</script>

<template>
  <NuxtLink
    :to="returnPath"
    class="bg-muted text-highlighted mb-4 inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold no-underline transition-colors hover:bg-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
  >
    <UIcon name="i-lucide-arrow-left" class="size-4" aria-hidden="true" />
    {{ $t("detail.goBack") }}
  </NuxtLink>
</template>
