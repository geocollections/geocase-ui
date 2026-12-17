<script setup lang="ts">
import type { DropdownMenuItem } from "@nuxt/ui";

const props = defineProps<{
  headers: { value: string; text: string }[];
  selected: string[];
}>();
const emit = defineEmits<{
  toggle: [key: string];
  reset: [];
}>();
const { t } = useI18n();

const items = computed<DropdownMenuItem[][]>(() => [
  [{
    label: t("search.table.tooltipResetHeaders"),
    icon: "i-lucide-rotate-ccw",
    onSelect: () => emit("reset"),
  }],
  props.headers.map(({ value, text }) => ({
    type: "checkbox" as const,
    label: text,
    checked: props.selected.includes(value),
    disabled: props.selected.length === 1 && props.selected[0] === value,
    onSelect: (event: Event) => event.preventDefault(),
    onUpdateChecked: () => emit("toggle", value),
  })),
]);
</script>

<template>
  <UDropdownMenu
    :modal="false"
    :items="items"
    :filter="{ placeholder: t('search.table.filter') }"
    :content="{ align: 'start' }"
    :ui="{
      content: 'z-[5000] w-60 max-h-[min(600px,var(--reka-dropdown-menu-content-available-height))]',
      viewport: 'min-h-0 overflow-y-auto overscroll-contain',
    }"
  >
    <UButton
      icon="i-lucide-columns-3"
      color="neutral"
      variant="outline"
      size="lg"
      :aria-label="t('search.table.columns')"
      :title="t('search.table.columns')"
    />
  </UDropdownMenu>
</template>
