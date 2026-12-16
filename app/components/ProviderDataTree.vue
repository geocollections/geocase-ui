<script setup lang="ts">
import { computed } from "vue";

defineOptions({ name: "ProviderDataTree" });
const props = withDefaults(
  defineProps<{
    data: unknown;
    depth?: number;
  }>(),
  { depth: 0 },
);

const entries = computed(() =>
  props.data !== null && typeof props.data === "object"
    ? Object.entries(props.data)
    : [],
);
</script>

<template>
  <ul
    class="space-y-1 pl-3 text-sm leading-relaxed text-highlighted"
  >
    <li v-for="[key, value] in entries" :key="key" class="min-w-0">
      <details
        v-if="value !== null && typeof value === 'object'"
        :open="true"
        class="group"
      >
        <summary
          class="cursor-pointer rounded-md px-2 py-1 font-semibold hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary"
        >
          {{ key }}
        </summary>
        <ProviderDataTree :data="value" :depth="depth + 1" />
      </details>
      <div v-else class="rounded-md px-2 py-1 wrap-anywhere">
        <span class="font-semibold">{{ key }}:</span>
        {{ value }}
      </div>
    </li>
  </ul>
</template>
