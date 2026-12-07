<script setup lang="ts">
import type { FilterField } from "@/stores/query";
import type { FilterBucket } from "@/services/SearchService";

const props = defineProps<{
  title: FilterField
  items: FilterBucket[]
  filters: Set<string>
}>();
const emit = defineEmits<{ select: [value: string, field: FilterField] }>();

const { t } = useI18n();
const open = ref(true);
const showMore = ref(false);
const rows = computed(() => showMore.value ? props.items : props.items.slice(0, 4));

function toggleFilter(filter: string){
    emit('select', filter, props.title);
}

</script>
<template>
    <div>
        <UButton
        :label="t(`search.table.${title}`)"
        :trailing-icon="open ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
        color="neutral"
        variant="ghost"
        :ui="{ label: 'tw:font-bold' }"
        class="tw:text-highlighted tw:min-w-0 tw:flex-1 tw:justify-between tw:px-0 tw:font-bold tw:hover:bg-transparent tw:active:bg-transparent tw:w-full"
        @click="open = !open"
        />
        <div v-if="open" class="tw:space-y-2 tw:pt-3 tw:pb-1">
            <UCheckbox v-for="{key, doc_count: count} in rows"
                :key="key"
                :model-value="filters.has(key)"
                :label="`${key} (${count.toLocaleString(undefined)})`"
                :ui="{ label: 'tw:text-highlighted' }"
                @update:model-value="toggleFilter(key)"
            />
            <UButton
              v-if="true"
              :label="t(showMore ? 'search.drawer.less' : 'search.drawer.more')"
              :icon="showMore ? 'i-lucide-minus' : 'i-lucide-plus'"
              color="neutral"
              variant="link"
              class="tw:text-highlighted tw:font-semibold"
              @click="showMore = !showMore"
            />
        </div>
    </div>
</template>