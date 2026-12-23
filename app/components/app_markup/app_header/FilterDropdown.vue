<script setup lang="ts">
import type { FilterField } from "@/stores/query";
import type { FilterBucket } from "@/services/SearchService";

const props = defineProps<{
  title: FilterField
  items: FilterBucket[]
  filters: Set<string>
}>();
const emit = defineEmits<{ select: [value: string, field: FilterField] }>();
const { removeFilter } = useQueryStore();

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
        <span class="flex">
            <UButton
            :label="`${t(`search.table.${title}`)}`"
            :trailing-icon="open ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
            color="neutral"
            variant="ghost"
            :ui="{ label: 'font-bold' }"
            class="text-highlighted min-w-0 flex-1 justify-between px-0 font-bold hover:bg-transparent active:bg-transparent w-full"
            @click="open = !open"
            />

            <UButton
              v-if="filters.size > 0"
              icon="i-lucide-trash"
              variant="link"
              class="hover:bg-red-100"
              :ui="{ leadingIcon: 'text-red-500' }"
              @click="removeFilter(title)"
            />
        </span>

        <div v-if="open" class="space-y-2 pt-3 pb-1">
            <UCheckbox v-for="{key, doc_count: count} in rows"
                :key="key"
                :model-value="filters.has(key)"
                :label="`${key} (${count.toLocaleString(undefined)})`"
                :ui="{ label: 'text-highlighted' }"
                @update:model-value="toggleFilter(key)"
            />
        </div>

        <UButton
          :label="t(showMore ? 'search.drawer.less' : 'search.drawer.more')"
          :icon="showMore ? 'i-lucide-minus' : 'i-lucide-plus'"
          color="neutral"
          variant="link"
          class="text-highlighted font-semibold"
          @click="showMore = !showMore"
        />
    </div>
</template>
