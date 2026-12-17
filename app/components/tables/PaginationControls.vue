<script setup lang="ts">
withDefaults(defineProps<{
  page: number;
  total: number;
  itemsPerPage: number;
  itemsPerPageOptions: number[];
  compact: boolean;
  showPageSize?: boolean;
}>(), { showPageSize: true });

const emit = defineEmits<{
  "update:options": [options: { page: number; itemsPerPage: number }];
}>();
</script>

<template>
  <div class="flex items-center gap-2 tabular-nums @lg:gap-4">
    <div v-if="showPageSize" class="flex items-center gap-2">
      <span class="hidden text-sm whitespace-nowrap text-muted @4xl:inline">
        {{ $t("frontPage.map.itemsPerPageText") }}
      </span>
      <USelect
        :model-value="itemsPerPage"
        :items="itemsPerPageOptions"
        :content="{ bodyLock: false }"
        :aria-label="$t('frontPage.map.itemsPerPageText')"
        :ui="{ content: 'z-[5000] min-w-24' }"
        color="neutral"
        class="w-22"
        @update:model-value="emit('update:options', { page: 1, itemsPerPage: $event })"
      />
    </div>
    <UPagination
      :page="page"
      :total="total"
      :items-per-page="itemsPerPage"
      :sibling-count="compact ? 0 : 1"
      :aria-label="$t('a11y.pagination')"
      variant="ghost"
      :ui="{
        first: 'hidden @md:inline-flex',
        last: 'hidden @md:inline-flex',
        item: 'hidden aria-[current=page]:inline-flex @2xl:inline-flex',
        ellipsis: 'hidden @2xl:inline-flex',
        list: 'gap-0 @md:gap-1',
      }"
      @update:page="emit('update:options', { page: $event, itemsPerPage })"
    />
  </div>
</template>
