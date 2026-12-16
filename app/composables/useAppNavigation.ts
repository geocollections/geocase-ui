import { computed } from "vue";
import { useRoute, useRouter } from "#imports";
import i18n from "@/i18n";
import { useSettingsStore } from "@/stores/settings";

export const navigationVisibility: Record<
  string,
  { header: string; drawer: string }
> = {
  "/": { header: "", drawer: "" },
  "/search": {
    header: "hidden min-[600px]:inline-flex",
    drawer: "min-[600px]:hidden",
  },
  "/help": {
    header: "hidden min-[900px]:inline-flex",
    drawer: "min-[900px]:hidden",
  },
  "/about": {
    header: "hidden min-[900px]:inline-flex",
    drawer: "min-[900px]:hidden",
  },
  "/access": {
    header: "hidden min-[900px]:inline-flex",
    drawer: "min-[900px]:hidden",
  },
  "/dataset": {
    header: "hidden min-[1100px]:inline-flex",
    drawer: "min-[1100px]:hidden",
  },
  "/institution": {
    header: "hidden min-[900px]:inline-flex",
    drawer: "min-[900px]:hidden",
  },
};

type Language = "en" | "ee" | "de";

export function useAppNavigation() {
  const route = useRoute();
  const router = useRouter();
  const settings = useSettingsStore();
  const language = computed(() => i18n.locale.value);
  const localePath = (path: string) =>
    language.value === "en"
      ? path
      : `/${language.value}${path === "/" ? "" : path}`;
  async function changeLanguage(value: Language) {
    i18n.locale.value = value;
    settings.updateLanguage(value);
    await router.replace({
      name: route.name!,
      params: { ...route.params, locale: value === "en" ? "" : value },
      query: route.query,
      hash: route.hash,
    });
  }
  return { language, localePath, changeLanguage };
}
