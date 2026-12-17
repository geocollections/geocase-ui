<template>
  <v-app class="font-sans! antialiased">
    <a href="#main-content" class="skip-link fixed top-2 left-2 z-10000 translate-y-[-200%] rounded-lg border-2 border-home-focus bg-white px-4 py-3 text-geocase-900 focus:translate-y-0" @click.prevent="skipToContent">{{
      $t("a11y.skipToContent")
    }}</a>
    <AppHeader />
    <main
      class="flex flex-1"
      :class="{
        'pt-16': route.name !== 'FrontPage',
      }"
    >
      <SearchDrawer
        v-if="route.name === 'Search'"
        v-model:drawer="searchDrawer"
        :is-desktop="isDesktop"
      />
      <div id="main-content" tabindex="-1" class="min-w-0 flex-1 scroll-mt-20">
        <LandingImage v-if="route.name === 'FrontPage'" /><slot />
      </div>
    </main>
    <CookieLaw v-if="cookie.cookieLaw" @accept="cookie.closeCookieLaw()" />
    <AppFooter />
  </v-app>
</template>
<script setup>
import { useCookieStore } from "@/stores/cookie";
import { useFrontpageStore } from "@/stores/frontpage";
import { useSearchStore } from "@/stores/search";
import { useSettingsStore } from "@/stores/settings";
import { useDesktopLayout } from "@/composables/useDesktopLayout";
import SearchDrawer from "@/components/app_markup/app_header/SearchDrawer.vue";
import AppHeader from "@/components/app_markup/AppHeader.vue";
import AppFooter from "@/components/app_markup/AppFooter.vue";
import LandingImage from "@/components/app_markup/app_header/LandingImage.vue";
import CookieLaw from "@/components/CookieLaw.vue";
function skipToContent() {
  const content = document.getElementById("main-content");
  content?.focus();
  content?.scrollIntoView({ block: "start" });
}
const route = useRoute();
const { isDesktop } = useDesktopLayout();
const searchDrawer = ref(false);
watch(isDesktop, (desktop) => {
  searchDrawer.value = desktop;
});
watch(
  () => route.path,
  () => {
    if (!isDesktop.value) {
      searchDrawer.value = false;
    }
  },
);
provide("openSearchDrawer", async () => {
  searchDrawer.value = true;
  await nextTick();
  document.querySelector("#search-filters-panel input")?.focus();
});

const cookie = useCookieStore();
const settings = useSettingsStore();
const { $toast } = useNuxtApp();
watch(
  () => settings.error,
  (value) => {
    if (value) {
      $toast.error(settings.errorMessage, "Error", { position: "topCenter" });
      settings.updateErrorState(false);
    }
  },
);
watch(
  () => settings.info,
  (value) => {
    if (value) {
      $toast.info(settings.infoMessage, "Info", { position: "topCenter" });
      settings.updateInfoState(false);
    }
  },
);
onMounted(() => {
  useFrontpageStore().getStats();
  useSearchStore().getAllFieldNames();
});
</script>
