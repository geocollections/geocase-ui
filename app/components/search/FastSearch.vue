<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { useRoute, useRouter } from "#imports";
import { storeToRefs } from "pinia";
import { useI18n } from "vue-i18n";
import { useSearchStore } from "@/stores/search";
import HelpButton from "@/components/search/fast_search/HelpButton.vue";

const props = withDefaults(
  defineProps<{
    inAppHeader?: boolean;
    hero?: boolean;
  }>(),
  { inAppHeader: false, hero: false },
);

const route = useRoute();
const router = useRouter();
const { locale, t } = useI18n();
const searchStore = useSearchStore();
const { search } = storeToRefs(searchStore);
const showHelp = ref(false);
const fastSearch = ref(String(search.value.q.value ?? ""));
let updateTimer: ReturnType<typeof setTimeout> | undefined;

function updateStore(value: string) {
  searchStore.updateSearchField({ id: "q", value });
  searchStore.updateSortBy([]);
  searchStore.updateSortDesc([]);
  if (searchStore.page !== 1) searchStore.updatePage(1);
}

function scheduleStoreUpdate(value: string) {
  clearTimeout(updateTimer);
  updateTimer = setTimeout(() => {
    updateStore(value);
    updateTimer = undefined;
  }, 250);
}

function cancelStoreUpdate() {
  clearTimeout(updateTimer);
  updateTimer = undefined;
}

function updateInput(value: string | number) {
  fastSearch.value = String(value);
  scheduleStoreUpdate(fastSearch.value);
}
watch(
  () => search.value.q.value,
  (value) => {
    if (updateTimer !== undefined) return;
    const normalizedValue = String(value ?? "");
    if (normalizedValue !== fastSearch.value)
      fastSearch.value = normalizedValue;
  },
);

onBeforeUnmount(cancelStoreUpdate);

const searchRoute = computed(() => ({
  name: "Search",
  params: locale.value !== "en" ? { locale: locale.value } : {},
  query: { ...route.query, q: fastSearch.value || undefined, page: 1 },
}));

async function submitSearch() {
  cancelStoreUpdate();
  updateStore(fastSearch.value);
  await router.push(searchRoute.value);
}
</script>

<template>
  <div
    class="flex w-full"
    :class="[
      inAppHeader ? 'px-4' : 'py-6',
      hero ? 'justify-start' : 'justify-center',
    ]"
  >
    <form
      class="w-full"
      :class="
        hero
          ? 'max-w-135 overflow-hidden rounded-2xl'
          : inAppHeader
            ? 'max-w-none'
            : 'px-2 sm:max-w-3/4 md:max-w-5/12 lg:max-w-1/3'
      "
      role="search"
      @submit.prevent="submitSearch"
    >
      <UInput
        :model-value="fastSearch"
        @update:model-value="updateInput"
        :placeholder="t('frontPage.quickSearch')"
        :aria-label="t('frontPage.quickSearch')"
        :autofocus="route.name === 'FrontPage'"
        autocomplete="off"
        color="neutral"
        variant="outline"
        :size="inAppHeader ? 'md' : 'xl'"
        class="w-full font-semibold"
        :ui="{
          base: hero
            ? 'min-h-14 rounded-2xl bg-white text-base text-slate-950 ring-white/70'
            : inAppHeader
              ? 'bg-white text-base text-slate-950'
              : 'min-h-15 bg-white text-xl text-slate-950',
          trailing: hero ? 'pe-2' : 'pe-1',
        }"
      >
        <template #trailing>
          <div class="flex items-center gap-1">
            <UButton
              v-if="!inAppHeader"
              type="button"
              icon="i-lucide-circle-help"
              color="neutral"
              variant="ghost"
              size="lg"
              :class="hero ? 'rounded-2xl' : undefined"
              :aria-label="t('searchHelp.title')"
              @click="showHelp = true"
            />
            <UButton
              type="submit"
              icon="i-lucide-search"
              :color="hero ? 'neutral' : 'primary'"
              :variant="hero ? 'solid' : 'ghost'"
              :size="inAppHeader ? 'md' : 'lg'"
              :label="hero ? t('header.search') : undefined"
              :aria-label="t('frontPage.quickSearch')"
              :class="
                hero
                  ? 'rounded-2xl bg-black text-white hover:bg-neutral-800'
                  : undefined
              "
            />
          </div>
        </template>
      </UInput>
    </form>

    <HelpButton :show-help="showHelp" @close="showHelp = false" />
  </div>
</template>
