<script setup lang="ts">
import { useI18n } from "vue-i18n";

defineProps<{
  showHelp: boolean;
}>();

const emit = defineEmits<{
  close: [];
}>();
const { t } = useI18n();

function updateOpen(open: boolean) {
  if (!open) emit("close");
}
</script>

<template>
  <UModal
    :open="showHelp"
    :title="t('searchHelp.title')"
    scrollable
    :ui="{
      overlay: 'z-[3290]',
      content: 'z-[3300] max-w-[960px]',
      title: 'text-2xl font-semibold sm:text-3xl',
      body: 'max-h-[350px] text-lg',
      footer: 'justify-end',
    }"
    @update:open="updateOpen"
  >
    <template #body>
      <div class="mx-auto max-w-3xl">
        <ul class="list-disc space-y-2 pl-6">
          <li>
            {{ t("searchHelp.help1") }} (<NuxtLink
              class="font-bold no-underline hover:opacity-70"
              :to="{ path: 'search', query: { q: '*oa' } }"
              >*</NuxtLink
            >).
          </li>
          <li>
            <!-- The localized copy contains emphasis markup for the operators. -->
            <!-- eslint-disable-next-line vue/no-v-html -->
            <span v-html="t('searchHelp.help2')" />
            <NuxtLink
              class="font-bold no-underline hover:opacity-70"
              :to="{
                path: 'search',
                query: { q: '+bryozoa -germany +tub*' },
              }"
              >+bryozoa -germany +tub*</NuxtLink
            >.
          </li>
          <li>
            {{ t("searchHelp.help4.prepend") }}
            <NuxtLink
              class="font-bold no-underline hover:opacity-70"
              :to="{
                path: 'search',
                query: { q: 'stratigraphy:Burtnieki*' },
              }"
              >stratigraphy:Burtnieki*</NuxtLink
            >
            {{ t("searchHelp.help4.append") }}
          </li>
        </ul>
      </div>
    </template>

    <template #footer>
      <UButton
        label="OK"
        color="primary"
        variant="ghost"
        size="lg"
        @click="emit('close')"
      />
    </template>
  </UModal>
</template>
