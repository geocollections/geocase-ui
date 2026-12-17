<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { useAppNavigation } from "@/composables/useAppNavigation";

definePageMeta({
  name: "Access",
  path: "/:locale(en|ee|de)?/access",
  layout: "default",
});

const { t, tm, rt } = useI18n();
const { localePath } = useAppNavigation();
useHead(() => ({ title: t("accessPage.pageTitle") }));

const highlights = [
  { key: "credit", icon: "i-lucide-quote" },
  { key: "licence", icon: "i-lucide-file-check-2" },
  { key: "care", icon: "i-lucide-shield-check" },
];
const terms = computed(() => tm("accessPage.terms") as string[]);
const legal = computed(
  () => tm("accessPage.legal") as { title: string; paragraphs: string[] }[],
);
const termGroups = computed(() => [
  { key: "user", icon: "i-lucide-book-open", items: terms.value.slice(0, 6) },
  {
    key: "provider",
    icon: "i-lucide-database",
    items: terms.value.slice(6, 9),
  },
]);
const repositories = [
  { key: "portal", name: "geocase-ui", icon: "i-lucide-panels-top-left" },
  { key: "thumbnails", name: "geocase-thumbnail", icon: "i-lucide-images" },
  {
    key: "infrastructure",
    name: "geocase-infrastructure",
    icon: "i-lucide-network",
  },
];
const sections = [
  { id: "terms", key: "termsNav" },
  { id: "legal", key: "legalNav" },
  { id: "source", key: "sourceNav" },
];
</script>

