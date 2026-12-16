<script setup lang="ts">
import AppLogo from "@/components/AppLogo.vue";
import { computed } from "vue";
import type { NuxtError } from "#app";
import { clearError, useRequestURL, reloadNuxtApp } from "#imports";
import { en, et, de } from "@nuxt/ui/locale";
import i18n from "@/i18n";

const props = defineProps<{ error: NuxtError }>();
// Keep the current error stable while clearError restores the application.
const initialError = props.error;
const statusCode = Number(
  initialError.status || initialError.statusCode || 500,
);
const notFound = statusCode === 404;
const pathname = useRequestURL().pathname;
type Language = "en" | "ee" | "de";
const language = computed<Language>(() => {
  const prefix = pathname.match(/^\/(en|ee|de)(?:\/|$)/)?.[1];
  return prefix ? (prefix as Language) : i18n.locale.value;
});
const uiLocale = computed(() =>
  language.value === "ee" ? et : language.value === "de" ? de : en,
);
const t = (key: string) =>
  i18n.t(`errorPage.${key}`, {}, { locale: language.value });
const localePath = (path: string) =>
  language.value === "en"
    ? path
    : `/${language.value}${path === "/" ? "" : path}`;
const recover = (path: string) => clearError({ redirect: localePath(path) });
const destinations = [
  {
    path: "/search",
    icon: "i-lucide-search",
    title: "searchTitle",
    description: "searchDescription",
  },
  {
    path: "/institution",
    icon: "i-lucide-landmark",
    title: "institutionsTitle",
    description: "institutionsDescription",
  },
  {
    path: "/help",
    icon: "i-lucide-circle-help",
    title: "helpTitle",
    description: "helpDescription",
  },
];
function skipToContent() {
  document.getElementById("main-content")?.focus();
}
useHead(() => ({
  title: `${t(notFound ? "notFoundTitle" : "errorTitle")} | GeoCASe`,
  htmlAttrs: { lang: language.value === "ee" ? "et" : language.value },
  meta: [{ name: "robots", content: "noindex, nofollow" }],
}));
</script>

