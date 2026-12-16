<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { useAppNavigation } from "@/composables/useAppNavigation";

definePageMeta({
  name: "Tutorial",
  path: "/:locale(en|ee|de)?/tutorial",
  layout: "default",
});

const { t } = useI18n();
const { localePath } = useAppNavigation();

useHead(() => ({ title: t("tutorialPage.pageTitle") }));

const steps = [
  { key: "collections", icon: "i-lucide-panels-top-left" },
  { key: "search", icon: "i-lucide-search" },
  { key: "results", icon: "i-lucide-list-filter" },
  { key: "map", icon: "i-lucide-map-pinned" },
  { key: "records", icon: "i-lucide-file-search" },
];
const notes = ["locations", "mapDetails", "images", "imageDetails", "sources"];
const providerSteps = ["install", "connect", "map", "publish", "harvest"];
const datasetFields = [
  "title",
  "datasetId",
  "contentContact",
  "technicalContact",
  "ownerInstitution",
  "ownerCountry",
  "terms",
  "lastModified",
];
const specimenFields = [
  "unitId",
  "recordBasis",
  "scientificName",
  "country",
  "coordinates",
  "stratigraphy",
  "imageUrl",
  "imageLicence",
];
const specimenTypes = ["fossils", "minerals", "rocks", "meteorites"];
const providerResources = [
  {
    key: "installationLink",
    href: "http://wiki.bgbm.org/bps/index.php/Installation",
  },
  {
    key: "connectionLink",
    href: "http://wiki.bgbm.org/bps/index.php/DatasourceSetup#Setting_up_the_database_connection",
  },
  {
    key: "structureLink",
    href: "http://wiki.bgbm.org/bps/index.php/DatasourceSetup#Setting_up_the_Database_Structure",
  },
  {
    key: "mappingDocumentation",
    href: "http://wiki.bgbm.org/bps/index.php/ABCD2Mapping",
  },
];
const datasetFieldLinks: Record<string, string> = {
  title: "https://terms.tdwg.org/wiki/abcd2:DataSet-Title",
  datasetId: "https://terms.tdwg.org/wiki/abcd2:DatasetID",
  contentContact: "https://terms.tdwg.org/wiki/abcd2:ContentContact",
  technicalContact: "https://terms.tdwg.org/wiki/abcd2:TechnicalContact",
  ownerInstitution: "https://terms.tdwg.org/wiki/abcd2:DataSet-Owner",
  ownerCountry: "https://terms.tdwg.org/wiki/abcd2:DataSet-Owner-Address",
  terms: "https://terms.tdwg.org/wiki/abcd2:DataSet-IPRStatements",
  lastModified: "https://terms.tdwg.org/wiki/abcd2:DataSet-DateModified",
};
const specimenFieldLinks: Record<string, string> = {
  unitId: "https://terms.tdwg.org/wiki/abcd2:UnitID",
  recordBasis: "https://terms.tdwg.org/wiki/abcd2:RecordBasis",
  scientificName:
    "https://terms.tdwg.org/wiki/abcd2:TaxonIdentified-FullScientificNameString",
  country: "https://terms.tdwg.org/wiki/abcd2:Gathering-Country",
  coordinates: "https://terms.tdwg.org/wiki/abcd2:Gathering-SiteCoordinates",
  stratigraphy:
    "https://terms.tdwg.org/wiki/abcd-efg:UnitStratigraphicDetermination",
  imageUrl: "https://terms.tdwg.org/wiki/abcd2:MultiMediaObject-FileURI",
  imageLicence:
    "https://terms.tdwg.org/wiki/abcd2:MultiMediaObject-IPRStatements",
};
</script>

