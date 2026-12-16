<script setup>
import { computed, ref, watch } from "vue";

const props = defineProps({
  imageSrc: { type: String, required: true },
  fallbackSrc: { type: String, default: "" },
  maxHeight: { type: String, default: "400" },
  width: { type: String, default: "unset" },
  aspectRatio: { type: String, default: "1" },
  contain: { type: Boolean, default: true },
  backgroundSizeUnset: { type: Boolean, default: false },
  altText: { type: String, default: "" },
});

const isLoading = ref(true);
const hasError = ref(false);
const useFallback = ref(false);

const computedImageSrc = computed(() => {
  const source = useFallback.value ? props.fallbackSrc : props.imageSrc;

  if (source && !source.startsWith("http")) {
    return `https://${source}`;
  }
  return source;
});

const imageProvider = computed(() =>
  computedImageSrc.value.startsWith("https://geocase.eu/thumbnails/")
    ? "none"
    : undefined,
);

const wrapperStyle = computed(() => ({
  maxHeight: normalizeSize(props.maxHeight),
  width: props.width === "unset" ? "100%" : normalizeSize(props.width),
  aspectRatio: props.aspectRatio,
}));

function normalizeSize(value) {
  return /^\d+$/.test(value) ? `${value}px` : value;
}

function handleImageError() {
  if (!useFallback.value && props.fallbackSrc) {
    useFallback.value = true;
    return;
  }

  isLoading.value = false;
  hasError.value = true;
}

watch([() => props.imageSrc, () => props.fallbackSrc], () => {
  useFallback.value = false;
  isLoading.value = true;
  hasError.value = false;
});
</script>

<template>
  <div
    v-if="computedImageSrc"
    class="relative flex min-h-0 min-w-18 max-w-full items-center justify-center overflow-hidden"
    :style="wrapperStyle"
  >
    <USkeleton
      v-if="isLoading && !hasError"
      class="absolute inset-0 h-full w-full rounded-none"
    />
    <NuxtImg
      v-if="!hasError"
      :src="computedImageSrc"
      :provider="imageProvider"
      :alt="altText"
      loading="lazy"
      class="block h-full max-h-full w-full max-w-full transition-opacity duration-200"
      :class="[
        backgroundSizeUnset
          ? 'object-none'
          : contain
            ? 'object-contain'
            : 'object-cover',
        { 'opacity-0': isLoading },
      ]"
      @load="isLoading = false"
      @error="handleImageError"
    />
    <span
      v-else
      class="bg-muted text-muted flex h-full min-h-24 w-full items-center justify-center"
    >
      <UIcon name="i-lucide-image-off" class="size-10" />
    </span>
  </div>
</template>
