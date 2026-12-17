<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

const props = defineProps({
  images: { type: Array, required: true },
  overflowY: { type: Boolean, default: true },
  overflowX: { type: Boolean, default: false },
  dialog: { type: Boolean, default: false },
  currentIndex: { type: Number, default: 0 },
});

const { localePath } = useAppNavigation();
const { t } = useI18n();

const emit = defineEmits(["close:dialog", "update:index"]);
let galleryTrigger = null;
function restoreGalleryFocus(event) {
  event.preventDefault();
  if (galleryTrigger?.isConnected) galleryTrigger.focus();
}
const showGallery = ref(true);
const previewColumns = ref(2);

const currentImage = computed(() => props.images[props.currentIndex]);
const imageLicence = computed(() => {
  const image = currentImage.value;
  const value = image?.image_license || image?.image_licence;
  return (
    Array.isArray(value)
      ? value.filter(Boolean).join(" · ")
      : String(value ?? "")
  ).trim();
});
const metadataGroups = computed(() => {
  const image = currentImage.value;
  if (!image) return [];
  const groups = [
    {
      title: "imageDetails",
      fields: ["image_author", "image_date"],
    },
    {
      title: "specimenDetails",
      fields: [
        "unitid",
        "recordbasis",
        "collectioncode",
        "datasetowner",
        "geocase_id",
      ],
    },
    {
      title: "collectionContext",
      fields: [
        "country",
        "locality",
        "area_name",
        "collectorname",
        "stratigraphy",
        "stratigraphytext",
      ],
    },
  ];
  return groups
    .map((group) => ({
      title: t(`imageGallery.${group.title}`),
      fields: group.fields.flatMap((key) => {
        const value = image[key];
        const text = (
          Array.isArray(value)
            ? value
                .filter((item) => item != null && String(item).trim())
                .join(" · ")
            : String(value ?? "")
        ).trim();
        return text
          ? [{ key, label: t(`search.table.${key}`), value: text }]
          : [];
      }),
    }))
    .filter((group) => group.fields.length);
});
const summaryKeys = new Set(["locality", "country", "image_author"]);
const summaryFields = computed(() => [
  ...metadataGroups.value
    .flatMap((group) => group.fields)
    .filter((field) => summaryKeys.has(field.key)),
  ...(imageLicence.value
    ? [
        {
          key: "image_license",
          label: t("imageGallery.licence"),
          value: imageLicence.value,
        },
      ]
    : []),
]);
const additionalGroups = computed(() =>
  metadataGroups.value
    .map((group) => ({
      ...group,
      fields: group.fields.filter(
        (field) => !summaryKeys.has(field.key) && field.key !== "unitid",
      ),
    }))
    .filter((group) => group.fields.length),
);

function externalUrl(value) {
  if (typeof value !== "string") return undefined;
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}
const sourceRecordUrl = computed(
  () =>
    externalUrl(currentImage.value?.relatedResource) ||
    externalUrl(currentImage.value?.recordURI),
);

useHead(() => ({
  htmlAttrs: {
    class: props.dialog ? "overflow-hidden" : undefined,
  },
}));

function showPrevious() {
  const previousIndex =
    props.currentIndex > 0 ? props.currentIndex - 1 : props.images.length - 1;
  emit("update:index", previousIndex);
}

function showNext() {
  const nextIndex =
    props.currentIndex < props.images.length - 1 ? props.currentIndex + 1 : 0;
  emit("update:index", nextIndex);
}

function handleKeyup(event) {
  if (event.key === "ArrowRight") showNext();
  if (event.key === "ArrowLeft") showPrevious();
  if (event.key === "Escape") emit("close:dialog");
}

function handleOpenChange(open) {
  if (!open) emit("close:dialog");
}

watch(
  () => props.dialog,
  (open) => {
    if (typeof window === "undefined") return;
    if (open) {
      galleryTrigger = document.activeElement;
      window.addEventListener("keyup", handleKeyup);
    } else window.removeEventListener("keyup", handleKeyup);
  },
  { immediate: true },
);

onBeforeUnmount(() => window.removeEventListener("keyup", handleKeyup));
</script>

