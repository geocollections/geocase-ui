<script setup lang="ts">
import { computed, ref, useId, watch } from "vue";

const props = withDefaults(
  defineProps<{
    text?: string | null;
    threshold?: number;
  }>(),
  { threshold: 280 },
);

const expanded = ref(false);
const contentId = useId();
const content = computed(() => String(props.text ?? ""));
const isLong = computed(() => content.value.length > props.threshold);
const preview = computed(() => {
  const beginning = content.value.slice(0, props.threshold);
  const lastSpace = beginning.lastIndexOf(" ");
  const end = lastSpace > props.threshold * 0.7 ? lastSpace : beginning.length;
  return `${beginning.slice(0, end).trimEnd()}…`;
});

watch(
  () => props.text,
  () => {
    expanded.value = false;
  },
);
</script>

<template>
  <div class="max-w-[80ch]">
    <p
      :id="contentId"
      class="m-0 leading-[1.65] whitespace-pre-line wrap-anywhere"
      :class="{ 'line-clamp-4': isLong && !expanded }"
    >
      {{ isLong && !expanded ? preview : content }}
    </p>
    <UButton
      v-if="isLong"
      :label="$t(expanded ? 'detail.showLess' : 'detail.showMore')"
      :trailing-icon="
        expanded ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'
      "
      :aria-expanded="expanded"
      :aria-controls="contentId"
      color="primary"
      variant="link"
      size="sm"
      class="mt-2 p-0 font-semibold"
      @click="expanded = !expanded"
    />
  </div>
</template>
