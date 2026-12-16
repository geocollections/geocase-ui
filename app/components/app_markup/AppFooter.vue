<script setup lang="ts">
import AppLogo from "@/components/AppLogo.vue";
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { useAppNavigation } from "@/composables/useAppNavigation";

const { t } = useI18n();
const { localePath } = useAppNavigation();
const year = new Date().getFullYear();

const linkGroups = computed(() => [
  {
    title: t("footer.explore"),
    links: [
      { label: t("header.search"), path: "/search" },
      { label: t("datasetsPage.title"), path: "/dataset" },
      { label: t("header.partners"), path: "/institution" },
    ],
  },
  {
    title: t("footer.about"),
    links: [
      { label: t("header.about"), path: "/about" },
      { label: t("header.access"), path: "/access" },
      { label: t("header.tutorial"), path: "/tutorial" },
      { label: t("header.help"), path: "/help" },
      { label: t("header.efg"), path: "/efg" },
    ],
  },
]);

const resources = [
  {
    label: "CETAF",
    href: "https://cetaf.org/",
    icon: "i-lucide-arrow-up-right",
  },
  {
    label: "DiSSCo",
    href: "https://www.dissco.eu/",
    icon: "i-lucide-arrow-up-right",
  },
  {
    label: "GeoCASe API",
    href: "https://api.geocase.eu/",
    icon: "i-lucide-arrow-up-right",
  },
  {
    label: "GitHub",
    href: "https://github.com/geocollections/geocase-ui",
    icon: "i-lucide-github",
  },
];

const logos = [
  {
    href: "https://cetaf.org/",
    alt: "footer.cetafLogoAltText",
    image: "cetaf_logo.png",
  },
  {
    href: "https://taltech.ee/en/department-geology",
    alt: "footer.taltechLogoAltText",
    image: "taltech1.png",
  },
  {
    href: "https://www.museumfuernaturkunde.berlin/",
    alt: "footer.mfnLogoAltText",
    image: "mfn1.png",
  },
];
</script>

