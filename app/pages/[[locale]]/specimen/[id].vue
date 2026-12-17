<script setup>
import { computed, ref, useId, watch } from "vue";
import { storeToRefs } from "pinia";
import { useI18n } from "vue-i18n";
import { onBeforeRouteLeave, useRoute } from "#imports";
import { useDetailStore } from "@/stores/detail";
import ImageCarousel from "@/components/image/ImageCarousel.vue";
import ExpandableDetailText from "@/components/ExpandableDetailText.vue";
import DetailContactLink from "@/components/DetailContactLink.vue";
import ProviderDataTree from "@/components/ProviderDataTree.vue";
import GoBackButton from "@/components/GoBackButton.vue";
import SpecimenTable from "@/components/tables/SpecimenTable.vue";

definePageMeta({ name: "Detail", path: "/:locale(en|ee|de)?/specimen/:id" });
const props = defineProps({ id: { type: String, default: undefined } });
const route = useRoute();
const { t } = useI18n();
const detail = useDetailStore();
const {
  responseFromSource,
  isLoading,
  itemExists,
  imageExists,
  localityExists,
  item,
  filteredItemHeaders,
  filteredItemHeadersSecondary,
  isItemFossil,
  isItemMineral,
  isItemRock,
  isItemMeteorite,
  itemReference,
  itemArea,
  areaDetail,
  nearNamedPlace,
  originalStatus,
  unitWeight,
  acquisitionDate,
  gatheringAgent,
  unitDateText,
  kindOfUnit,
  geologicalAge,
  itemHighertaxon,
  itemMineralGroup,
  mineralNameDetail,
  contentContactName,
  contentContactEmail,
  contentContactPhone,
  contentContactAddress,
  logoURI,
  representationTitle,
  representationURI,
  copyrights,
  termsofusestatements,
  dateLastEdited,
  disclaimers,
  acknowledgements,
  specimenVerifier,
  unitGuid,
} = storeToRefs(detail);

const referencesExpanded = ref(false);
const referencesId = useId();
const references = computed(() => {
  if (itemReference.value?.length)
    return itemReference.value.map((html) => ({ html, text: "" }));
  const value = item.value?.reference;
  return (Array.isArray(value) ? value : [value])
    .filter((text) => typeof text === "string" && text.trim())
    .map((text) => ({ html: "", text: text.trim() }));
});
const visibleReferences = computed(() =>
  referencesExpanded.value ? references.value : references.value.slice(0, 3),
);
watch(references, () => {
  referencesExpanded.value = false;
});

const getSpecimenType = computed(() =>
  isItemMineral.value
    ? "mineral"
    : isItemRock.value
      ? "rock"
      : isItemMeteorite.value
        ? "meteorite"
        : "fossil",
);
const filteredNames = computed(() =>
  Array.isArray(item.value?.names)
    ? [
        ...new Set(
          item.value.names
            .filter((name) => typeof name === "string")
            .map((name) => name.trim())
            .filter(
              (name) => name && name !== item.value.fullscientificname?.trim(),
            ),
        ),
      ]
    : [],
);
const namesExpanded = ref(false);
const namesId = useId();
const visibleNames = computed(() =>
  namesExpanded.value ? filteredNames.value : filteredNames.value.slice(0, 3),
);
watch(filteredNames, () => {
  namesExpanded.value = false;
});
const specimenTitle = computed(
  () =>
    [
      item.value?.fullscientificname,
      item.value?.unitid,
      item.value?.collectioncode,
      item.value?.geocase_id,
      item.value?.id,
    ]
      .map((value) => String(value ?? "").trim())
      .find(Boolean) || "",
);
const computedLastHarvestedProcessing = computed(
  () => item.value?.last_harvested_processing?.split("T")[0] || null,
);
const detailViewImages = computed(() =>
  Array.isArray(item.value?.images)
    ? item.value.images
        .filter((image) => typeof image === "string" && image.trim())
        .map((image) => ({
          ...item.value,
          thumbnailImage: `https://geocase.eu/thumbnails/${encodeURIComponent(image)}`,
          originalImage: image,
          altText: [
            "recordbasis",
            "fullscientificname",
            "locality",
            "datasetowner",
          ]
            .filter((field) => item.value[field])
            .map(
              (field) => `${t(`search.table.${field}`)}: ${item.value[field]}`,
            )
            .join(", "),
        }))
    : [],
);
const hasMedia = computed(
  () =>
    localityExists.value ||
    (imageExists.value && detailViewImages.value.length > 0),
);
const notFoundMessage = computed(() =>
  t("detail.noResults", { id: String(route.params.id ?? "") }).replace(
    /<[^>]*>/g,
    "",
  ),
);