<template>
  <UApp :locale="uiLocale">
    <div
      class="flex min-h-dvh flex-col bg-home-surface font-sans text-home-ink"
    >
      <a
        href="#main-content"
        class="skip-link fixed top-2 left-2 z-10000 -translate-y-[200%] rounded-lg border-2 border-home-focus bg-white px-4 py-3 text-geocase-900 focus:translate-y-0"
        @click.prevent="skipToContent"
        >{{ t("skipToContent") }}</a
      >
      <header
        class="border-b border-home-accent/20 bg-home-hero text-white"
      >
        <div
          class="mx-auto flex min-h-18 max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-3 sm:px-8"
        >
          <a
            :href="localePath('/')"
            aria-label="GeoCASe"
            class="rounded-lg font-serif text-[1.75rem] font-bold tracking-[-0.055em] no-underline focus-visible:outline-home-accent"
            @click.prevent="recover('/')"
          >
            <AppLogo />
          </a>
          <nav
            :aria-label="t('navigation')"
            class="flex items-center gap-1 text-sm font-bold"
          >
            <a
              :href="localePath('/')"
              class="inline-flex min-h-11 items-center rounded-xl px-3 text-home-hero-muted no-underline hover:bg-white/10 hover:text-white focus-visible:outline-home-accent"
              @click.prevent="recover('/')"
              >{{ t("home") }}</a
            >
            <a
              :href="localePath('/search')"
              class="inline-flex min-h-11 items-center gap-2 rounded-xl bg-home-accent/15 px-3 text-home-accent no-underline hover:bg-home-accent/25 focus-visible:outline-home-accent"
              @click.prevent="recover('/search')"
              ><UIcon name="i-lucide-search" aria-hidden="true" />{{
                t("search")
              }}</a
            >
          </nav>
        </div>
      </header>

      <main
        id="main-content"
        tabindex="-1"
        class="mx-auto w-full max-w-6xl flex-1 scroll-mt-20 px-5 py-10 sm:px-8 sm:py-16"
      >
        <section
          class="grid items-center gap-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-16"
        >
          <div>
            <p
              class="mb-5 inline-flex items-center gap-2 rounded-full border border-home-border bg-white px-3 py-1.5 text-xs font-extrabold tracking-widest text-home-muted uppercase"
            >
              <span
                class="size-2 rounded-full bg-geocase"
                aria-hidden="true"
              />{{ t("error") }} {{ statusCode }}
            </p>
            <h1
              class="max-w-xl text-[clamp(2.25rem,5vw,4rem)] leading-[1.08] font-bold tracking-[-0.045em] wrap-anywhere"
            >
              {{ t(notFound ? "notFoundTitle" : "errorTitle") }}
            </h1>
            <p
              class="mt-5 max-w-lg text-base leading-7 text-home-muted sm:text-lg sm:leading-8"
            >
              {{ t(notFound ? "notFoundDescription" : "errorDescription") }}
            </p>
            <div class="mt-8 flex flex-wrap gap-3">
              <button
                v-if="!notFound"
                type="button"
                class="inline-flex min-h-12 items-center gap-2 rounded-xl bg-home-hero px-5 py-3 font-bold text-white hover:bg-home-link"
                @click="reloadNuxtApp({ force: true })"
              >
                <UIcon name="i-lucide-rotate-ccw" aria-hidden="true" />{{
                  t("retry")
                }}
              </button>
              <a
                :href="localePath('/search')"
                class="inline-flex min-h-12 items-center gap-2 rounded-xl bg-home-hero px-5 py-3 font-bold text-white no-underline hover:bg-home-link"
                @click.prevent="recover('/search')"
                ><UIcon name="i-lucide-search" aria-hidden="true" />{{
                  t("search")
                }}</a
              >
              <a
                :href="localePath('/')"
                class="inline-flex min-h-12 items-center gap-2 rounded-xl border border-home-border bg-white px-5 py-3 font-bold text-home-link no-underline hover:bg-home-hover"
                @click.prevent="recover('/')"
                ><UIcon name="i-lucide-house" aria-hidden="true" />{{
                  t("backHome")
                }}</a
              >
            </div>
          </div>
          <div
            class="relative mx-auto grid aspect-square w-full max-w-80 place-items-center overflow-hidden rounded-[2.5rem] bg-home-banner sm:max-w-96"
            aria-hidden="true"
          >
            <div
              class="absolute size-[85%] rotate-[-20deg] rounded-[42%] border border-home-link/15"
            />
            <div
              class="absolute size-[65%] rotate-[15deg] rounded-[45%] border border-home-link/20"
            />
            <div
              class="absolute size-[45%] rounded-full bg-white/50"
            />
            <div
              class="relative flex flex-col items-center gap-2"
            >
              <UIcon
                :name="notFound ? 'i-lucide-compass' : 'i-lucide-unplug'"
                class="size-12 text-home-link"
              />
              <span
                class="font-serif text-[clamp(5.5rem,16vw,9rem)] leading-none font-bold tracking-[-0.07em] text-home-ink"
                >{{ statusCode }}</span
              >
            </div>
            <span
              class="absolute top-8 right-10 size-3 rounded-full bg-home-accent"
            />
            <span
              class="absolute bottom-10 left-10 size-2 rounded-full bg-home-link/40"
            />
          </div>
        </section>

        <section
          class="mt-12 border-t border-home-border pt-8 sm:mt-16"
          :aria-label="t('continueExploring')"
        >
          <h2 class="mb-5 text-lg font-bold">
            {{ t("continueExploring") }}
          </h2>
          <div class="grid gap-3 sm:grid-cols-3">
            <a
              v-for="destination in destinations"
              :key="destination.path"
              :href="localePath(destination.path)"
              class="group flex items-start gap-3 rounded-2xl border border-home-border bg-white p-5 text-home-ink no-underline transition-colors hover:border-home-link/30 hover:bg-home-hover"
              @click.prevent="recover(destination.path)"
            >
              <UIcon
                :name="destination.icon"
                class="mt-0.5 size-5 shrink-0 text-home-link"
                aria-hidden="true"
              />
              <div class="min-w-0">
                <h3 class="font-bold">{{ t(destination.title) }}</h3>
                <p class="mt-1 text-sm leading-6 text-home-muted">
                  {{ t(destination.description) }}
                </p>
              </div>
              <UIcon
                name="i-lucide-arrow-up-right"
                class="ml-auto mt-0.5 size-4 shrink-0 text-home-muted"
                aria-hidden="true"
              />
            </a>
          </div>
        </section>
      </main>
      <footer
        class="border-t border-home-border px-5 py-5 text-center text-sm text-home-muted"
      >
        GeoCASe · {{ t("footer") }}
      </footer>
    </div>
  </UApp>
</template>
