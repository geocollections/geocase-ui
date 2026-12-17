<script setup>
import { computed, reactive } from "vue";
import { useI18n } from "vue-i18n";
import { useSearchStore } from "@/stores/search";
import SearchEmptyState from "@/components/search/SearchEmptyState.vue";
import ImageWrapper from "@/components/image/ImageWrapper.vue";
import ImageOverflow from "@/components/image/ImageOverflow.vue";

const props = defineProps({
  responseResults: {
    type: Array,
    required: true,
  },
  responseResultsCount: {
    type: Number,
    required: true,
  },
});

const { t } = useI18n();
const searchStore = useSearchStore();
const gallery = reactive({ open: false, currentIndex: 0 });

const searchResultImages = computed(() => {
  if (props.responseResultsCount <= 0) return [];

  return props.responseResults
    .filter((result) => Array.isArray(result.images))
    .flatMap((result) =>
      result.images.map((image) => ({
        ...result,
        thumbnailImage: image
          ? `https://geocase.eu/thumbnails/${encodeURIComponent(image)}`
          : "",
        originalImage: image,
        altText: [
          "recordbasis",
          "fullscientificname",
          "locality",
          "datasetowner",
        ]
          .filter((field) => result[field])
          .map((field) => `${t(`search.table.${field}`)}: ${result[field]}`)
          .join(", "),
      })),
    );
});

function openDialogUsingImage(image) {
  gallery.currentIndex = Math.max(
    searchResultImages.value.findIndex((item) => item.originalImage === image),
    0,
  );
  gallery.open = true;
}

defineExpose({ openDialogUsingImage });
</script>

<template>
  <section
    class="relative min-h-32"
    :aria-busy="searchStore.isLoading"
    aria-live="polite"
  >
    <UProgress
      v-if="searchStore.isLoading"
      color="primary"
      size="xs"
      animation="carousel"
      class="absolute inset-x-0 top-0 z-10"
    />

    <div
      v-if="searchResultImages.length"
      class="grid grid-cols-2 gap-3 p-3 sm:grid-cols-3 sm:p-4 md:grid-cols-4 lg:grid-cols-6"
    >
      <UTooltip
        v-for="(image, index) in searchResultImages"
        :key="`${image.originalImage}-${index}`"
        :content="{ side: 'bottom' }"
        :ui="{ content: 'z-[2100] max-w-72' }"
      >
        <UButton
          color="neutral"
          variant="ghost"
          class="bg-muted/30 ring-default group aspect-square h-auto w-full overflow-hidden rounded-xl p-0 ring-1 transition duration-200 hover:-translate-y-0.5 hover:bg-muted hover:shadow-lg focus-visible:ring-2 focus-visible:ring-primary motion-reduce:transform-none motion-reduce:transition-none"
          :aria-label="`${t('search.openGallery')}: ${image.unitid || image.id}`"
          @click="
            gallery.currentIndex = index;
            gallery.open = true;
          "
        >
          <ImageWrapper
            v-if="image.thumbnailImage"
            :image-src="image.thumbnailImage"
            :alt-text="image.altText"
            :contain="false"
            max-height="100%"
            width="100%"
            class="h-full w-full transition duration-300 group-hover:scale-[1.03] motion-reduce:transform-none motion-reduce:transition-none"
          />

          <span
            v-else
            class="text-dimmed flex h-full w-full items-center justify-center"
          >
            <UIcon name="i-lucide-image-off" class="size-16" />
          </span>
        </UButton>

        <template #content>
          <dl
            class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 gap-y-1"
          >
            <dt class="font-bold">ID:</dt>
            <dd class="min-w-0 break-words">{{ image.id }}</dd>

            <template v-if="image.collectioncode">
              <dt class="font-bold">
                {{ t("search.table.collectioncode") }}:
              </dt>
              <dd class="min-w-0 break-words">
                {{ image.collectioncode }}
              </dd>
            </template>

            <template v-if="image.unitid">
              <dt class="font-bold">{{ t("search.table.unitid") }}:</dt>
              <dd class="min-w-0 break-words">{{ image.unitid }}</dd>
            </template>

            <template v-if="image.fullscientificname">
              <dt class="font-bold">
                {{ t("search.table.fullscientificname") }}:
              </dt>
              <dd class="min-w-0 break-words">
                {{ image.fullscientificname }}
              </dd>
            </template>

            <template v-if="image.country">
              <dt class="font-bold">{{ t("search.table.country") }}:</dt>
              <dd class="min-w-0 break-words">{{ image.country }}</dd>
            </template>

            <template v-if="image.locality">
              <dt class="font-bold">{{ t("search.table.locality") }}:</dt>
              <dd class="min-w-0 break-words">{{ image.locality }}</dd>
            </template>

            <template v-if="image.stratigraphy">
              <dt class="font-bold">
                {{ t("search.table.stratigraphy") }}:
              </dt>
              <dd class="min-w-0 break-words">
                {{ image.stratigraphy }}
              </dd>
            </template>
          </dl>
        </template>
      </UTooltip>
    </div>

    <div
      v-else-if="!searchStore.isLoading"
      class="mx-auto max-w-2xl px-4 py-10"
    >
      <SearchEmptyState images />
    </div>

    <ImageOverflow
      v-if="searchResultImages.length"
      :images="searchResultImages"
      :dialog="gallery.open"
      :current-index="gallery.currentIndex"
      @close:dialog="gallery.open = false"
      @update:index="gallery.currentIndex = $event"
    />
  </section>
</template>
