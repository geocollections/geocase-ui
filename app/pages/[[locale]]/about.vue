<script setup lang="ts">
definePageMeta({
  name: "About",
  path: "/:locale(en|ee|de)?/about",
  layout: "default",
});

const { t } = useI18n();
const { localePath } = useAppNavigation();

useHead(() => ({ title: t("aboutPage.pageTitle") }));

const collections = [
  { key: "minerals", icon: "i-lucide-gem" },
  { key: "rocks", icon: "i-lucide-mountain" },
  { key: "meteorites", icon: "i-lucide-orbit" },
  { key: "fossils", icon: "i-lucide-shell" },
];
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
        class="relative z-10 grid items-center gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(240px,0.8fr)]"
      >
        <div>
          <p
            class="mb-4 inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 text-xs font-extrabold tracking-[0.12em] text-home-link uppercase"
          >
            <span
              class="size-2 rounded-full bg-geocase"
              aria-hidden="true"
            />
            {{ t("aboutPage.eyebrow") }}
          </p>
          <h1
            class="pointer-events-none max-w-2xl text-[clamp(2.25rem,5vw,4rem)] leading-[1.06] font-bold tracking-[-0.045em]"
          >
            {{ t("aboutPage.heroTitle") }}
          </h1>
          <p
            class="text-home-muted mt-5 max-w-xl text-base leading-7 sm:text-lg sm:leading-8"
          >
            {{ t("aboutPage.heroDescription") }}
          </p>
          <NuxtLink
            :to="localePath('/search')"
            class="pointer-events-auto mt-7 inline-flex items-center gap-3 rounded-xl bg-home-hero px-5 py-3 font-bold text-white no-underline transition-colors hover:bg-home-link focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-hero"
          >
            {{ t("aboutPage.explore") }}
            <UIcon name="i-lucide-arrow-up-right" aria-hidden="true" />
          </NuxtLink>
        </div>
        <div
          class="relative mx-auto grid aspect-square w-full max-w-75 place-items-center"
          aria-hidden="true"
        >
          <div
            class="absolute inset-3 rounded-full border border-home-link/20"
          />
          <div
            class="absolute inset-10 rounded-full border border-home-link/20"
          />
          <div class="absolute inset-17 rounded-full bg-white/65" />
          <div
            class="relative flex size-30 items-center justify-center rounded-full bg-home-hero text-home-accent shadow-xl"
          >
            <UIcon name="i-lucide-earth" class="size-15" />
          </div>
          <div
            class="absolute top-5 right-8 grid size-12 place-items-center rounded-2xl bg-white text-mineral shadow-md"
          >
            <UIcon name="i-lucide-gem" class="size-6" />
          </div>
          <div
            class="absolute bottom-10 left-2 grid size-12 place-items-center rounded-2xl bg-white text-fossil shadow-md"
          >
            <UIcon name="i-lucide-shell" class="size-6" />
          </div>
          <div
            class="absolute right-1 bottom-12 grid size-12 place-items-center rounded-2xl bg-white text-rock shadow-md"
          >
            <UIcon name="i-lucide-mountain" class="size-6" />
          </div>
        </div>
      </div>
    </header>
    <section class="py-10 sm:py-12" aria-labelledby="collections-title">
      <p
        class="text-home-muted text-xs font-extrabold tracking-[0.16em] uppercase"
      >
        {{ t("aboutPage.collectionsEyebrow") }}
      </p>
      <h2
        id="collections-title"
        class="mt-2 text-2xl font-bold tracking-tight sm:text-3xl"
      >
        {{ t("aboutPage.collectionsTitle") }}
      </h2>
      <p class="text-home-muted mt-3 max-w-2xl leading-7">
        {{ t("aboutPage.collectionsDescription") }}
      </p>
      <ul class="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <li
          v-for="collection in collections"
          :key="collection.key"
          class="flex min-w-0 flex-col gap-4 rounded-2xl bg-home-surface p-4 sm:p-5"
        >
          <UIcon
            :name="collection.icon"
            class="size-6 text-home-link"
            aria-hidden="true"
          />
          <span class="font-bold">{{
            t(`aboutPage.collections.${collection.key}`)
          }}</span>
        </li>
      </ul>
    </section>

    <section
      class="rounded-3xl bg-home-surface p-6 sm:p-9"
      aria-labelledby="network-title"
    >
      <div
        class="grid gap-7 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-12"
      >
        <div>
          <p
            class="text-home-muted text-xs font-extrabold tracking-[0.16em] uppercase"
          >
            {{ t("aboutPage.networkEyebrow") }}
          </p>
          <h2
            id="network-title"
            class="mt-2 text-2xl font-bold tracking-tight sm:text-3xl"
          >
            {{ t("aboutPage.networkTitle") }}
          </h2>
          <p class="text-home-muted mt-4 leading-7">
            {{ t("aboutPage.networkDescription") }}
          </p>
        </div>
        <div class="grid gap-3">
          <div class="rounded-2xl bg-white p-5">
            <h3
              class="flex items-center gap-2 text-base font-bold"
            >
              <UIcon
                name="i-lucide-database"
                class="text-home-link"
                aria-hidden="true"
              />
              {{ t("aboutPage.sharedTitle") }}
            </h3>
            <p class="text-home-muted mt-2 leading-7">
              {{ t("aboutPage.sharedIntro") }}
              <a
                class="text-home-link font-bold underline underline-offset-4"
                href="https://www.biocase.org/products/provider_software/index.shtml"
                target="_blank"
                rel="noopener noreferrer"
                >BioCASe Provider Software</a
              >
              {{ t("aboutPage.sharedStandards") }}
              <a
                class="text-home-link font-bold underline underline-offset-4"
                href="https://www.tdwg.org/standards/abcd/"
                target="_blank"
                rel="noopener noreferrer"
                >ABCD</a
              >
              {{ t("aboutPage.and") }}
              <a
                class="text-home-link font-bold underline underline-offset-4"
                href="https://github.com/tdwg/efg"
                target="_blank"
                rel="noopener noreferrer"
                >ABCD-EFG</a
              >
              ({{ t("aboutPage.extensionNote") }}
              <a
                class="text-home-link font-bold underline underline-offset-4"
                href="https://doi.org/10.5194/fr-21-47-2018"
                target="_blank"
                rel="noopener noreferrer"
                >Petersen et al. 2018</a
              >).
            </p>
          </div>
          <div class="rounded-2xl bg-white p-5">
            <h3
              class="flex items-center gap-2 text-base font-bold"
            >
              <UIcon
                name="i-lucide-search"
                class="text-home-link"
                aria-hidden="true"
              />
              {{ t("aboutPage.searchTitle") }}
            </h3>
            <p class="text-home-muted mt-2 leading-7">
              {{ t("aboutPage.searchIntro") }}
              <a
                class="text-home-link font-bold underline underline-offset-4"
                href="https://gbif.org"
                target="_blank"
                rel="noopener noreferrer"
                >GBIF</a
              >{{ t("aboutPage.gbifDescription") }}
            </p>
          </div>
        </div>
      </div>
    </section>

    <section class="py-10 sm:py-12" aria-labelledby="history-title">
      <p
        class="text-home-muted text-xs font-extrabold tracking-[0.16em] uppercase"
      >
        {{ t("aboutPage.storyEyebrow") }}
      </p>
      <h2
        id="history-title"
        class="mt-2 text-2xl font-bold tracking-tight sm:text-3xl"
      >
        {{ t("aboutPage.storyTitle") }}
      </h2>
      <div class="mt-7 grid gap-4 md:grid-cols-2">
        <div
          class="rounded-2xl border border-home-border p-5 sm:p-6"
        >
          <span class="text-home-link text-sm font-extrabold"
            >2007</span
          >
          <h3 class="mt-2 text-lg font-bold">
            {{ t("aboutPage.firstTitle") }}
          </h3>
          <p class="text-home-muted mt-2 leading-7">
            {{ t("aboutPage.firstDescription") }}
          </p>
        </div>
        <div
          class="rounded-2xl border border-home-border p-5 sm:p-6"
        >
          <span class="text-home-link text-sm font-extrabold"
            >2020</span
          >
          <h3 class="mt-2 text-lg font-bold">
            {{ t("aboutPage.upgradeTitle") }}
          </h3>
          <p class="text-home-muted mt-2 leading-7">
            {{ t("aboutPage.upgradeIntro") }}
            <a
              class="text-home-link font-bold underline underline-offset-4"
              href="https://cetaf.org/"
              target="_blank"
              rel="noopener noreferrer"
              >CETAF</a
            >
            {{ t("aboutPage.earthScienceGroup") }}
          </p>
        </div>
      </div>
      <p class="text-home-muted mt-6 max-w-3xl leading-7">
        {{ t("aboutPage.cetafDescription") }}
        <a
          class="text-home-link font-bold underline underline-offset-4"
          href="https://www.dissco.eu/"
          target="_blank"
          rel="noopener noreferrer"
          >{{ t("aboutPage.disscoName") }}</a
        >.
      </p>
    </section>

    <section aria-labelledby="projects-title" class="mb-10">
      <h2 id="projects-title" class="text-2xl font-bold tracking-tight sm:text-3xl">{{ t('aboutPage.projects.title') }}</h2>
      <article class="mt-6 overflow-hidden rounded-3xl border border-home-border bg-home-surface">
        <div class="grid items-center gap-8 p-6 sm:p-9 lg:grid-cols-[minmax(15rem,0.75fr)_minmax(0,1.5fr)] lg:gap-12 lg:p-10">
          <a href="https://eosc.eu/horizon-europe-projects/geodera" class="flex aspect-[3/2] w-full max-w-sm items-center justify-center justify-self-center overflow-hidden rounded-2xl border border-home-border bg-white shadow-sm transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-home-focus">
            <img src="/images/projects/geodera.jpg" alt="Geodera — EOSC Gravity, funded by the European Union" width="1500" height="1000" loading="lazy" class="h-auto w-full object-contain" />
          </a>
          <div class="min-w-0">
            <h3 class="text-3xl font-bold tracking-tight sm:text-4xl">Geodera</h3>
            <p class="mt-3 max-w-xl text-lg leading-7 font-semibold text-home-link">{{ t('aboutPage.projects.subtitle') }}</p>
            <p class="mt-5 leading-7">{{ t('aboutPage.projects.description') }}</p>
            <p class="mt-3 leading-7 text-home-muted">{{ t('aboutPage.projects.context') }}</p>
          </div>
        </div>
        <div class="flex flex-col gap-6 border-t border-home-border bg-white/60 px-6 py-6 sm:px-9 lg:flex-row lg:items-center lg:justify-between lg:px-10">
          <div class="min-w-0">
            <p class="text-xs font-bold tracking-widest text-home-muted uppercase">{{ t('aboutPage.projects.partners') }}</p>
            <ul class="mt-3 flex list-none flex-wrap gap-2 p-0">
              <li v-for="partner in [{ name: 'CETAF', href: 'https://cetaf.org/' }, { name: 'TalTech', href: 'https://taltech.ee/en/' }, { name: 'Meise Botanic Garden', href: 'https://www.plantentuinmeise.be/en/' }]" :key="partner.name">
                <a :href="partner.href" class="inline-flex min-h-11 items-center rounded-lg border border-home-border bg-white px-4 py-2 text-sm font-semibold text-home-link no-underline transition-colors hover:bg-home-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-focus">{{ partner.name }}</a>
              </li>
            </ul>
          </div>
          <a href="https://eosc.eu/horizon-europe-projects/geodera" class="inline-flex min-h-11 shrink-0 items-center justify-center gap-3 self-start rounded-xl bg-home-hero px-5 py-3 font-bold text-white no-underline transition-colors hover:bg-home-link focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-home-focus lg:self-center">{{ t('aboutPage.projects.link') }}<UIcon name="i-lucide-arrow-up-right" aria-hidden="true" /></a>
        </div>
      </article>
    </section>

    <section aria-labelledby="team-title" class="mb-10 rounded-3xl border border-home-border p-6 sm:p-9">
      <p class="text-xs font-extrabold tracking-widest text-home-link uppercase">{{ t('aboutPage.team.eyebrow') }}</p>
      <h2 id="team-title" class="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{{ t('aboutPage.team.title') }}</h2>
      <p class="mt-4 max-w-3xl leading-7 text-home-muted">{{ t('aboutPage.team.intro') }}</p>
      <div class="mt-7 grid gap-4 sm:grid-cols-2">
        <article v-for="person in [{ name: 'Olle Hints', key: 'olle' }, { name: 'Kristjan Urtson', key: 'kristjan' }, { name: 'Alissa Milovidova', key: 'alissa' }, { name: 'Enar Mustonen', key: 'enar' }]" :key="person.key" class="rounded-2xl bg-home-surface p-6">
          <p class="text-xs font-bold tracking-wide text-home-muted">TalTech</p>
          <h3 class="mt-2 text-xl font-bold">{{ person.name }}</h3>
          <p class="mt-3 leading-7 text-home-muted">{{ t(`aboutPage.team.${person.key}`) }}</p>

        </article>
        <article class="rounded-2xl bg-home-hover p-6">
          <p class="text-xs font-bold tracking-wide text-home-muted">CETAF ESG</p>
          <h3 class="mt-2 text-xl font-bold">{{ t('aboutPage.team.esgTitle') }}</h3>
          <p class="mt-3 leading-7 text-home-muted">{{ t('aboutPage.team.esg') }}</p>
          <a href="https://cetaf.org/wp-content/uploads/ESWG-CHARTA.pdf" class="mt-4 inline-flex min-h-11 items-center gap-2 font-semibold text-home-link underline underline-offset-4">{{ t('aboutPage.team.esgLink') }}<UIcon name="i-lucide-arrow-up-right" aria-hidden="true" /></a>
        </article>
      </div>
      <NuxtLink :to="localePath('/help#contact')" class="mt-6 inline-flex min-h-11 items-center gap-2 font-semibold text-home-link underline underline-offset-4">{{ t('aboutPage.team.contact') }}<UIcon name="i-lucide-arrow-right" aria-hidden="true" /></NuxtLink>
      <div class="mt-8 border-t border-home-border pt-7">
        <h3 class="text-xl font-bold">{{ t('aboutPage.team.previousTitle') }}</h3>
        <p class="mt-3 max-w-3xl leading-7 text-home-muted">{{ t('aboutPage.team.previous') }}</p>
        <ul class="mt-4 grid list-none gap-3 p-0">
          <li><a href="https://www.museumfuernaturkunde.berlin/en/" class="font-semibold text-home-link underline underline-offset-4">Museum für Naturkunde Berlin</a></li>
          <li><a href="https://istc.cetaf.org/images/c/c6/Minutes_of_the_CETAF_ISTC-DWG_meeting%2C_Vienna_2019.pdf" class="font-semibold text-home-link underline underline-offset-4">{{ t('aboutPage.team.falkoLink') }}</a></li>
          <li><a href="https://github.com/MfN-Berlin/geocase-infrastructure" class="font-semibold text-home-link underline underline-offset-4">{{ t('aboutPage.team.codeLink') }}</a></li>
        </ul>
      </div>
    </section>

    <section
      class="mb-4 rounded-2xl bg-home-surface p-6 sm:p-8"
      aria-labelledby="governance-title"
    >
      <div class="flex items-start gap-4">
        <UIcon
          name="i-lucide-users-round"
          class="mt-1 size-6 shrink-0 text-home-link"
          aria-hidden="true"
        />
        <div>
          <h2
            id="governance-title"
            class="text-xl font-bold tracking-tight"
          >
            {{ t("aboutPage.governanceTitle") }}
          </h2>
          <p class="text-home-muted mt-2 leading-7">
            {{ t("aboutPage.governanceDescription") }}
          </p>
        </div>
      </div>
    </section>
  </article>
</template>
