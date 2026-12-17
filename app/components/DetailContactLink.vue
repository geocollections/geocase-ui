<script setup lang="ts">
defineProps<{
  href: string;
  icon: string;
  text: string;
  external?: boolean;
}>();
</script>

<template>
  <a
    :href="href"
    :target="external ? '_blank' : undefined"
    :rel="external ? 'noopener noreferrer' : undefined"
    class="group inline-flex max-w-full items-center gap-3 rounded-lg font-medium leading-normal text-highlighted no-underline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-primary"
  >
    <span
      class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary group-hover:bg-primary/20"
    >
      <UIcon :name="icon" class="size-5" aria-hidden="true" />
    </span>
    <span
      class="min-w-0 underline decoration-current/40 underline-offset-3 wrap-anywhere group-hover:decoration-current"
    >
      {{ text }}
    </span>
  </a>
</template>
