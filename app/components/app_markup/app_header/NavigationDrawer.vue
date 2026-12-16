<script setup lang="ts">
import AppLogo from "@/components/AppLogo.vue";
import { useRoute } from "#imports";
import { useI18n } from "vue-i18n";
import { useSettingsStore } from "@/stores/settings";
import {
  navigationVisibility,
  useAppNavigation,
} from "@/composables/useAppNavigation";

const drawer = defineModel<boolean>("drawer", { required: true });
const route = useRoute();
const settings = useSettingsStore();
const { t } = useI18n();
const { localePath } = useAppNavigation();
const icons: Record<string, string> = {
  "/": "i-lucide-house",
  "/search": "i-lucide-search",
  "/about": "i-lucide-info",
  "/access": "i-lucide-database",
  "/tutorial": "i-lucide-book-open",
  "/efg": "i-lucide-globe",
  "/partners_and_providers": "i-lucide-handshake",
  "/help": "i-lucide-circle-help",
  "/links": "i-lucide-link",
  "/dataset": "i-lucide-database",
};
function isActive(path: string) {
  return route.path.replace(/\/$/, "") === localePath(path).replace(/\/$/, "");
}
</script>

<template>
  <USlideover
    v-model:open="drawer"
    :title="t('header.menu')"
    :ui="{
      overlay: 'z-[3290] bg-home-hero/55 backdrop-blur-sm',
      content:
        'z-[3300] w-full max-w-sm bg-home-surface text-home-ink ring-0 shadow-2xl',
      header:
        'relative min-h-36 items-center border-home-accent/20 bg-home-hero px-7 py-8',
      title: 'text-2xl font-semibold tracking-tight text-white',
      close: 'top-5 right-5 shrink-0 rounded-lg bg-transparent font-semibold text-home-hero-muted no-underline transition-colors hover:bg-home-accent/10 hover:text-home-accent active:bg-home-accent/20 data-[state=open]:bg-home-accent/10 data-[state=open]:text-home-accent focus-visible:bg-home-accent/10 focus-visible:text-home-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-accent',
      body: 'p-4 sm:p-5',
    }"
  >
    <template #title>
      <span class="mb-2 block"><AppLogo /></span>
      {{ t("header.menu") }}
    </template>
    <template #body>
      <nav :aria-label="t('a11y.siteNavigation')" class="flex flex-col gap-1.5">
        <NuxtLink
          v-for="item in settings.routes"
          :key="item.name"
          :to="localePath(item.to)"
          :aria-current="isActive(item.to) ? 'page' : undefined"
          class="group flex min-h-14 items-center gap-4 rounded-xl px-4 py-3 text-base font-bold no-underline hover:no-underline transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-focus"
          :class="[
            navigationVisibility[item.to]?.drawer,
            isActive(item.to)
              ? 'bg-home-hero text-home-accent'
              : 'text-home-ink hover:bg-home-hover hover:text-home-link',
          ]"
          @click="drawer = false"
        >
          <span
            class="flex size-9 shrink-0 items-center justify-center rounded-lg"
            :class="
              isActive(item.to)
                ? 'bg-home-accent/15'
                : 'bg-home-ink/5 text-home-muted'
            "
          >
            <UIcon
              :name="icons[item.to] || 'i-lucide-arrow-up-right'"
              class="size-5"
              aria-hidden="true"
            />
          </span>
          <span class="flex-1">{{ item.text }}</span>
          <UIcon
            name="i-lucide-arrow-right"
            class="size-4 shrink-0 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
            :class="isActive(item.to) ? 'opacity-100' : 'opacity-40'"
            aria-hidden="true"
          />
        </NuxtLink>
      </nav>
      <img
        src="https://files.geocollections.info/img/geocase/front_page/geocase_landing2.jpg"
        alt=""
        aria-hidden="true"
        class="mt-5 aspect-[2.88/1] w-full rounded-xl object-cover"
      />
    </template>
  </USlideover>
</template>