useHead(() => ({
  title:
    item.value?.fullscientificname ||
    `${item.value?.recordbasis || "Geoscience"} Specimen`,
}));
useSeoMeta({
  description: () =>
    [
      item.value?.fullscientificname,
      item.value?.locality,
      item.value?.datasetowner,
    ]
      .filter(Boolean)
      .join(" — "),
  ogTitle: () => item.value?.fullscientificname || "Specimen",
});

watch(
  () => props.id ?? route.params.id,
  async (id) => {
    if (!id) return;
    detail.resetResponseFromSource();
    await detail.getDetailView(id);
    const specimen = item.value;
    if (specimen?.datasourceurl?.includes("pywrapper") && specimen.unitid) {
      let sourceUrl =
        specimen.datasourceurl.replace("pywrapper", "querytool/raw") +
        `&filter=(cat=${specimen.unitid})`;
      if (
        specimen.datasourceurl.includes("geocollections.info") &&
        specimen.datasetownerabbrev
      ) {
        sourceUrl += `AND(col=${specimen.datasetownerabbrev})`;
      }
      sourceUrl += "&schema=http://www.tdwg.org/schemas/abcd/2.06";
      detail.getDetailViewDataFromSource(sourceUrl);
    }
  },
  { immediate: true },
);
onBeforeRouteLeave(() => detail.resetResponseFromSource());

function getCetafIdentifierUrl(country, identifier) {
  if (!country || !identifier) return "";
  const slug =
    country === "UK"
      ? "united-kingdom"
      : country === "The Netherlands"
        ? "netherlands-the"
        : country.toLowerCase();
  return `https://collections.naturalsciences.be/cpb/nh-collections/countries/${slug}/${identifier}`;
}
</script>

