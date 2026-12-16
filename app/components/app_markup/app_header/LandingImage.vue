<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { useAppNavigation } from "@/composables/useAppNavigation";
import FastSearch from "@/components/search/FastSearch.vue";

const { t } = useI18n();
const { localePath } = useAppNavigation();
</script>

<template>
  <section
    class="bg-home-hero relative isolate overflow-hidden text-white"
  >
    <img
      src="https://files.geocollections.info/img/geocase/front_page/geocase_landing3.jpg"
      :alt="t('header.landingPageAltText')"
      class="absolute inset-0 -z-20 size-full object-cover saturate-[0.7]"
    />
    <div
      class="absolute inset-0 -z-10 bg-[#9438c8]/20 mix-blend-color"
      aria-hidden="true"
    />
    <div
      class="from-home-hero/98 via-home-hero/75 to-home-hero/25 absolute z-0 inset-0 bg-linear-to-r"
    />

    <UContainer
      class="relative z-10 flex min-h-135 items-center py-16 sm:py-20"
    >
      <div class="max-w-3xl">
        <p
          class="text-home-accent mb-6 text-xs font-extrabold tracking-[0.18em] uppercase"
        >
          GeoCASe / {{ t("frontPage.heroEyebrow") }}
        </p>
        <h1
          class="max-w-205 text-[clamp(2.5rem,5vw,4.5rem)] leading-[1.06] font-extrabold tracking-[-0.045em]"
        >
          <span class="block">GeoCASe 2.0</span>
          <span class="block">{{ t("frontPage.title") }}</span>
        </h1>
        <p
          class="text-home-hero-muted mt-6 max-w-2xl text-lg leading-relaxed sm:text-2xl"
        >
          {{ t("frontPage.heroDescription") }}
        </p>
        <FastSearch hero />
        <NuxtLink
          :to="localePath('/search')"
          class="hover:text-home-accent focus-visible:outline-home-accent inline-flex items-center gap-3 rounded-2xl font-bold text-white no-underline transition-colors focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          {{ t("frontPage.browseAll") }}
          <UIcon name="i-lucide-arrow-right" aria-hidden="true" />
        </NuxtLink>
      </div>
    </UContainer>
  </section>
</template>
