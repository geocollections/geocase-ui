<script setup lang="ts">
definePageMeta({
  name: "Efg",
  path: "/:locale(en|ee|de)?/efg",
  layout: "default",
});

const { t } = useI18n();
useHead(() => ({ title: t("efgPage.pageTitle") }));
</script>

<template>
  <article
    class="mx-auto w-full max-w-6xl min-w-0 px-4 py-8 text-home-ink sm:px-6 sm:py-12"
  >
    <header
      class="relative overflow-hidden rounded-3xl bg-home-banner p-6 sm:p-10 lg:p-12"
    >
      <img
        src="https://files.geocollections.info/img/geocase/front_page/geocase_landing2.jpg"
        alt=""
        aria-hidden="true"
        class="absolute inset-0 size-full object-cover"
      />
      <div
        class="absolute inset-0 bg-linear-to-r from-home-banner/95 via-home-banner/80 to-home-banner/45"
        aria-hidden="true"
      />
      <div
        class="relative z-10 grid items-center gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(220px,0.8fr)]"
      >
        <div>
          <p
            class="mb-4 inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 text-xs font-extrabold tracking-[0.12em] text-home-link uppercase"
          >
            <span
              class="size-2 rounded-full bg-geocase"
              aria-hidden="true"
            />
            {{ t("efgPage.eyebrow") }}
          </p>
          <h1
            class="max-w-2xl text-[clamp(2.25rem,5vw,4rem)] leading-[1.06] font-bold tracking-[-0.045em]"
          >
            {{ t("efgPage.heroTitle") }}
          </h1>
          <p
            class="mt-5 max-w-2xl text-base leading-7 text-home-muted sm:text-lg sm:leading-8"
          >
            {{ t("efgPage.heroDescription") }}
          </p>
          <div class="mt-7 flex flex-wrap gap-3">
            <a
              href="https://efg.geocase.eu/documentation/html/efg.html"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-2 rounded-xl bg-home-hero px-5 py-3 font-bold text-white no-underline transition-colors hover:bg-home-link focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-hero"
            >
              {{ t("efgPage.documentationLink") }}
              <UIcon name="i-lucide-arrow-up-right" aria-hidden="true" />
            </a>
            <a
              href="https://github.com/tdwg/efg"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-2 rounded-xl bg-white/85 px-5 py-3 font-bold text-home-link no-underline transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-hero"
            >
              {{ t("efgPage.githubLink") }}
              <UIcon name="i-lucide-arrow-up-right" aria-hidden="true" />
            </a>
          </div>
        </div>
        <div
          class="relative mx-auto grid aspect-square w-full max-w-65 place-items-center"
          aria-hidden="true"
        >
        </div>
      </div>
    </header>

    <section class="py-10 sm:py-12" aria-labelledby="standard-title">
      <p
        class="text-xs font-extrabold tracking-[0.16em] text-home-muted uppercase"
      >
        {{ t("efgPage.standardEyebrow") }}
      </p>
      <h2
        id="standard-title"
        class="mt-2 text-2xl font-bold tracking-tight sm:text-3xl"
      >
        {{ t("efgPage.standardTitle") }}
      </h2>
      <p class="mt-3 max-w-3xl leading-7 text-home-muted">
        {{ t("efgPage.standardDescription") }}
      </p>
      <div class="mt-7 grid gap-4 md:grid-cols-2">
        <section
          class="rounded-2xl bg-home-surface p-5 sm:p-7"
          aria-labelledby="schema-title"
        >
          <div
            class="mb-4 grid size-11 place-items-center rounded-xl bg-white text-home-link"
          >
            <UIcon name="i-lucide-file-code-2" class="size-5" />
          </div>
          <h3 id="schema-title" class="text-lg font-bold">
            {{ t("efgPage.schemaTitle") }}
          </h3>
          <p class="mt-2 leading-7 text-home-muted">
            {{ t("efgPage.schemaDescription") }}
          </p>
          <a
            href="https://www.tdwg.org/standards/abcd/"
            target="_blank"
            rel="noopener noreferrer"
            class="mt-4 inline-flex items-center gap-2 font-bold text-home-link underline underline-offset-4"
          >
            {{ t("efgPage.abcdLink") }}
            <UIcon name="i-lucide-arrow-up-right" aria-hidden="true" />
          </a>
        </section>
        <section
          class="rounded-2xl bg-home-surface p-5 sm:p-7"
          aria-labelledby="provider-title"
        >
          <div
            class="mb-4 grid size-11 place-items-center rounded-xl bg-white text-home-link"
          >
            <UIcon name="i-lucide-database-zap" class="size-5" />
          </div>
          <h3 id="provider-title" class="text-lg font-bold">
            {{ t("efgPage.providerTitle") }}
          </h3>
          <p class="mt-2 leading-7 text-home-muted">
            {{ t("efgPage.providerDescription") }}
          </p>
          <a
            href="https://www.biocase.org/products/provider_software/"
            target="_blank"
            rel="noopener noreferrer"
            class="mt-4 inline-flex items-center gap-2 font-bold text-home-link underline underline-offset-4"
          >
            {{ t("efgPage.providerLink") }}
            <UIcon name="i-lucide-arrow-up-right" aria-hidden="true" />
          </a>
        </section>
      </div>
    </section>

    <section
      class="rounded-3xl bg-home-surface p-6 sm:p-9"
      aria-labelledby="community-title"
    >
      <div class="grid gap-7 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-12">
        <div>
          <p
            class="text-xs font-extrabold tracking-[0.16em] text-home-muted uppercase"
          >
            {{ t("efgPage.communityEyebrow") }}
          </p>
          <h2
            id="community-title"
            class="mt-2 text-2xl font-bold tracking-tight sm:text-3xl"
          >
            {{ t("efgPage.communityTitle") }}
          </h2>
          <p class="mt-4 leading-7 text-home-muted">
            {{ t("efgPage.communityDescription") }}
          </p>
        </div>
        <div class="rounded-2xl bg-white p-5 sm:p-6">
          <h3 class="flex items-center gap-2 text-base font-bold">
            <UIcon
              name="i-lucide-book-open-check"
              class="text-home-link"
              aria-hidden="true"
            />
            {{ t("efgPage.resourcesTitle") }}
          </h3>
          <ul class="mt-4 space-y-3 pl-5 leading-7 text-home-muted">
            <li>
              <a
                class="font-bold text-home-link underline underline-offset-4"
                href="https://www.tdwg.org/standards/abcd/"
                target="_blank"
                rel="noopener noreferrer"
                >{{ t("efgPage.abcdLink") }}</a
              >
            </li>
            <li>
              <a
                class="font-bold text-home-link underline underline-offset-4"
                href="https://doi.org/10.5194/fr-21-47-2018"
                target="_blank"
                rel="noopener noreferrer"
                >{{ t("efgPage.paperLink") }}</a
              >
            </li>
            <li>
              <a
                class="font-bold text-home-link underline underline-offset-4"
                href="https://www.foss-rec.net/21/47/2018/fr-21-47-2018.pdf"
                target="_blank"
                rel="noopener noreferrer"
                >{{ t("efgPage.paperPdfLink") }}</a
              >
            </li>
          </ul>
        </div>
      </div>
    </section>
  </article>
</template>
