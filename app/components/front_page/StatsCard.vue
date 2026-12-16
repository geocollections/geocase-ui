<script setup lang="ts">
import { useRouter } from "#imports";
import { useSearchStore } from "@/stores/search";
import { useAppNavigation } from "@/composables/useAppNavigation";

const props = defineProps<{
  text: string;
  count: string | number;
  id: number;
}>();

const router = useRouter();
const searchStore = useSearchStore();
const { localePath } = useAppNavigation();

async function viewInfo() {
  if (props.id === 4) {
    await router.push(localePath("/dataset"));
    return;
  }
  if (props.id === 2) {
    await router.push(localePath("/institution"));
    return;
  }
  if (props.id === 3 && !searchStore.search.country.showCheckboxes) {
    searchStore.updateSearchField({ id: "country", showCheckboxes: true });
  }
  await router.push(localePath("/search"));
}
</script>

<template>
  <UButton
    color="neutral"
    variant="ghost"
    class="text-home-ink hover:bg-home-hover focus-visible:outline-home-focus flex w-full flex-col items-center gap-1 rounded-2xl px-5 py-5 focus-visible:outline-3 focus-visible:-outline-offset-3 max-[600px]:flex-row max-[600px]:justify-between max-[600px]:gap-4 max-[600px]:border max-[600px]:border-home-border max-[600px]:bg-white max-[600px]:px-4 max-[600px]:py-4"
    @click="viewInfo"
  >
    <span
      class="text-[clamp(2rem,3.5vw,3rem)] leading-tight font-extrabold tracking-[-0.04em]"
    >
      {{ count }}
    </span>
    <span
      class="text-home-muted flex items-center gap-3 text-sm font-medium max-[600px]:text-right max-[600px]:leading-snug"
    >
      {{ text }}
      <UIcon name="i-lucide-arrow-up-right" aria-hidden="true" />
    </span>
  </UButton>
</template>
