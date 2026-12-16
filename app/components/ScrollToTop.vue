<template>
  <v-fab-transition class="ScrollToTop">
    <v-btn
      v-scroll="onScroll"
      v-show="showFab"
      icon
      fixed
      bottom
      right
      color="primary"
      theme="dark"
      @click="toTop"
      class="fixed bottom-6 right-6 z-51600"
    >
      <v-icon size="large">fa:fas fa-angle-up</v-icon>
    </v-btn>
  </v-fab-transition>
</template>

<script>
export default {
  name: "ScrollToTop",

  data: () => ({
    showFab: false,
  }),

  methods: {
    onScroll(event) {
      if (typeof window === "undefined") return;
      const top = window.pageYOffset || event.target.scrollTop || 0;

      this.showFab = top > 300;
    },

    toTop() {
      window.scrollTo({
        top: 0,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
      });
    },
  },
};
</script>
