<script setup lang="ts">
import { watch } from "vue";
import { useRoute } from "#imports";
import { useToggle } from "@/composables/useToggle";
import AppBar from "./app_header/AppBar.vue";
import NavigationDrawer from "./app_header/NavigationDrawer.vue";

const route = useRoute();
const { isOpen: drawer, toggle, close } = useToggle();
watch(() => route.path, close);
</script>

<template>
  <AppBar @toggle:navigation-drawer="toggle" />
  <NavigationDrawer v-model:drawer="drawer" />
</template>