<template>
  <UModal
    :open="dialog"
    fullscreen
    :modal="true"
    :overlay="false"
    :dismissible="false"
    :close="false"
    :title="$t('imageGallery.imageGallery')"
    :content="{ onCloseAutoFocus: restoreGalleryFocus }"
    :ui="{
      content: 'inset-x-0 top-16 bottom-0 h-auto max-h-none overflow-hidden rounded-none ring-0',
    }"
    @update:open="handleOpenChange"
  >
    <template #content>
      <div
        class="grid h-full min-h-0 grid-rows-[4rem_minmax(0,1fr)] overflow-hidden"
      >
        <header
          class="border-default bg-default flex min-h-16 items-center border-b px-3 sm:px-5"
        >
          <div
            class="flex w-full items-center justify-between gap-3"
          >
            <div class="flex min-w-0 items-center gap-3">
              <h2
                class="text-highlighted truncate text-lg font-bold"
              >
                {{ $t("imageGallery.imageGallery") }}
              </h2>
              <UBadge v-if="images.length" color="neutral" variant="soft">
                {{ currentIndex + 1 }} / {{ images.length }}
              </UBadge>
            </div>

            <div class="flex shrink-0 items-center gap-1">
              <UTooltip
                :text="
                  $t(
                    showGallery
                      ? 'imageGallery.hideThumbnails'
                      : 'imageGallery.showThumbnails',
                  )
                "
              >
                <UButton
                  :icon="
                    showGallery
                      ? 'i-lucide-panel-right-close'
                      : 'i-lucide-images'
                  "
                  color="neutral"
                  variant="ghost"
                  :aria-label="
                    $t(
                      showGallery
                        ? 'imageGallery.hideThumbnails'
                        : 'imageGallery.showThumbnails',
                    )
                  "
                  @click="showGallery = !showGallery"
                />
              </UTooltip>
              <UTooltip :text="$t('imageGallery.closeGallery')">
                <UButton
                  icon="i-lucide-x"
                  color="neutral"
                  variant="ghost"
                  :aria-label="$t('imageGallery.closeGallery')"
                  @click="emit('close:dialog')"
                />
              </UTooltip>
            </div>
          </div>
        </header>

        <div
          class="grid min-h-0 overflow-hidden bg-default"
          :class="
            showGallery
              ? 'grid-cols-[minmax(0,1fr)_7rem] sm:grid-cols-[minmax(0,1fr)_14rem] xl:grid-cols-[minmax(0,1fr)_18rem]'
              : 'grid-cols-1'
          "
        >
          <main
            class="flex min-h-0 min-w-0 overflow-hidden flex-col"
          >
            <nav
              v-if="currentImage"
              :aria-label="$t('imageGallery.imageActions')"
              class="flex shrink-0 flex-wrap items-center gap-2 border-b border-default bg-default px-3 py-2 sm:px-6"
            >
              <UButton
                v-if="currentImage.geocase_id"
                :to="
                  localePath(
                    `/specimen/${encodeURIComponent(currentImage.geocase_id)}`,
                  )
                "
                color="neutral"
                variant="soft"
                icon="i-lucide-microscope"
                size="sm"
                >{{ $t("imageGallery.goToSpecimenView") }}</UButton
              >
              <UButton
                v-if="externalUrl(currentImage.originalImage)"
                :href="externalUrl(currentImage.originalImage)"
                target="_blank"
                rel="noopener noreferrer"
                color="neutral"
                variant="outline"
                trailing-icon="i-lucide-external-link"
                size="sm"
                >{{ $t("imageGallery.linkToImage") }}</UButton
              >
              <UButton
                v-if="sourceRecordUrl"
                :href="sourceRecordUrl"
                target="_blank"
                rel="noopener noreferrer"
                color="neutral"
                variant="ghost"
                trailing-icon="i-lucide-external-link"
                size="sm"
                >{{ $t("imageGallery.sourceRecord") }}</UButton
              >
            </nav>
            <div
              class="bg-muted/40 relative flex min-h-0 flex-1 items-center justify-center overflow-hidden p-3 sm:p-6"
            >
              <ZoomableImage
                v-if="currentImage"
                :key="currentImage.originalImage"
                :src="currentImage.originalImage"
                :fallback-src="currentImage.thumbnailImage"
                :alt="currentImage.altText"
              />

              <UTooltip :text="$t('imageGallery.previousImage')">
                <UButton
                  color="neutral"
                  variant="ghost"
                  size="xl"
                  class="bg-default/95 text-highlighted ring-default absolute left-3 top-1/2 -translate-y-1/2 rounded-full shadow-xl ring-1 backdrop-blur-sm hover:bg-muted"
                  :aria-label="$t('imageGallery.previousImage')"
                  @click="showPrevious"
                >
                  <UIcon name="i-lucide-chevron-left" class="size-7" />
                </UButton>
              </UTooltip>

              <UTooltip :text="$t('imageGallery.nextImage')">
                <UButton
                  color="neutral"
                  variant="ghost"
                  size="xl"
                  class="bg-default/95 text-highlighted ring-default absolute right-3 top-1/2 -translate-y-1/2 rounded-full shadow-xl ring-1 backdrop-blur-sm hover:bg-muted"
                  :aria-label="$t('imageGallery.nextImage')"
                  @click="showNext"
                >
                  <UIcon name="i-lucide-chevron-right" class="size-7" />
                </UButton>
              </UTooltip>
            </div>

            <section
              v-if="currentImage"
              :aria-label="$t('imageGallery.imageInformation')"
              class="max-h-[40%] shrink-0 overflow-y-auto overscroll-contain border-t border-default bg-default px-4 py-2 sm:px-6"
              tabindex="0"
            >
              <div
                class="flex flex-wrap items-baseline gap-x-3 gap-y-1"
              >
                <h3
                  class="break-words text-sm font-bold text-highlighted"
                >
                  {{
                    currentImage.fullscientificname ||
                    currentImage.unitid ||
                    $t("imageGallery.imageInformation")
                  }}
                </h3>
                <span
                  v-if="currentImage.fullscientificname && currentImage.unitid"
                  class="break-all text-sm text-muted"
                  >{{ currentImage.unitid }}</span
                >
              </div>
              <dl
                class="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted"
              >
                <div
                  v-for="field in summaryFields"
                  :key="field.key"
                  class="flex min-w-0 gap-1"
                >
                  <dt>{{ field.label }}:</dt>
                  <dd
                    class="break-words text-toned [overflow-wrap:anywhere]"
                  >
                    {{ field.value }}
                  </dd>
                </div>
              </dl>
              <details
                v-if="additionalGroups.length"
                :key="currentImage.originalImage"
                class="mt-2"
              >
                <summary
                  class="w-fit cursor-pointer text-xs font-medium text-primary focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  {{ $t("imageGallery.moreInformation") }}
                </summary>
                <div
                  class="mt-3 grid gap-5 md:grid-cols-2 xl:grid-cols-3"
                >
                  <div
                    v-for="group in additionalGroups"
                    :key="group.title"
                    class="min-w-0"
                  >
                    <h4
                      class="mb-3 text-xs font-bold tracking-wide text-muted uppercase"
                    >
                      {{ group.title }}
                    </h4>
                    <dl class="grid gap-3">
                      <div
                        v-for="field in group.fields"
                        :key="field.key"
                        class="min-w-0"
                      >
                        <dt class="text-xs text-muted">
                          {{ field.label }}
                        </dt>
                        <dd
                          class="mt-0.5 break-words whitespace-pre-line text-sm font-medium text-highlighted [overflow-wrap:anywhere]"
                        >
                          {{ field.value }}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>
              </details>
            </section>
          </main>

          <aside
            v-if="showGallery"
            class="border-default bg-muted/30 flex min-h-0 flex-col border-l p-2 sm:p-3"
            :aria-label="$t('imageGallery.thumbnails')"
          >
            <USelect
              v-model="previewColumns"
              name="gallery-preview-columns"
              :items="[1, 2, 3]"
              icon="i-lucide-grid-2x2"
              color="neutral"
              size="sm"
              class="mb-2 w-full shrink-0"
              :aria-label="$t('imageGallery.previewsPerRow')"
              :ui="{ content: 'z-[4000]' }"
            />

            <UScrollArea
              orientation="vertical"
              shadow
              class="border-default bg-default min-h-0 flex-1 rounded-xl border shadow-sm"
              :ui="{
                viewport: 'p-2',
                root: [
                  '[scrollbar-gutter:stable] [scrollbar-width:thin] [scrollbar-color:var(--ui-border-accented)_transparent]',
                  '[&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-transparent',
                  '[&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:border-2 [&::-webkit-scrollbar-thumb]:border-(--ui-bg) [&::-webkit-scrollbar-thumb]:bg-(--ui-border-accented) [&::-webkit-scrollbar-thumb:hover]:bg-(--ui-text-muted)',
                ],
              }"
            >
              <div
                class="grid gap-2"
                :class="{
                  'grid-cols-1': previewColumns === 1,
                  'grid-cols-2': previewColumns === 2,
                  'grid-cols-3': previewColumns === 3,
                }"
              >
                <UButton
                  v-for="(image, index) in images"
                  :key="`${image.originalImage}-${index}`"
                  color="neutral"
                  variant="ghost"
                  class="aspect-square h-auto w-full overflow-hidden rounded-lg p-0 transition duration-150 hover:-translate-y-0.5 hover:shadow-md"
                  :class="{
                    'ring-primary ring-2 ring-offset-2':
                      currentIndex === index,
                  }"
                  :aria-label="
                    image.altText || `${index + 1} / ${images.length}`
                  "
                  :aria-current="currentIndex === index ? 'true' : undefined"
                  @click="emit('update:index', index)"
                >
                  <ImageWrapper
                    :contain="false"
                    max-height="100%"
                    width="100%"
                    :image-src="image.thumbnailImage"
                    :alt-text="image.altText"
                  />
                </UButton>
              </div>
            </UScrollArea>
          </aside>
        </div>
      </div>
    </template>
  </UModal>
</template>
