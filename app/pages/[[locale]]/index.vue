<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { useFrontpageStore } from "@/stores/frontpage";
import { useAppNavigation } from "@/composables/useAppNavigation";
import HoverCard from "@/components/front_page/HoverCard.vue";
import StatsCard from "@/components/front_page/StatsCard.vue";
import MapCard from "@/components/front_page/MapCard.vue";

definePageMeta({ name: "FrontPage", path: "/:locale(en|ee|de)?" });

const { t } = useI18n();
const frontpage = useFrontpageStore();
const { localePath } = useAppNavigation();
const stats = computed(() => frontpage.stats);
const cards = computed(() => frontpage.cardIds.map((id) => frontpage.getCards[id as keyof typeof frontpage.getCards]));

useHead(() => ({ title: t("frontPage.title") }));
</script>

<template>
  <div class="bg-home-surface text-home-ink">
    <UContainer class="pb-18">
      <div
        class="border-home-border grid grid-cols-4 border-b py-7 max-[600px]:grid-cols-1 max-[600px]:gap-3 max-[600px]:py-6"
      >
        <StatsCard
          v-for="item in stats"
          :id="item.id"
          :key="item.id"
          :text="item.text"
          :count="item.count"
        />
      </div>

      <section
        class="mt-16 max-[600px]:mt-10"
        aria-labelledby="collections-title"
      >
        <div
          class="mb-7 flex items-end justify-between gap-6 max-[600px]:flex-col max-[600px]:items-start"
        >
          <div>
            <p
              class="text-home-muted mb-2.5 text-xs font-extrabold tracking-[0.16em] uppercase"
            >
              {{ t("frontPage.collectionsEyebrow") }}
            </p>
            <h2
              id="collections-title"
              class="text-[clamp(1.75rem,3vw,2.5rem)] leading-tight font-semibold tracking-[-0.035em]"
            >
              {{ t("frontPage.collectionsTitle") }}
            </h2>
          </div>
          <NuxtLink
            :to="localePath('/search')"
            class="text-home-link flex shrink-0 items-center gap-2 font-bold no-underline hover:underline"
          >
            {{ t("frontPage.browseAll") }}
            <UIcon name="i-lucide-arrow-right" aria-hidden="true" />
          </NuxtLink>
        </div>

        <div
          class="grid grid-cols-6 auto-rows-fr gap-x-7 gap-y-10 [@media(600px<width<=960px)]:grid-cols-4 [@media(width<=600px)]:grid-cols-1 [@media(width<=600px)]:auto-rows-auto [@media(width<=600px)]:gap-7"
        >
          <HoverCard
            v-for="card in cards"
            :key="card.title"
            :card="card"
            class="col-span-2 min-w-0 [@media(width>960px)]:nth-[4]:col-start-2 [@media(600px<width<=960px)]:last:col-start-2 [@media(width<=600px)]:col-span-1"
          />
        </div>
      </section>

      <section
        class="mt-16 max-[600px]:mt-10"
        aria-labelledby="map-title"
      >
        <div
          class="mb-7 flex items-end justify-between gap-6 max-[600px]:flex-col max-[600px]:items-start"
        >
          <div>
            <p
              class="text-home-muted mb-2.5 text-xs font-extrabold tracking-[0.16em] uppercase"
            >
              {{ t("frontPage.mapEyebrow") }}
            </p>
            <h2
              id="map-title"
              class="text-[clamp(1.75rem,3vw,2.5rem)] leading-tight font-semibold tracking-[-0.035em]"
            >
              {{ t("frontPage.mapTitle") }}
            </h2>
          </div>
          <p class="text-home-muted max-w-sm leading-relaxed">
            {{ t("frontPage.mapDescription") }}
          </p>
        </div>
        <div
          class="border-home-border h-125 overflow-hidden rounded-2xl border bg-white max-[600px]:h-95"
        >
          <MapCard />
        </div>
      </section>
    </UContainer>
  </div>
</template>