<template>
  <footer
    class="relative overflow-hidden bg-home-hero text-home-hero-muted"
  >
    <div
      class="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-home-accent/70 to-transparent"
      aria-hidden="true"
    />

    <div
      class="mx-auto max-w-7xl px-4 pt-6 pb-5 sm:px-6 md:pt-14 md:pb-8 lg:px-8"
    >
      <section
        class="relative hidden overflow-hidden rounded-3xl md:block border border-white/10 bg-[radial-gradient(ellipse_at_85%_0%,rgb(198_148_216/0.18),transparent_42%),linear-gradient(125deg,#203c34,#182c29_72%)] px-6 py-7 shadow-[0_24px_60px_rgb(0_0_0/0.18)] sm:px-9 sm:py-8"
        :aria-label="t('footer.explore')"
      >
        <div
          class="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center"
        >
          <div class="max-w-2xl">
            <p
              class="mb-2 text-xs font-extrabold tracking-[0.16em] text-home-accent uppercase"
            >
              {{ t("frontPage.heroEyebrow") }}
            </p>
            <h2
              class="text-2xl font-bold leading-tight tracking-[-0.03em] text-white sm:text-3xl"
            >
              {{ t("footer.ctaTitle") }}
            </h2>
            <p
              class="mt-2 max-w-xl text-sm leading-relaxed text-home-hero-muted sm:text-base"
            >
              {{ t("footer.ctaDescription") }}
            </p>
          </div>
          <div class="flex flex-wrap gap-3">
            <NuxtLink
              :to="localePath('/search')"
              class="inline-flex min-h-11 items-center gap-2 rounded-xl bg-home-accent px-4 py-2.5 text-sm font-extrabold text-home-hero no-underline transition-colors hover:bg-[#d6b4e5] focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-3"
            >
              {{ t("footer.browseCollections") }}
              <UIcon name="i-lucide-arrow-right" aria-hidden="true" />
            </NuxtLink>
            <NuxtLink
              :to="localePath('/dataset')"
              class="inline-flex min-h-11 items-center rounded-xl border border-white/20 px-4 py-2.5 text-sm font-bold text-white no-underline transition-colors hover:border-white/50 hover:bg-white/8 focus-visible:outline-2 focus-visible:outline-home-accent focus-visible:outline-offset-3"
            >
              {{ t("datasetsPage.title") }}
            </NuxtLink>
          </div>
        </div>
      </section>

      <div class="md:hidden">
        <NuxtLink
          :to="localePath('/')"
          aria-label="GeoCASe"
          class="inline-flex min-h-11 items-center rounded-lg font-serif text-3xl font-bold tracking-[-0.055em] no-underline focus-visible:outline-home-accent"
        >
          <AppLogo size="large" />
        </NuxtLink>
        <p class="mt-1 text-base leading-6 text-home-hero-muted">
          {{ t("footer.title") }}
        </p>
        <nav
          :aria-label="t('a11y.siteNavigation')"
          class="mt-5 border-t border-white/15"
        >
          <details
            v-for="group in linkGroups"
            :key="group.title"
            class="group border-b border-white/15"
          >
            <summary
              class="flex min-h-13 cursor-pointer list-none items-center justify-between gap-3 py-3 text-base font-bold text-white marker:hidden focus-visible:outline-home-accent"
            >
              {{ group.title }}
              <UIcon
                name="i-lucide-chevron-down"
                class="size-5 shrink-0 transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <ul class="m-0 list-none pb-3 pl-3">
              <li v-for="link in group.links" :key="link.path">
                <NuxtLink
                  :to="localePath(link.path)"
                  class="flex min-h-11 items-center rounded-lg px-2 py-2 text-base leading-6 text-home-hero-muted no-underline hover:text-home-accent focus-visible:outline-home-accent"
                  >{{ link.label }}</NuxtLink
                >
              </li>
            </ul>
          </details>
          <details class="group border-b border-white/15">
            <summary
              class="flex min-h-13 cursor-pointer list-none items-center justify-between gap-3 py-3 text-base font-bold text-white marker:hidden focus-visible:outline-home-accent"
            >
              {{ t("footer.resources") }}
              <UIcon
                name="i-lucide-chevron-down"
                class="size-5 shrink-0 transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <ul class="m-0 list-none pb-3 pl-3">
              <li v-for="resource in resources" :key="resource.href">
                <a
                  :href="resource.href"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="flex min-h-11 items-center gap-2 rounded-lg px-2 py-2 text-base leading-6 text-home-hero-muted no-underline hover:text-home-accent focus-visible:outline-home-accent"
                  >{{ resource.label
                  }}<UIcon
                    :name="resource.icon"
                    class="size-4"
                    aria-hidden="true"
                /></a>
              </li>
            </ul>
          </details>
        </nav>
      </div>

      <div
        class="hidden gap-10 py-12 md:grid md:grid-cols-2 lg:grid-cols-[1.45fr_0.8fr_0.9fr_0.8fr] lg:gap-12 lg:py-14"
      >
        <div class="max-w-sm">
          <NuxtLink
            :to="localePath('/')"
            class="inline-flex items-center rounded-lg text-white no-underline focus-visible:outline-2 focus-visible:outline-home-accent focus-visible:outline-offset-4"
          >
          <AppLogo />
        </NuxtLink>
          <p
            class="mt-4 text-sm leading-relaxed text-home-hero-muted"
          >
            {{ t("footer.title") }}
          </p>
          <p
            class="mt-3 text-sm leading-relaxed text-home-hero-muted/80"
            v-html="t('footer.collab_html')"
          />
        </div>

        <nav
          v-for="group in linkGroups"
          :key="group.title"
          :aria-label="group.title"
        >
          <h2
            class="mb-4 text-xs font-extrabold tracking-[0.15em] text-home-accent uppercase"
          >
            {{ group.title }}
          </h2>
          <ul class="m-0 grid list-none gap-3 p-0">
            <li v-for="link in group.links" :key="link.path">
              <NuxtLink
                :to="localePath(link.path)"
                class="inline-flex items-center gap-2 text-sm font-semibold text-home-hero-muted no-underline transition-colors hover:text-home-accent focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-home-accent focus-visible:outline-offset-4"
              >
                {{ link.label }}
                <UIcon
                  v-if="link.path === '/search'"
                  name="i-lucide-arrow-up-right"
                  class="size-3.5 opacity-60"
                  aria-hidden="true"
                />
              </NuxtLink>
            </li>
          </ul>
        </nav>

        <nav :aria-label="t('footer.resources')">
          <h2
            class="mb-4 text-xs font-extrabold tracking-[0.15em] text-home-accent uppercase"
          >
            {{ t("footer.resources") }}
          </h2>
          <ul class="m-0 grid list-none gap-3 p-0">
            <li v-for="resource in resources" :key="resource.href">
              <a
                :href="resource.href"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-2 text-sm font-semibold text-home-hero-muted no-underline transition-colors hover:text-home-accent focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-home-accent focus-visible:outline-offset-4"
              >
                {{ resource.label }}
                <UIcon
                  :name="resource.icon"
                  class="size-3.5 opacity-65"
                  aria-hidden="true"
                />
              </a>
            </li>
          </ul>
        </nav>
      </div>

      <section
        class="flex flex-col gap-3 border-t border-white/12 py-4 md:gap-5 md:py-7 lg:flex-row lg:items-center lg:justify-between"
        :aria-label="t('footer.partners')"
      >
        <div>
          <h2
            class="text-base font-bold text-home-accent md:text-xs md:font-extrabold md:tracking-[0.15em] md:uppercase"
          >
            {{ t("footer.partners") }}
          </h2>
          <p
            class="mt-1.5 hidden text-sm text-home-hero-muted/80 md:block"
          >
            {{ t("footer.dataBy") }}
            <NuxtLink
              :to="localePath('/institution')"
              class="font-bold text-white underline decoration-white/35 underline-offset-4 hover:text-home-accent focus-visible:outline-2 focus-visible:outline-home-accent"
            >
              {{ t("footer.partnerInstitutions") }}
            </NuxtLink>
          </p>
        </div>
        <div
          class="grid grid-cols-2 items-center gap-x-5 gap-y-2 md:grid-cols-3 md:gap-x-7"
        >
          <a
            v-for="(logo, index) in logos"
            :key="logo.image"
            :class="
              index === logos.length - 1
                ? 'col-span-2 w-1/2 justify-self-center md:col-span-1 md:w-auto md:justify-self-auto'
                : undefined
            "
            :href="logo.href"
            target="_blank"
            rel="noopener noreferrer"
            class="flex min-h-16 items-center justify-center rounded-md opacity-80 transition-opacity hover:opacity-100 focus-visible:outline-2 focus-visible:outline-home-accent focus-visible:outline-offset-3"
          >
            <img
              :src="`https://geocase.eu/thumbnails/${logo.image}`"
              :alt="t(logo.alt)"
              width="175"
              height="90"
              loading="lazy"
              class="h-16 w-full max-w-40 object-contain md:max-w-44 lg:h-20 lg:max-w-48"
            />
          </a>
        </div>
      </section>

      <div
        class="flex flex-col gap-2 border-t border-white/12 pt-4 pb-1 text-sm leading-6 text-home-hero-muted/90 md:pt-5 md:pb-2 md:text-xs md:leading-relaxed md:text-home-hero-muted/75 md:flex-row md:items-center md:justify-between"
      >
        <p>© {{ year }} GeoCASe. {{ t("footer.rights") }}</p>
        <p
          class="max-w-2xl md:text-right"
          v-html="t('footer.created_html')"
        />
      </div>
    </div>
  </footer>
</template>
