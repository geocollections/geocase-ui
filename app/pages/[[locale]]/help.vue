<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { useAppNavigation } from "@/composables/useAppNavigation";

definePageMeta({
  name: "Help",
  path: "/:locale(en|ee|de)?/help",
  layout: "default",
});

const { t } = useI18n();
const failedPhotos = ref<string[]>([]);
const contacts = [
  { name: "Olle Hints", initials: "OH", topic: "general", icon: "i-lucide-messages-square", email: "olle.hints@taltech.ee", photo: "https://volt.ttu.ee/v1/2V6C7Q/photo:T003766", phone: "+372 620 3027", phoneHref: "+3726203027" },
  { name: "Kristjan Urtson", initials: "KU", topic: "providers", icon: "i-lucide-database", email: "kristjan.urtson@taltech.ee", photo: "https://media.voog.com/0000/0041/7136/photos/urtson.jpg", phone: "+372 620 3034", phoneHref: "+3726203034" },
  { name: "Alissa Milovidova", initials: "AM", topic: "portal", icon: "i-lucide-panels-top-left", email: "alissa.milovidova@taltech.ee", photo: "https://volt.ttu.ee/v1/2V6C7Q/photo:T0079165", phone: "+372 5595 9507", phoneHref: "+37255959507" },
];
const { localePath } = useAppNavigation();

