<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { resources, resourceGroups } from "@/resources";

definePageMeta({
  name: "Links",
  path: "/:locale(en|ee|de)?/links",
  layout: "default",
});
const { t } = useI18n();
useHead(() => ({ title: t("linksPage.pageTitle") }));
const groups = computed(() =>
  resourceGroups.map((group) => ({
    ...group,
    resources: resources.filter((resource) => resource.group === group.id),
  })),
);
const hostname = (href: string) => new URL(href).hostname.replace(/^www\./, "");
</script>

<template>
  <article
    class="mx-auto w-full min-w-0 max-w-6xl px-4 py-8 text-home-ink sm:px-6 sm:py-12"
  >
    <header
      class="relative overflow-hidden rounded-3xl bg-home-banner p-6 sm:p-10 lg:p-12"
    >
      <div
        class="grid items-center gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,0.5fr)]"
      >
        <div>
          <p
            class="mb-4 inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 text-xs font-extrabold tracking-widest text-home-link uppercase"
          >
            <span
              class="size-2 rounded-full bg-geocase"
              aria-hidden="true"
            />{{ t("linksPage.eyebrow") }}
          </p>
          <h1
            class="max-w-3xl text-[clamp(2.25rem,5vw,4rem)] leading-[1.06] font-bold tracking-tight"
          >
            {{ t("linksPage.heroTitle") }}
          </h1>
          <p
            class="mt-5 max-w-2xl text-base leading-7 text-home-muted sm:text-lg sm:leading-8"
          >
            {{ t("linksPage.heroDescription") }}
          </p>
          <p class="mt-5 text-sm font-semibold text-home-link">
            {{
              t("linksPage.summary", {
                resources: resources.length,
                categories: groups.length,
              })
            }}
          </p>
        </div>
        <div
          aria-hidden="true"
          class="relative mx-auto hidden size-48 place-items-center lg:grid"
        >
          <div
            class="absolute inset-0 rounded-full border border-home-link/15"
          />
          <div
            class="absolute inset-5 rounded-full border border-home-link/15"
          />
          <span
            class="grid size-24 place-items-center rounded-3xl bg-home-hero text-home-accent shadow-lg"
            ><UIcon name="i-lucide-compass" class="size-12"
          /></span>
          <span
            class="absolute top-0 right-0 grid size-12 place-items-center rounded-2xl bg-white text-home-link shadow-sm"
            ><UIcon name="i-lucide-network" class="size-6"
          /></span>
          <span
            class="absolute bottom-0 left-0 grid size-12 place-items-center rounded-2xl bg-white text-home-link shadow-sm"
            ><UIcon name="i-lucide-database" class="size-6"
          /></span>
        </div>
      </div>
    </header>

    <nav
      :aria-label="t('linksPage.categoriesLabel')"
      class="my-7 flex flex-wrap gap-2 sm:my-9"
    >
      <a
        v-for="group in groups"
        :key="group.id"
        :href="`#${group.id}`"
        class="inline-flex items-center gap-2 rounded-full border border-home-border bg-white px-4 py-2.5 text-sm font-bold text-home-link no-underline transition-colors hover:bg-home-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-focus"
        ><UIcon :name="group.icon" aria-hidden="true" />{{
          t(`linksPage.groups.${group.id}.title`)
        }}<span class="text-xs text-home-muted">{{
          group.resources.length
        }}</span></a
      >
    </nav>

    <section
      v-for="group in groups"
      :id="group.id"
      :key="group.id"
      :aria-labelledby="`${group.id}-title`"
      class="scroll-mt-24 border-t border-home-border py-8 sm:py-10"
    >
      <div class="mb-6 flex items-start gap-4">
        <span
          class="grid size-12 shrink-0 place-items-center rounded-2xl bg-home-hover text-home-link"
          ><UIcon :name="group.icon" class="size-6" aria-hidden="true"
        /></span>
        <div>
          <h2
            :id="`${group.id}-title`"
            class="text-2xl font-bold tracking-tight"
          >
            {{ t(`linksPage.groups.${group.id}.title`) }}
          </h2>
          <p class="mt-2 max-w-2xl leading-7 text-home-muted">
            {{ t(`linksPage.groups.${group.id}.description`) }}
          </p>
        </div>
      </div>
      <ul
        class="m-0 grid list-none gap-4 p-0 md:grid-cols-2"
        :class="group.id !== 'networks' ? 'xl:grid-cols-3' : undefined"
      >
        <li
          v-for="resource in group.resources"
          :key="resource.id"
          class="min-w-0"
        >
          <a
            :href="resource.href"
            target="_blank"
            rel="noopener noreferrer"
            class="resource-card group flex h-full flex-col rounded-2xl border border-home-border bg-home-surface p-5 no-underline transition-colors hover:border-home-link/40 hover:bg-home-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-home-focus sm:p-6"
          >
            <span class="flex items-start justify-between gap-4"
              ><span
                class="text-lg font-bold leading-6 text-home-ink"
                >{{ resource.name }}</span
              ><UIcon
                name="i-lucide-arrow-up-right"
                class="size-5 shrink-0 text-home-link"
                aria-hidden="true"
            /></span>
            <span
              class="mt-3 flex-1 text-sm leading-6 text-home-muted"
              >{{ t(`linksPage.descriptions.${resource.id}`) }}</span
            >
            <span
              class="mt-5 break-all text-xs font-semibold text-home-link"
              >{{ resource.id === 'dcat' ? 'geocase.eu/dcat' : hostname(resource.href) }}</span
            >
          </a>
        </li>
      </ul>
    </section>
  </article>
</template>
