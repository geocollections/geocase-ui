<script setup lang="ts">
import AppLogo from "@/components/AppLogo.vue";
import { computed, ref } from "vue";
import { useRoute, useRouter } from "#imports";
import { useI18n } from "vue-i18n";
import {
  navigationVisibility,
  useAppNavigation,
} from "@/composables/useAppNavigation";

const emit = defineEmits<{
  "toggle:navigationDrawer": [];
}>();
const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const { language, localePath, changeLanguage } = useAppNavigation();
const headerButtonClass = [
  "shrink-0 rounded-lg bg-transparent font-semibold text-home-hero-muted no-underline transition-colors",
  "hover:bg-home-accent/10 hover:text-home-accent active:bg-home-accent/20",
  "data-[state=open]:bg-home-accent/10 data-[state=open]:text-home-accent",
  "focus-visible:bg-home-accent/10 focus-visible:text-home-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-accent",
].join(" ");
const quickSearch = ref("");
const links = computed(() => [
  {
    label: t("header.search"),
    to: "/search",
  },
  {
    label: t("header.about"),
    to: "/about",
  },
  {
    label: t("header.access"),
    to: "/access",
  },
  {
    label: t("header.partners"),
    to: "/institution",
  },
  {
    label: t("datasetsPage.title"),
    to: "/dataset",
  },
  {
    label: t("header.help"),
    to: "/help",
  },
]);
const languageNames = {
  en: "English",
  ee: "Eesti",
  de: "Deutsch",
} as const;
const languages = computed(() =>
  (Object.entries(languageNames) as [keyof typeof languageNames, string][]).map(
    ([value, label]) => ({
      label,
      onSelect: () => changeLanguage(value),
    }),
  ),
);
function submitSearch() {
  router.push({
    path: localePath("/search"),
    query: { q: quickSearch.value || undefined, page: 1 },
  });
}
</script>

<template>
  <header
    class="max-lg:[&_:is(button:not([role=checkbox]),[role=combobox],[role=tab])]:min-h-11 max-lg:[&_:is(button:not([role=checkbox]),[role=combobox],[role=tab])]:min-w-11 fixed inset-x-0 top-0 z-2020 h-16 border-b border-home-accent/20 bg-home-hero text-home-hero-muted shadow-header-home"
  >
    <nav
      :aria-label="t('a11y.mainNavigation')"
      class="flex h-full items-center gap-1 px-3 sm:gap-2 sm:px-5"
    >
      <NuxtLink
        :to="localePath('/')"
        :title="t('header.titleTooltip')"
        aria-label="GeoCASe"
        class="mr-1 flex shrink-0 items-center gap-2 rounded-lg whitespace-nowrap no-underline transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-home-accent sm:mr-3"
      >
        <AppLogo />
      </NuxtLink>
      <UButton
        v-for="link in links"
        :key="link.to"
        :to="localePath(link.to)"
        :label="link.label"
        color="neutral"
        variant="ghost"
        :class="[headerButtonClass, navigationVisibility[link.to]?.header]"
      />
      <div class="flex-1" />
      <form
        v-if="route.name !== 'FrontPage' && route.name !== 'Search'"
        class="hidden w-52 shrink min-[960px]:block"
        @submit.prevent="submitSearch"
      >
        <UInput
          v-model="quickSearch"
          name="quick-search"
          :placeholder="t('frontPage.quickSearch')"
          :aria-label="t('frontPage.quickSearch')"
          icon="i-lucide-search"
          class="w-full"
        />
      </form>
      <UDropdownMenu :items="languages" :ui="{ content: 'z-[3300]' }">
        <UButton
          :aria-label="t('header.language')"
          :title="languageNames[language]"
          color="neutral"
          variant="ghost"
          :class="headerButtonClass"
          class="px-2.5"
        >
          {{ languageNames[language] }}
        </UButton>
      </UDropdownMenu>
      <UTooltip :text="t('header.menu')" :ui="{ content: 'z-[3400]' }">
        <UButton
          icon="i-lucide-menu"
          color="neutral"
          variant="ghost"
          :class="headerButtonClass"
          class="gap-2 px-3"
          :aria-label="t('header.menu')"
          @click="emit('toggle:navigationDrawer')"
        >
          <span class="hidden min-[600px]:inline">{{
            t("header.menu")
          }}</span>
        </UButton>
      </UTooltip>
    </nav>
  </header>
</template>
