<script setup lang="ts">
import { computed } from "vue";
import { useRouter } from "#imports";
import { useSearchStore } from "@/stores/search";
import { useAppNavigation } from "@/composables/useAppNavigation";

type CollectionCard = {
  title: string;
  text: string;
  button: string;
  image?: string;
  imageModifiers?: {
    rotate: number;
    width: number;
    height: number;
    fit: string;
    quality: number;
    position?: string;
  };
  icon?: string;
  imageAltText: string;
  url: string;
};

const props = defineProps<{ card: CollectionCard }>();
const router = useRouter();
const searchStore = useSearchStore();
const { localePath } = useAppNavigation();
const isMeteoriteCard = computed(() =>
  props.card.url.includes('recordbasis="Meteorite"'),
);

async function openCollection() {
  if (props.card.url.endsWith('recordbasis="Meteorite"'))
    searchStore.removeStratigraphyFromTableHeaders();
  searchStore.resetSearch();

  const target = new URL(props.card.url, "https://geocase.eu");
  await router.push({
    path: localePath(target.pathname),
    query: Object.fromEntries(target.searchParams),
  });
}
</script>

<template>
  <UButton
    type="button"
    color="neutral"
    variant="ghost"
    class="group flex h-full w-full cursor-pointer flex-col items-stretch gap-0 rounded-xl border-0 bg-transparent p-0 text-left font-normal text-base leading-normal text-home-ink hover:bg-transparent active:bg-transparent focus-visible:outline-2 focus-visible:outline-home-focus focus-visible:outline-offset-6 max-[600px]:overflow-hidden max-[600px]:rounded-2xl max-[600px]:border max-[600px]:border-home-border max-[600px]:bg-white max-[600px]:shadow-[0_4px_18px_rgb(32_57_50/0.06)] max-[600px]:hover:bg-white max-[600px]:active:bg-white"
    @click="openCollection"
  >
    <span
      class="block aspect-[16/10] w-full shrink-0 overflow-hidden rounded-xl bg-home-hero max-[600px]:aspect-[16/9] max-[600px]:rounded-none"
    >
      <NuxtImg
        v-if="card.image && card.imageModifiers"
        :src="card.image"
        :modifiers="card.imageModifiers"
        :alt="card.imageAltText"
        width="800"
        height="500"
        class="block h-full w-full object-cover object-center origin-center scale-[1.1] transition-transform duration-350 ease-[ease] motion-safe:group-hover:scale-[1.14] motion-safe:group-focus-visible:scale-[1.14] motion-reduce:transition-none"
        :class="
          isMeteoriteCard ? 'grayscale-[0.55] saturate-[0.6]' : undefined
        "
      />
      <img
        v-else-if="card.image"
        :src="card.image"
        :alt="card.imageAltText"
        class="block h-full w-full object-cover transition-transform duration-350 ease-[ease] motion-safe:group-hover:scale-[1.035] motion-safe:group-focus-visible:scale-[1.035] motion-reduce:transition-none"
        :class="
          isMeteoriteCard ? 'grayscale-[0.55] saturate-[0.6]' : undefined
        "
      />
      <span
        v-else
        class="flex h-full items-center justify-center bg-[radial-gradient(ellipse_at_30%_20%,#38584b,#13201f_80%)] text-home-accent"
        aria-hidden="true"
      >
        <UIcon :name="card.icon" class="size-20" />
      </span>
    </span>
    <span
      class="flex w-full flex-1 flex-col px-0.5 pt-5 max-[600px]:p-5"
    >
      <span class="flex items-center justify-between gap-3">
        <span
          class="text-2xl font-bold leading-[1.2] tracking-[-0.035em]"
          >{{ card.title }}</span
        >
        <span
          class="flex size-8.5 shrink-0 items-center justify-center rounded-full border border-home-border transition-[background,border-color,transform] duration-200 ease-[ease] group-hover:border-home-accent group-hover:bg-home-accent group-focus-visible:border-home-accent group-focus-visible:bg-home-accent motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5 motion-safe:group-focus-visible:translate-x-0.5 motion-safe:group-focus-visible:-translate-y-0.5 motion-reduce:transition-none"
          aria-hidden="true"
        >
          <UIcon name="i-lucide-arrow-up-right" />
        </span>
      </span>
      <span
        class="mt-2.5 mb-4.5 text-[0.9375rem] leading-[1.6] text-home-muted"
        >{{ card.text }}</span
      >
      <span
        class="mt-auto text-[0.8125rem] font-bold text-home-link max-[600px]:border-t max-[600px]:border-home-border max-[600px]:pt-3.5"
        >{{ card.button }}</span
      >
    </span>
  </UButton>
</template>
