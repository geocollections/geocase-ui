<template>
  <v-menu transition="slide-y-transition" offset="8" z-index="2101">
    <template v-slot:activator="{ props }">
      <v-btn
        aria-label="select language"
        variant="text"
        size="x-small"
        v-bind="props"
      >
        <img :src="flagUrl(language)" alt="" class="size-7 rounded-full object-cover" />
      </v-btn>
    </template>

    <v-list color="primary" theme="dark" density="compact">
      <v-list-item
        v-for="item in languages"
        :key="item.text"
        @click="changeLang(item.value)"
      >
        <v-list-item-title class="d-flex">
          <img :src="flagUrl(item.value)" alt="" class="mr-2 size-7 rounded-full object-cover" />
          <div class="align-self-center font-weight-bold">{{ item.text }}</div>
        </v-list-item-title>
      </v-list-item>
    </v-list>
  </v-menu>
</template>

<script>
import { useSettingsStore } from "@/stores/settings";

import { mapActions, mapState } from "pinia";
import toastMixin from "@/mixins/toastMixin";

export default {
  name: "LangButtons",

  mixins: [toastMixin],

  data: () => ({
    languages: [
      { value: "en", text: "ENG" },
      { value: "ee", text: "EST" },
      { value: "de", text: "GER" },
    ],
  }),

  computed: {
    ...mapState(useSettingsStore, ["language"]),
  },

  mounted() {
    if (this.language !== this.$i18n.locale)
      this.updateLanguage(this.$i18n.locale);
  },

  methods: {
    ...mapActions(useSettingsStore, ["updateLanguage"]),

    flagUrl(lang) {
      return "https://files.geocollections.info/img/geocase/flags/" + lang + ".svg";
    },

    changeLang(newLang) {
      if (this.language === newLang) return;
      this.$i18n.locale = newLang;
      this.updateLanguage(newLang);
      this.$router.replace({
        name: this.$route.name,
        params: {
          ...this.$route.params,
          locale: newLang === "en" ? "" : newLang,
        },
        query: { ...this.$route.query },
      });
      this.toastInfo({ text: this.$t("messages.languageChange") });
    },
  },
};
</script>