<template>
  <article
    class="mx-auto w-full min-w-0 max-w-6xl px-4 py-8 text-home-ink sm:px-6 sm:py-12"
  >
    <header
      class="relative overflow-hidden rounded-3xl bg-home-hover p-6 sm:p-10 lg:p-12"
    >
      <div
        class="relative grid items-center gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(240px,0.8fr)]"
      >
        <div>
          <p
            class="mb-4 inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 text-xs font-extrabold tracking-widest text-home-link"
          >
            <span
              class="size-2 rounded-full bg-geocase"
              aria-hidden="true"
            />
            {{ t("accessPage.eyebrow") }}
          </p>
          <h1
            class="whitespace-pre-line text-[clamp(2.25rem,5vw,4rem)] leading-[1.06] font-bold tracking-tight"
          >
            {{ t("accessPage.heroTitle") }}
          </h1>
          <p
            class="mt-5 max-w-xl text-base leading-7 text-home-muted sm:text-lg sm:leading-8"
          >
            {{ t("accessPage.heroDescription") }}
          </p>
          <div class="mt-7 flex flex-wrap items-center gap-4">
            <NuxtLink
              :to="localePath('/search')"
              class="inline-flex items-center gap-3 rounded-xl bg-home-hero px-5 py-3 font-bold text-white no-underline transition-colors hover:bg-home-link focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-home-link"
            >
              {{ t("accessPage.explore") }}
              <UIcon name="i-lucide-arrow-up-right" aria-hidden="true" />
            </NuxtLink>
            <a
              href="#terms"
              class="inline-flex items-center gap-2 rounded-lg py-3 font-bold text-home-link no-underline hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-home-link"
            >
              {{ t("accessPage.readTerms") }}
              <UIcon name="i-lucide-arrow-down" aria-hidden="true" />
            </a>
          </div>
        </div>
        <div
          class="relative mx-auto grid aspect-square w-full max-w-72 place-items-center"
          aria-hidden="true"
        >
          <div
            class="absolute inset-0 rounded-full border border-home-link/15"
          />
          <div
            class="absolute inset-8 rounded-full border border-home-link/20"
          />
          <div class="absolute inset-16 rounded-full bg-white/60" />
          <div
            class="relative grid size-32 place-items-center rounded-3xl bg-home-hero text-home-accent shadow-xl rotate-[-8deg]"
          >
            <UIcon
              name="i-lucide-lock-keyhole-open"
              class="size-16 rotate-[8deg]"
            />
          </div>
          <div
            class="absolute top-5 right-5 grid size-14 place-items-center rounded-2xl bg-white text-home-link shadow-md"
          >
            <UIcon name="i-lucide-earth" class="size-7" />
          </div>
          <div
            class="absolute bottom-8 left-0 grid size-14 place-items-center rounded-2xl bg-white text-home-link shadow-md"
          >
            <UIcon name="i-lucide-file-check-2" class="size-7" />
          </div>
          <div
            class="absolute right-4 bottom-6 grid size-10 place-items-center rounded-full bg-home-accent text-home-hero"
          >
            <UIcon name="i-lucide-check" class="size-5" />
          </div>
        </div>
      </div>
    </header>

    <nav
      :aria-label="t('accessPage.contents')"
      class="flex flex-wrap gap-x-6 gap-y-3 border-b border-home-border py-5"
    >
      <a
        v-for="(section, index) in sections"
        :key="section.id"
        :href="`#${section.id}`"
        class="inline-flex items-center gap-2 rounded text-sm font-bold text-home-link no-underline hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-home-link"
      >
        <span class="text-home-muted" aria-hidden="true"
          >0{{ index + 1 }}</span
        >{{ t(`accessPage.${section.key}`) }}
      </a>
    </nav>

    <section aria-labelledby="overview-title" class="py-10 sm:py-12">
      <p
        class="text-xs font-extrabold tracking-widest text-home-muted"
      >
        {{ t("accessPage.overview") }}
      </p>
      <h2
        id="overview-title"
        class="mt-2 max-w-2xl text-2xl font-bold tracking-tight sm:text-3xl"
      >
        {{ t("accessPage.overviewTitle") }}
      </h2>
      <ul
        class="mt-6 grid gap-4 md:grid-cols-3 list-none p-0"
      >
        <li
          v-for="item in highlights"
          :key="item.key"
          class="rounded-2xl bg-home-surface p-6"
        >
          <span
            class="grid size-11 place-items-center rounded-xl bg-home-link/10 text-home-link"
            ><UIcon :name="item.icon" class="size-5" aria-hidden="true"
          /></span>
          <h3 class="mt-5 text-lg font-bold">
            {{ t(`accessPage.${item.key}Title`) }}
          </h3>
          <p class="mt-2 leading-7 text-home-muted">
            {{ t(`accessPage.${item.key}Description`) }}
          </p>
        </li>
      </ul>
    </section>

    <section id="terms" aria-labelledby="terms-title" class="scroll-mt-24">
      <p
        class="text-xs font-extrabold tracking-widest text-home-muted"
      >
        {{ t("accessPage.termsEyebrow") }}
      </p>
      <h2
        id="terms-title"
        class="mt-2 text-2xl font-bold tracking-tight sm:text-3xl"
      >
        {{ t("accessPage.termsTitle") }}
      </h2>
      <p class="mt-3 leading-7 text-home-muted">
        {{ t("accessPage.termsIntro") }}
      </p>
      <div class="mt-6 grid items-start gap-4 lg:grid-cols-2">
        <div
          v-for="group in termGroups"
          :key="group.key"
          class="rounded-2xl border border-home-border p-5 sm:p-7"
        >
          <h3 class="flex items-center gap-3 text-xl font-bold">
            <UIcon
              :name="group.icon"
              class="size-6 shrink-0 text-home-link"
              aria-hidden="true"
            />{{ t(`accessPage.${group.key}Title`) }}
          </h3>
          <ul class="mt-5 list-none space-y-5 p-0">
            <li
              v-for="(term, index) in group.items"
              :key="index"
              class="flex items-start gap-3"
            >
              <UIcon
                name="i-lucide-check"
                class="mt-1 size-5 shrink-0 text-home-link"
                aria-hidden="true"
              />
              <p class="leading-7 text-home-muted">{{ rt(term) }}</p>
            </li>
          </ul>
        </div>
      </div>
      <aside
        class="mt-4 flex items-start gap-4 rounded-2xl bg-home-surface p-5 sm:p-6"
      >
        <UIcon
          name="i-lucide-info"
          class="mt-1 size-6 shrink-0 text-home-link"
          aria-hidden="true"
        />
        <div>
          <h3 class="font-bold">
            {{ t("accessPage.responsibilityTitle") }}
          </h3>
          <p class="mt-2 leading-7 text-home-muted">
            {{ rt(terms[9] ?? "") }}
          </p>
        </div>
      </aside>
    </section>

    <section
      id="legal"
      aria-labelledby="legal-title"
      class="scroll-mt-24 py-10 sm:py-12"
    >
      <p
        class="text-xs font-extrabold tracking-widest text-home-muted"
      >
        {{ t("accessPage.legalEyebrow") }}
      </p>
      <h2
        id="legal-title"
        class="mt-2 text-2xl font-bold tracking-tight sm:text-3xl"
      >
        {{ t("accessPage.legalTitle") }}
      </h2>
      <div
        class="mt-6 divide-y divide-home-border rounded-3xl bg-home-surface px-5 sm:px-8"
      >
        <section
          v-for="(section, index) in legal"
          :key="index"
          :aria-labelledby="`legal-section-${index}`"
          class="grid gap-4 py-7 lg:grid-cols-[minmax(0,0.6fr)_minmax(0,1.4fr)] lg:gap-10"
        >
          <h3 :id="`legal-section-${index}`" class="text-lg font-bold">
            {{ rt(section.title) }}
          </h3>
          <div
            class="min-w-0 space-y-4 leading-7 text-home-muted [&_a]:wrap-break-word [&_a]:font-bold [&_a]:text-home-link [&_a]:underline [&_a]:underline-offset-4 [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-home-link"
          >
            <p
              v-for="(paragraph, paragraphIndex) in section.paragraphs"
              :key="paragraphIndex"
              v-html="rt(paragraph)"
            />
          </div>
        </section>
      </div>
    </section>

    <section
      id="source"
      aria-labelledby="source-title"
      class="mb-4 scroll-mt-24 rounded-3xl bg-home-hero p-6 text-home-hero-muted sm:p-9"
    >
      <p
        class="text-xs font-extrabold tracking-widest text-home-accent"
      >
        {{ t("accessPage.sourceEyebrow") }}
      </p>
      <h2
        id="source-title"
        class="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl"
      >
        {{ t("accessPage.sourceTitle") }}
      </h2>
      <p class="mt-3 max-w-2xl leading-7">
        {{ t("accessPage.sourceDescription") }}
      </p>
      <div class="mt-6 grid gap-3 md:grid-cols-3">
        <a
          v-for="repo in repositories"
          :key="repo.key"
          :href="`https://github.com/geocollections/${repo.name}`"
          target="_blank"
          rel="noopener noreferrer"
          class="group flex items-center gap-3 rounded-xl border border-home-hero-muted/20 p-4 text-white no-underline transition-colors hover:bg-home-hero-muted/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-home-accent"
        >
          <UIcon
            :name="repo.icon"
            class="size-5 shrink-0 text-home-accent"
            aria-hidden="true"
          />
          <span class="font-bold">{{ t(`accessPage.${repo.key}`) }}</span>
          <UIcon
            name="i-lucide-arrow-up-right"
            class="ml-auto shrink-0 text-home-accent"
            aria-hidden="true"
          />
        </a>
      </div>
    </section>
  </article>
</template>