useHead(() => ({ title: t("helpPage.pageTitle") }));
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
            {{ t("helpPage.eyebrow") }}
          </p>
          <h1
            class="text-[clamp(2.25rem,5vw,4rem)] leading-[1.06] font-bold tracking-tight"
          >
            {{ t("helpPage.heroTitle") }}
          </h1>
          <p
            class="mt-5 max-w-xl text-base leading-7 text-home-muted sm:text-lg sm:leading-8"
          >
            {{ t("helpPage.heroDescription") }}
          </p>
          <div class="mt-7 flex flex-wrap items-center gap-4">
            <NuxtLink
              :to="localePath('/tutorial')"
              class="inline-flex items-center gap-3 rounded-xl bg-home-hero px-5 py-3 font-bold text-white no-underline transition-colors hover:bg-home-link focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-home-link"
            >
              {{ t("helpPage.tutorialLink") }}
              <UIcon name="i-lucide-book-open" aria-hidden="true" />
            </NuxtLink>
            <NuxtLink
              :to="localePath('/search')"
              class="inline-flex items-center gap-2 rounded-lg py-3 font-bold text-home-link no-underline hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-home-link"
            >
              {{ t("helpPage.searchLink") }}
              <UIcon name="i-lucide-arrow-up-right" aria-hidden="true" />
            </NuxtLink>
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
            class="relative grid size-32 place-items-center rounded-3xl bg-home-hero text-home-accent shadow-xl"
          >
            <UIcon name="i-lucide-life-buoy" class="size-16" />
          </div>
          <div
            class="absolute top-5 right-5 grid size-14 place-items-center rounded-2xl bg-white text-home-link shadow-md"
          >
            <UIcon name="i-lucide-book-open" class="size-7" />
          </div>
          <div
            class="absolute bottom-8 left-0 grid size-14 place-items-center rounded-2xl bg-white text-home-link shadow-md"
          >
            <UIcon name="i-lucide-search" class="size-7" />
          </div>
          <div
            class="absolute right-4 bottom-6 grid size-10 place-items-center rounded-full bg-home-accent text-home-hero"
          >
            <UIcon name="i-lucide-message-circle" class="size-5" />
          </div>
        </div>
      </div>
    </header>

    <section
      class="grid gap-4 py-8 sm:grid-cols-2 sm:py-10"
      :aria-label="t('helpPage.resourcesLabel')"
    >
      <NuxtLink
        :to="localePath('/tutorial')"
        class="group flex items-start gap-4 rounded-2xl bg-home-surface p-5 text-home-ink no-underline transition-colors hover:bg-home-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-link sm:p-6"
      >
        <span
          class="grid size-11 shrink-0 place-items-center rounded-xl bg-home-link/10 text-home-link"
        >
          <UIcon
            name="i-lucide-book-open"
            class="size-5"
            aria-hidden="true"
          />
        </span>
        <span class="min-w-0">
          <span class="block font-bold">{{
            t("helpPage.tutorialTitle")
          }}</span>
          <span
            class="mt-1 block text-sm leading-6 text-home-muted"
          >
            {{ t("helpPage.tutorialDescription") }}
          </span>
        </span>
        <UIcon
          name="i-lucide-arrow-up-right"
          class="ml-auto shrink-0 text-home-link transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          aria-hidden="true"
        />
      </NuxtLink>

      <NuxtLink
        :to="localePath('/search')"
        class="group flex items-start gap-4 rounded-2xl bg-home-surface p-5 text-home-ink no-underline transition-colors hover:bg-home-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-link sm:p-6"
      >
        <span
          class="grid size-11 shrink-0 place-items-center rounded-xl bg-home-link/10 text-home-link"
        >
          <UIcon name="i-lucide-search" class="size-5" aria-hidden="true" />
        </span>
        <span class="min-w-0">
          <span class="block font-bold">{{
            t("helpPage.searchTitle")
          }}</span>
          <span
            class="mt-1 block text-sm leading-6 text-home-muted"
          >
            {{ t("helpPage.searchDescription") }}
          </span>
        </span>
        <UIcon
          name="i-lucide-arrow-up-right"
          class="ml-auto shrink-0 text-home-link transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          aria-hidden="true"
        />
      </NuxtLink>
    </section>

    <section
      id="contact"
      aria-labelledby="contact-title"
      class="scroll-mt-24 overflow-hidden rounded-3xl border border-home-border bg-white"
    >
      <div
        class="border-b border-home-border bg-home-surface px-5 py-6 sm:px-8"
      >
        <p
          class="text-xs font-extrabold tracking-widest text-home-muted"
        >
          {{ t("helpPage.contactEyebrow") }}
        </p>
        <h2
          id="contact-title"
          class="mt-2 text-2xl font-bold tracking-tight sm:text-3xl"
        >
          {{ t("helpPage.contactTitle") }}
        </h2>
        <p class="mt-3 max-w-2xl leading-7 text-home-muted">
          {{ t("helpPage.contactDescription") }}
        </p>
      </div>
      <div class="grid gap-5 p-5 sm:p-8 lg:grid-cols-3">
        <article v-for="contact in contacts" :key="contact.email" class="flex min-w-0 flex-col rounded-2xl border border-home-border bg-home-surface/50 p-6">
          <div class="mb-6 flex items-center gap-2 text-xs font-bold tracking-wide text-home-link">
            <UIcon :name="contact.icon" class="size-4 shrink-0" aria-hidden="true" />
            {{ t(`helpPage.contacts.${contact.topic}.title`) }}
          </div>
          <div class="mb-5 flex items-center gap-4">
            <span v-if="contact.photo && !failedPhotos.includes(contact.email)" class="block size-20 shrink-0 overflow-hidden rounded-2xl bg-home-hover"><img :src="contact.photo" :alt="contact.name" :class="{ 'origin-top scale-170': contact.initials === 'KU' }" width="80" height="80" loading="lazy" class="size-20 shrink-0 rounded-2xl bg-home-hover object-cover object-top" @error="failedPhotos.push(contact.email)" /></span>
            <span v-else class="grid size-20 shrink-0 place-items-center rounded-2xl bg-home-hover text-2xl font-bold text-home-link" aria-hidden="true">{{ contact.initials }}</span>
            <h3 class="text-xl leading-tight font-bold tracking-tight">{{ contact.name }}</h3>
          </div>
          <p class="mb-6 text-sm leading-6 text-home-muted">{{ t(`helpPage.contacts.${contact.topic}.description`) }}</p>
          <address class="mt-auto grid gap-3 border-t border-home-border pt-5 text-sm not-italic">
            <a :href="`mailto:${contact.email}`" class="flex min-h-11 items-center gap-2 rounded-lg font-semibold text-home-link hover:underline focus-visible:outline-2 focus-visible:outline-offset-2">
              <UIcon name="i-lucide-mail" class="size-4 shrink-0" aria-hidden="true" /><span class="break-all">{{ contact.email }}</span>
            </a>
            <a v-if="contact.phone" :href="`tel:${contact.phoneHref}`" class="flex min-h-11 items-center gap-2 rounded-lg text-home-muted hover:text-home-link focus-visible:outline-2 focus-visible:outline-offset-2"><UIcon name="i-lucide-phone" class="size-4 shrink-0" aria-hidden="true" />{{ contact.phone }}</a>
          </address>
        </article>
      </div>
    </section>
  </article>
</template>