<template>
  <main
    v-if="!isLoading"
    class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8"
  >
    <GoBackButton />

    <UAlert
      v-if="!itemExists"
      icon="i-lucide-search-x"
      color="error"
      variant="soft"
      class="mx-auto max-w-lg"
      :description="notFoundMessage"
    />

    <div
      v-if="itemExists"
      class="grid grid-cols-1 items-start gap-6 lg:grid-cols-2"
    >
      <div class="lg:col-span-2">
        <section
          class="overflow-hidden rounded-[20px] border border-default bg-muted/30 shadow-sm"
        >
          <div class="p-5 sm:p-8">
            <div
              class="flex flex-wrap items-center justify-between gap-4"
            >
              <div class="min-w-0 flex-1">
                <div
                  class="mb-2 text-sm font-bold tracking-wide text-primary wrap-anywhere"
                >
                  <span
                    v-if="
                      isItemFossil ||
                      isItemMineral ||
                      isItemRock ||
                      isItemMeteorite
                    "
                  >
                    <UIcon
                      :name="
                        isItemFossil
                          ? 'i-lucide-fish'
                          : isItemMineral
                            ? 'i-lucide-gem'
                            : isItemRock
                              ? 'i-lucide-mountain'
                              : 'i-lucide-meteor'
                      "
                      class="mr-2 inline-block size-4 align-middle"
                      aria-hidden="true"
                    />

                    <span>{{
                      $t(`detail.specimenType.${getSpecimenType}`)
                    }}</span>
                  </span>

                  <span
                    v-if="
                      (isItemFossil ||
                        isItemMineral ||
                        isItemRock ||
                        isItemMeteorite) &&
                      item.fullscientificname &&
                      (item.collectioncode || item.unitid)
                    "
                  >
                    -
                  </span>

                  <span
                    class="font-bold"
                    v-if="
                      item.fullscientificname &&
                      (item.collectioncode || item.unitid)
                    "
                  >
                    <span v-if="item.collectioncode"
                      >{{ item.collectioncode }}
                    </span>
                    <span v-if="item.unitid">{{ item.unitid }}</span>
                  </span>
                </div>

                <h1
                  :class="{ 'italic': isItemFossil }"
                  class="mb-2 text-[clamp(1.7rem,3vw,2.4rem)] leading-tight font-bold text-highlighted wrap-anywhere"
                  v-if="specimenTitle"
                >
                  {{ specimenTitle }}
                </h1>

                <h2
                  :id="namesId"
                  class="text-base leading-relaxed text-muted wrap-anywhere"
                  v-if="filteredNames.length > 0"
                >
                  <span class="font-normal"
                    >{{ $t("detail.otherIdentification") }}:
                  </span>
                  <span
                    :class="{ 'italic': isItemFossil }"
                    v-for="(entity, index) in visibleNames"
                    :key="index"
                  >
                    <span class="font-bold">{{ entity }}</span>
                    <span class="mx-1" v-if="index < visibleNames.length - 1"
                      >|</span
                    >
                  </span>
                </h2>
                <UButton
                  v-if="filteredNames.length > 3"
                  :label="
                    t(namesExpanded ? 'detail.showLess' : 'detail.showMore')
                  "
                  :trailing-icon="
                    namesExpanded
                      ? 'i-lucide-chevron-up'
                      : 'i-lucide-chevron-down'
                  "
                  :aria-expanded="namesExpanded"
                  :aria-controls="namesId"
                  color="primary"
                  variant="link"
                  size="sm"
                  class="mt-2 p-0 font-semibold"
                  @click="namesExpanded = !namesExpanded"
                />
              </div>

              <div v-if="logoURI" class="ml-auto shrink-0">
                <img
                  :src="logoURI"
                  :alt="
                    representationTitle ||
                    item.datasetowner ||
                    t('detail.secondaryTable.institution')
                  "
                  class="max-h-20 max-w-20 object-contain lg:max-h-25 lg:max-w-25"
                />
              </div>
            </div>
          </div>
        </section>
      </div>

      <div
        class="flex min-w-0 flex-col gap-6"
        :class="{ 'lg:col-span-2': !hasMedia }"
      >
        <section
          class="overflow-hidden rounded-[20px] border border-default bg-default shadow-sm"
        >
          <h2
            class="px-6 pt-5 pb-2 text-lg font-bold text-highlighted"
          >
            {{ $t("detail.specimenDetails") }}
          </h2>
          <SpecimenTable
            :mobile-breakpoint="9000"
            disable-sort
            disable-filtering
            disable-pagination
            hide-default-footer
            :headers="filteredItemHeaders"
            :items="[item]"
          >
            <template v-slot:item.type_status="{ value }">
              <div>
                <span
                  v-if="
                    value === 'holotype' ||
                    value === 'neotype' ||
                    value === 'Holotypus' ||
                    value === 'Neotypus'
                  "
                  class="font-bold"
                >
                  {{ value }}
                </span>
                <span v-else>
                  {{ value }}
                </span>
                <span v-if="originalStatus">({{ originalStatus }})</span>
              </div>
            </template>

            <template v-slot:item.stratigraphy>
              <div v-if="item.stratigraphies">
                <ul class="list-[circle] pl-5">
                  <li v-for="(item, index) in item.stratigraphies" :key="index">
                    {{ item }}
                  </li>
                </ul>
              </div>
              <div v-else-if="item.stratigraphytexts">
                <ul class="list-[circle] pl-5">
                  <li
                    v-for="(item, index) in item.stratigraphytexts"
                    :key="index"
                  >
                    {{ item }}
                  </li>
                </ul>
              </div>
            </template>

            <template v-slot:item.area>
              <div v-if="itemArea && itemArea.length > 0">
                <ul class="list-[circle] pl-5">
                  <li v-for="(item, index) in itemArea" :key="index">
                    {{ item }}
                  </li>
                </ul>
              </div>
            </template>

            <template v-slot:item.areaDetail>
              <div v-if="areaDetail">
                {{ areaDetail }}
              </div>
            </template>

            <template v-slot:item.nearNamedPlace>
              <div v-if="nearNamedPlace">
                {{ nearNamedPlace }}
              </div>
            </template>

            <template v-slot:item.highertaxon="{ item }">
              <div v-if="itemHighertaxon && itemHighertaxon.length > 0">
                <ul class="list-[circle] pl-5">
                  <li v-for="(item, index) in itemHighertaxon" :key="index">
                    {{ item }}
                  </li>
                </ul>
              </div>
              <div v-else>{{ item.highertaxon }}</div>
            </template>

            <template v-slot:item.itemMineralGroup>
              <div v-if="itemMineralGroup">
                {{ itemMineralGroup }}
              </div>
            </template>

            <template v-slot:item.mineralNameDetail>
              <div v-if="mineralNameDetail">
                {{ mineralNameDetail }}
              </div>
            </template>

            <template v-slot:item.reference>
              <div v-if="references.length">
                <ul :id="referencesId" class="list-[circle] pl-5">
                  <li v-for="(item, index) in visibleReferences" :key="index">
                    <span v-if="item.html" v-html="item.html" />
                    <ExpandableDetailText v-else :text="item.text" />
                  </li>
                </ul>
                <UButton
                  v-if="references.length > 3"
                  :label="
                    t(
                      referencesExpanded
                        ? 'detail.showLess'
                        : 'detail.showMore',
                    )
                  "
                  :trailing-icon="
                    referencesExpanded
                      ? 'i-lucide-chevron-up'
                      : 'i-lucide-chevron-down'
                  "
                  :aria-expanded="referencesExpanded"
                  :aria-controls="referencesId"
                  color="primary"
                  variant="link"
                  size="sm"
                  class="mt-2 p-0 font-semibold"
                  @click="referencesExpanded = !referencesExpanded"
                />
              </div>
            </template>

            <template v-slot:item.unitWeight>
              <div v-if="unitWeight">
                {{ unitWeight }}
              </div>
            </template>

            <template v-slot:item.acquisitionDate>
              <div v-if="acquisitionDate">
                {{ acquisitionDate }}
              </div>
            </template>

            <template v-slot:item.gatheringAgent>
              <div v-if="gatheringAgent">
                {{ gatheringAgent }}
              </div>
            </template>

            <template v-slot:item.unitDateText>
              <div v-if="unitDateText">
                {{ unitDateText }}
              </div>
            </template>

            <template v-slot:item.geologicalAge>
              <ul class="list-none space-y-1 p-0">
                <li v-for="(age, index) in geologicalAge" :key="index">
                  {{ age }}
                </li>
              </ul>
            </template>

            <template v-slot:item.kindOfUnit>
              <div v-if="kindOfUnit">
                {{ kindOfUnit }}
              </div>
            </template>

            <template v-slot:item.mindat_url="{ item }">
              <a
                :href="item.mindat_url"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1 text-primary underline wrap-anywhere"
                title="Link to Mindat.org"
                >{{ item.mindat_url }}
                <UIcon
                  name="i-lucide-external-link"
                  class="size-4 shrink-0"
                  aria-hidden="true"
                />
              </a>
            </template>

            <template v-slot:item.taxon_id_pbdb="{ item }">
              <a
                :href="`https://paleobiodb.org/classic/basicTaxonInfo?taxon_no=${encodeURIComponent(item.taxon_id_pbdb)}`"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1 text-primary underline"
                title="Link to taxon record in PBDB"
                >Link to taxon record in PBDB<UIcon
                  name="i-lucide-external-link"
                  class="size-4"
                  aria-hidden="true"
                />
              </a>
            </template>

            <template v-slot:item.taxon_id_eol="{ item }">
              <a
                :href="`https://eol.org/pages/${encodeURIComponent(item.taxon_id_eol)}`"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1 text-primary underline"
                title="Link to taxon record in Encyclopedia of Life"
                >Link to taxon record in Encyclopedia of Life<UIcon
                  name="i-lucide-external-link"
                  class="size-4"
                  aria-hidden="true"
                />
              </a>
            </template>

            <template v-slot:item.taxon_id_tol="{ item }">
              <a
                :href="`https://tolweb.org/${encodeURIComponent(item.taxon_id_tol)}`"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1 text-primary underline"
                title="Link to taxon record in Tree of life"
                >Link to taxon record in Tree of life<UIcon
                  name="i-lucide-external-link"
                  class="size-4"
                  aria-hidden="true"
                />
              </a>
            </template>

            <template v-slot:item.taxon_id="{ item }">
              <a
                :href="`https://fossiilid.info/${encodeURIComponent(item.taxon_id)}`"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1 text-primary underline"
                title="Link to taxon record in fossiilid.info"
                >Link to taxon record in fossiilid.info<UIcon
                  name="i-lucide-external-link"
                  class="size-4"
                  aria-hidden="true"
                />
              </a>
            </template>

            <template v-slot:item.recordURI="{ item }">
              <a
                :href="item.recordURI"
                target="_blank"
                rel="noopener noreferrer"
                class="text-primary underline wrap-anywhere"
                >{{ item.recordURI }}</a
              >
            </template>

            <template v-slot:item.relatedResource="{ item }">
              <a
                :href="item.relatedResource"
                target="_blank"
                rel="noopener noreferrer"
                class="text-primary underline wrap-anywhere"
                >{{ item.relatedResource }}</a
              >
            </template>
          </SpecimenTable>
        </section>

        <section
          class="overflow-hidden rounded-[20px] border border-default bg-default shadow-sm"
          v-if="
            filteredItemHeadersSecondary &&
            filteredItemHeadersSecondary.length > 0
          "
        >
          <h2
            class="px-6 pt-5 pb-2 text-lg font-bold text-highlighted"
          >
            {{ $t("detail.sourceAndRights") }}
          </h2>
          <SpecimenTable
            density="compact"
            :mobile-breakpoint="9000"
            disable-sort
            disable-filtering
            disable-pagination
            hide-default-footer
            :headers="filteredItemHeadersSecondary"
            :items="[item]"
          >
            <template v-slot:item.institutionHomepage>
              <div
                v-if="representationTitle || representationURI"
                class="flex justify-start"
              >
                <div class="mr-3 self-center" v-if="representationTitle">
                  <a
                    v-if="representationURI"
                    class="text-primary underline"
                    :href="representationURI"
                    :title="representationURI"
                    target="_blank"
                    rel="noopener noreferrer"
                    >{{ representationTitle }}</a
                  >
                  <div v-else>{{ representationTitle }}</div>
                </div>
              </div>
            </template>

            <template v-slot:item.contentContactName>
              <div>
                {{ contentContactName }}
              </div>
            </template>

            <template v-slot:item.contentContactEmail>
              <DetailContactLink
                v-if="contentContactEmail"
                :href="`mailto:${contentContactEmail}`"
                icon="i-lucide-mail"
                :text="contentContactEmail"
              />
            </template>

            <template v-slot:item.contentContactPhone>
              <DetailContactLink
                v-if="contentContactPhone"
                :href="`tel:${contentContactPhone}`"
                icon="i-lucide-phone"
                :text="contentContactPhone"
              />
            </template>

            <template v-slot:item.contentContactAddress>
              <DetailContactLink
                v-if="contentContactAddress"
                :href="`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(contentContactAddress)}`"
                icon="i-lucide-map-pin"
                :text="contentContactAddress"
                external
              />
            </template>

            <template v-slot:item.copyrights>
              <ExpandableDetailText :text="copyrights" />
            </template>

            <template v-slot:item.termsofusestatements>
              <ExpandableDetailText :text="termsofusestatements" />
            </template>

            <template v-slot:item.disclaimers>
              <ExpandableDetailText :text="disclaimers" />
            </template>

            <template v-slot:item.acknowledgements>
              <ExpandableDetailText :text="acknowledgements" />
            </template>

            <template v-slot:item.dateLastEdited>
              <div>{{ dateLastEdited }}</div>
            </template>

            <template v-slot:item.last_harvested_processing>
              <div>{{ computedLastHarvestedProcessing }}</div>
            </template>

            <template v-slot:item.providerurl="{ item }">
              <a
                :href="item.providerurl"
                target="_blank"
                rel="noopener noreferrer"
                class="text-primary underline wrap-anywhere"
                >{{ item.providerurl }}</a
              >
            </template>

            <template v-slot:item.specimenVerifier>
              <div>{{ specimenVerifier }}</div>
            </template>

            <template v-slot:item.unitGuid>
              <div>{{ unitGuid }}</div>
            </template>

            <template v-slot:item.cetaf_identifier>
              <a
                :href="
                  getCetafIdentifierUrl(
                    item.datasourcecountry,
                    item.cetaf_identifier,
                  )
                "
                target="_blank"
                rel="noopener noreferrer"
                class="text-primary underline wrap-anywhere"
                >{{
                  getCetafIdentifierUrl(
                    item.datasourcecountry,
                    item.cetaf_identifier,
                  )
                }}</a
              >
            </template>
          </SpecimenTable>
        </section>
      </div>

      <div v-if="hasMedia" class="flex min-w-0 flex-col gap-6">
        <image-carousel
          v-if="detailViewImages.length > 0"
          class="mb-0! w-full overflow-hidden rounded-[20px] border border-default shadow-sm"
          :images="detailViewImages"
        />

        <GeocaseMap
          v-if="localityExists"
          :key="item.geocase_id"
          map-id="specimen-map"
          :specimen-location="[Number(item.longitude), Number(item.latitude)]"
          height-class="h-[50vh]"
          role="region"
          :aria-label="t('search.tab.map')"
          class="detail-map overflow-hidden rounded-[20px] border border-default bg-default shadow-sm"
        />
      </div>

      <details
        v-if="responseFromSource"
        class="group min-w-0 overflow-hidden rounded-[20px] border border-default bg-default shadow-sm lg:col-span-2"
      >
        <summary
          class="flex cursor-pointer list-none items-center justify-between gap-3 px-6 py-5 font-semibold text-highlighted marker:hidden"
        >
          {{ $t("detail.dataFromProvider") }}
          <UIcon
            name="i-lucide-chevron-down"
            class="size-5 shrink-0 transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <div
          class="max-h-125 overflow-auto border-t border-default p-5"
        >
          <ProviderDataTree :data="responseFromSource['abcd:DataSets']" />
        </div>
      </details>
    </div>
  </main>

  <main
    v-else
    class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8"
  >
    <GoBackButton />
    <div
      class="grid grid-cols-1 items-start gap-6 lg:grid-cols-2"
    >
      <USkeleton class="h-36 rounded-[20px] lg:col-span-2" />
      <USkeleton class="h-80 rounded-[20px]" />
      <USkeleton class="h-80 rounded-[20px]" />
    </div>
  </main>
</template>