<template>
  <article
    class="mx-auto w-full max-w-6xl min-w-0 px-4 py-8 text-home-ink sm:px-6 sm:py-12"
  >
    <header
      class="rounded-3xl bg-home-surface p-6 sm:p-10 lg:p-12"
    >
      <p
        class="mb-4 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-extrabold tracking-[0.12em] text-home-link uppercase"
      >
        <span
          class="size-2 rounded-full bg-geocase"
          aria-hidden="true"
        />
        {{ t("tutorialPage.eyebrow") }}
      </p>
      <h1
        class="max-w-3xl text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.06] font-bold tracking-[-0.045em]"
      >
        {{ t("tutorialPage.heroTitle") }}
      </h1>
      <p
        class="mt-5 max-w-3xl text-base leading-7 text-home-muted sm:text-lg sm:leading-8"
      >
        {{ t("tutorialPage.heroDescription") }}
      </p>
      <div class="mt-7 flex flex-wrap items-center gap-4">
        <NuxtLink
          :to="localePath('/search')"
          class="inline-flex items-center gap-3 rounded-xl bg-home-hero px-5 py-3 font-bold text-white no-underline transition-colors hover:bg-home-link focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-home-hero"
        >
          {{ t("tutorialPage.exploreSearch") }}
          <UIcon name="i-lucide-arrow-up-right" aria-hidden="true" />
        </NuxtLink>
        <NuxtLink
          :to="localePath('/dataset')"
          class="inline-flex items-center gap-2 rounded-lg py-3 font-bold text-home-link no-underline hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-home-link"
        >
          {{ t("tutorialPage.exploreDatasets") }}
          <UIcon name="i-lucide-arrow-right" aria-hidden="true" />
        </NuxtLink>
      </div>
    </header>

    <section class="py-10 sm:py-12" aria-labelledby="steps-title">
      <p
        class="text-xs font-extrabold tracking-[0.16em] text-home-muted uppercase"
      >
        {{ t("tutorialPage.stepsEyebrow") }}
      </p>
      <div
        class="mt-2 flex flex-wrap items-end justify-between gap-4"
      >
        <h2
          id="steps-title"
          class="text-2xl font-bold tracking-tight sm:text-3xl"
        >
          {{ t("tutorialPage.stepsTitle") }}
        </h2>
        <p class="max-w-2xl leading-7 text-home-muted">
          {{ t("tutorialPage.stepsDescription") }}
        </p>
      </div>
      <ol class="mt-7 grid list-none gap-4 p-0 md:grid-cols-2">
        <li
          v-for="(step, index) in steps"
          :key="step.key"
          class="tutorial-step-card flex min-w-0 items-start gap-4 rounded-2xl border border-home-border bg-white p-5 transition-colors hover:bg-home-surface sm:p-6"
        >
          <span
            class="grid size-12 shrink-0 place-items-center rounded-xl bg-home-link/10 text-home-link"
            aria-hidden="true"
          >
            <UIcon :name="step.icon" class="size-6" />
          </span>
          <span class="min-w-0">
            <span
              class="text-xs font-extrabold tracking-widest text-home-muted"
            >
              {{ String(index + 1).padStart(2, "0") }}
            </span>
            <span class="mt-1 block text-lg font-bold">
              {{ t(`tutorialPage.steps.${step.key}.title`) }}
            </span>
            <span
              class="mt-2 block text-sm leading-6 text-home-muted"
            >
              {{ t(`tutorialPage.steps.${step.key}.description`) }}
            </span>
          </span>
        </li>
      </ol>
    </section>

    <section
      class="mb-4 rounded-3xl bg-home-surface p-6 sm:p-8"
      aria-labelledby="notes-title"
    >
      <div
        class="grid items-start gap-6 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:gap-10"
      >
        <div>
          <p
            class="text-xs font-extrabold tracking-[0.16em] text-home-muted uppercase"
          >
            {{ t("tutorialPage.notesEyebrow") }}
          </p>
          <h2
            id="notes-title"
            class="mt-2 text-2xl font-bold tracking-tight"
          >
            {{ t("tutorialPage.notesTitle") }}
          </h2>
        </div>
        <ul class="grid list-none gap-3 p-0">
          <li
            v-for="note in notes"
            :key="note"
            class="flex items-start gap-3 rounded-2xl bg-white p-4"
          >
            <UIcon
              name="i-lucide-circle-check"
              class="mt-0.5 size-5 shrink-0 text-home-link"
              aria-hidden="true"
            />
            <span class="leading-7 text-home-muted">{{
              t(`tutorialPage.notes.${note}`)
            }}</span>
          </li>
        </ul>
      </div>
    </section>

    <section class="py-10 sm:py-12" aria-labelledby="providers-title">
      <div
        class="grid items-start gap-7 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-12"
      >
        <div>
          <p
            class="text-xs font-extrabold tracking-[0.16em] text-home-muted uppercase"
          >
            {{ t("tutorialPage.providers.eyebrow") }}
          </p>
          <h2
            id="providers-title"
            class="mt-2 text-2xl font-bold tracking-tight sm:text-3xl"
          >
            {{ t("tutorialPage.providers.title") }}
          </h2>
          <p class="mt-4 leading-7 text-home-muted">
            {{ t("tutorialPage.providers.description") }}
          </p>

          <div class="mt-6 rounded-2xl bg-home-surface p-5">
            <h3 class="flex items-center gap-2 font-bold">
              <UIcon
                name="i-lucide-braces"
                class="text-home-link"
                aria-hidden="true"
              />
              {{ t("tutorialPage.providers.apiTitle") }}
            </h3>
            <p class="mt-2 text-sm leading-6 text-home-muted">
              {{ t("tutorialPage.providers.apiDescription") }}
            </p>
            <div class="mt-4 flex flex-wrap gap-x-5 gap-y-2">
              <a
                href="https://api.geocase.eu/"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1 font-bold text-home-link underline underline-offset-4"
              >
                {{ t("tutorialPage.providers.apiLink") }}
                <UIcon
                  name="i-lucide-arrow-up-right"
                  class="size-4"
                  aria-hidden="true"
                />
              </a>
              <a
                href="https://swagger.io/specification/"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1 font-bold text-home-link underline underline-offset-4"
              >
                {{ t("tutorialPage.providers.openApiLink") }}
                <UIcon
                  name="i-lucide-arrow-up-right"
                  class="size-4"
                  aria-hidden="true"
                />
              </a>
            </div>
          </div>
        </div>

        <div>
          <h3 class="text-lg font-bold">
            {{ t("tutorialPage.providers.stepsTitle") }}
          </h3>
          <ol class="mt-4 grid list-none gap-3 p-0">
            <li
              v-for="(step, index) in providerSteps"
              :key="step"
              class="flex items-start gap-4 rounded-2xl border border-home-border p-4 sm:p-5"
            >
              <span
                class="grid size-9 shrink-0 place-items-center rounded-full bg-home-link text-sm font-extrabold text-white"
                aria-hidden="true"
              >
                {{ index + 1 }}
              </span>
              <span>
                <span class="block font-bold">{{
                  t(`tutorialPage.providers.steps.${step}.title`)
                }}</span>
                <span
                  class="mt-1 block text-sm leading-6 text-home-muted"
                  >{{
                    t(`tutorialPage.providers.steps.${step}.description`)
                  }}</span
                >
              </span>
            </li>
          </ol>
          <div class="mt-4 flex flex-wrap gap-x-5 gap-y-2">
            <a
              v-for="resource in providerResources"
              :key="resource.key"
              :href="resource.href"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1 text-sm font-bold text-home-link underline underline-offset-4"
            >
              {{ t(`tutorialPage.providers.${resource.key}`) }}
              <UIcon
                name="i-lucide-arrow-up-right"
                class="size-4"
                aria-hidden="true"
              />
            </a>
          </div>
        </div>
      </div>
      <p
        class="mt-6 rounded-2xl border border-home-border bg-white p-4 text-sm leading-6 text-home-muted"
      >
        {{ t("tutorialPage.providers.interoperability") }}
        <a
          href="https://github.com/tdwg/abcd"
          target="_blank"
          rel="noopener noreferrer"
          class="font-bold text-home-link underline underline-offset-4"
          >ABCD</a
        >
        <a
          href="https://www.gbif.org/"
          target="_blank"
          rel="noopener noreferrer"
          class="font-bold text-home-link underline underline-offset-4"
          >GBIF</a
        >.
      </p>

      <section
        class="mt-10 rounded-3xl bg-home-surface p-5 sm:mt-12 sm:p-8"
        aria-labelledby="metadata-title"
      >
        <h3
          id="metadata-title"
          class="text-xl font-bold tracking-tight sm:text-2xl"
        >
          {{ t("tutorialPage.providers.metadataTitle") }}
        </h3>
        <p class="mt-2 max-w-3xl leading-7 text-home-muted">
          {{ t("tutorialPage.providers.metadataDescription") }}
        </p>
        <dl class="mt-5 grid gap-3 sm:grid-cols-2">
          <div
            v-for="field in datasetFields"
            :key="field"
            class="rounded-xl bg-white p-4"
          >
            <dt class="font-bold">
              <a
                :href="datasetFieldLinks[field]"
                target="_blank"
                rel="noopener noreferrer"
                class="text-home-link underline underline-offset-4"
              >
              {{ t(`tutorialPage.providers.datasetFields.${field}.name`) }}
              </a>
            </dt>
            <dd class="mt-1 text-sm leading-6 text-home-muted">
              {{
                t(`tutorialPage.providers.datasetFields.${field}.description`)
              }}
            </dd>
          </div>
        </dl>
      </section>

      <section class="mt-10" aria-labelledby="specimen-fields-title">
        <h3
          id="specimen-fields-title"
          class="text-xl font-bold tracking-tight sm:text-2xl"
        >
          {{ t("tutorialPage.providers.specimenFieldsTitle") }}
        </h3>
        <p class="mt-2 max-w-3xl leading-7 text-home-muted">
          {{ t("tutorialPage.providers.specimenFieldsDescription") }}
        </p>
        <div
          class="mt-5 overflow-x-auto rounded-2xl border border-home-border"
        >
          <table
            class="w-full min-w-180 border-collapse text-left text-sm"
          >
            <thead class="bg-home-hero text-white">
              <tr>
                <th scope="col" class="p-3 sm:p-4">
                  {{ t("tutorialPage.providers.fieldColumn") }}
                </th>
                <th
                  v-for="type in specimenTypes"
                  :key="type"
                  scope="col"
                  class="p-3 sm:p-4"
                >
                  {{ t(`tutorialPage.providers.types.${type}`) }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="field in specimenFields"
                :key="field"
                class="border-t border-home-border even:bg-home-surface/70"
              >
                <th scope="row" class="min-w-64 p-3 sm:p-4">
                  <a
                    :href="specimenFieldLinks[field]"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="block font-bold text-home-link underline underline-offset-4"
                  >
                    {{ t(`tutorialPage.providers.fieldLabels.${field}`) }}
                  </a>
                  <span class="mt-1 block font-normal text-home-muted">{{
                    t(`tutorialPage.providers.fieldDescriptions.${field}`)
                  }}</span>
                </th>
                <td
                  v-for="type in specimenTypes"
                  :key="type"
                  class="p-3 text-center sm:p-4"
                >
                  <span
                    class="inline-flex min-w-8 justify-center rounded-full px-2 py-1 text-xs font-extrabold"
                    :class="
                      t(
                        `tutorialPage.providers.specimenFields.${field}.${type}`,
                      ) ===
                      'required'
                        ? 'bg-home-link text-white'
                        : t(
                              `tutorialPage.providers.specimenFields.${field}.${type}`,
                            ) === 'recommended'
                          ? 'bg-home-hover text-home-link'
                          : t(
                                `tutorialPage.providers.specimenFields.${field}.${type}`,
                              ) === 'optional'
                            ? 'bg-home-hover text-home-muted'
                            : 'bg-white text-home-muted'
                    "
                    :aria-label="
                        t(
                          `tutorialPage.providers.statusNames.${t(
                            `tutorialPage.providers.specimenFields.${field}.${type}`,
                          )}`,
                        )
                    "
                  >
                    {{
                      t(
                        `tutorialPage.providers.statuses.${t(
                          `tutorialPage.providers.specimenFields.${field}.${type}`,
                        )}`,
                      )
                    }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p class="mt-3 text-sm leading-6 text-home-muted">
          <span class="font-bold text-home-ink">
            {{ t("tutorialPage.providers.statuses.required") }} —
            {{ t("tutorialPage.providers.statusNames.required") }}.
            {{ t("tutorialPage.providers.statuses.recommended") }} —
            {{ t("tutorialPage.providers.statusNames.recommended") }}.
            {{ t("tutorialPage.providers.statuses.optional") }} —
            {{ t("tutorialPage.providers.statusNames.optional") }}.
          </span>
          {{ t("tutorialPage.providers.contactNote") }}
          <a
            href="mailto:geocase@mfn.berlin"
            class="ml-1 font-bold text-home-link underline underline-offset-4"
            >geocase@mfn.berlin</a
          >.
        </p>
      </section>
    </section>
  </article>
</template>
