<script setup lang="ts">
import { LngLatBounds, Map, NavigationControl, Popup, setWorkerUrl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { useI18n } from "vue-i18n";
import { buildInstitutionPopupContent, getInstitutionMarkerCoordinates } from "@/utils/institutionMap";

const { localePath } = useAppNavigation();
const { t } = useI18n();

const props = defineProps<{
  institutions: readonly {
    id: string;
    name: string;
    url: string;
    coordinates: readonly [number, number];
  }[];
}>();

const container = ref<HTMLElement | null>(null);
let map: Map | undefined;
let resizeObserver: ResizeObserver | undefined;
const markerMap = new globalThis.Map<string, HTMLButtonElement>();

const syncMarkerState = (markerElement: HTMLButtonElement, active: boolean) => {
  markerElement.classList.toggle("is-active", active);

};

onMounted(() => {
  if (!container.value) return;
  setWorkerUrl(workerUrl);
  map = new Map({
    container: container.value,
    style: {
      version: 8,
      sources: {
        openstreetmap: {
          type: "raster",
          tiles: ["https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}"],
          tileSize: 256,
          attribution: 'Tiles &copy; <a href="https://www.esri.com/">Esri</a>, HERE, Garmin, (c) <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, and the GIS user community',
        },
      },
      layers: [{ id: "openstreetmap", type: "raster", source: "openstreetmap" }],
    },
    center: [10, 53],
    zoom: 3,
    minZoom: 2,
  });
  map.addControl(new NavigationControl({ showCompass: false }), "top-right");

  const bounds = new LngLatBounds();
  const positionedInstitutions = getInstitutionMarkerCoordinates(props.institutions);
  const popup = new Popup({
    offset: [0, -12],
    closeOnClick: true,
    maxWidth: "300px",
    className: [
      "z-2 popup-panel:rounded-2xl! popup-panel:border popup-panel:border-home-border popup-panel:bg-home-surface!",
      "popup-panel:pt-6! popup-panel:pr-14! popup-panel:pb-5! popup-panel:pl-5! popup-panel:text-home-ink popup-panel:shadow-xl! popup-panel:shadow-home-ink/20 popup-panel:[font:inherit]",
      "popup-close:absolute popup-close:top-2! popup-close:right-2! popup-close:grid popup-close:size-9 popup-close:place-items-center popup-close:rounded-full! popup-close:border! popup-close:border-home-border! popup-close:bg-home-hover! popup-close:p-0",
      "popup-close:cursor-pointer popup-close:text-[28px] popup-close:leading-none popup-close:font-semibold popup-close:text-home-link popup-close:hover:border-home-link! popup-close:hover:bg-home-border! popup-close:focus-visible:outline-3 popup-close:focus-visible:outline-offset-3 popup-close:focus-visible:outline-home-link",
      "[&:is(.maplibregl-popup-anchor-top,.maplibregl-popup-anchor-top-left,.maplibregl-popup-anchor-top-right)_.maplibregl-popup-tip]:border-b-home-surface!",
      "[&:is(.maplibregl-popup-anchor-bottom,.maplibregl-popup-anchor-bottom-left,.maplibregl-popup-anchor-bottom-right)_.maplibregl-popup-tip]:border-t-home-surface!",
      "[&.maplibregl-popup-anchor-left_.maplibregl-popup-tip]:border-r-home-surface!",
      "[&.maplibregl-popup-anchor-right_.maplibregl-popup-tip]:border-l-home-surface!",
    ].join(" "),
  });
  popup.on("close", () => {
    for (const markerElement of markerMap.values()) {
      syncMarkerState(markerElement, false);
    }
  });

  const updateMarkerPositions = () => {
    if (!container.value || !map) return;

    for (const institution of positionedInstitutions) {
      const markerElement = markerMap.get(institution.id) ?? container.value.querySelector<HTMLButtonElement>(`button[data-institution-id="${institution.id}"]`);
      if (!markerElement) continue;

      if (!markerMap.has(institution.id)) markerMap.set(institution.id, markerElement);

      const point = map.project(institution.markerCoordinates as [number, number]);
      markerElement.style.left = `${point.x}px`;
      markerElement.style.top = `${point.y}px`;

    }
  };

  for (const institution of positionedInstitutions) {
    const coordinates: [number, number] = [...institution.markerCoordinates];
    bounds.extend(coordinates);

    const markerElement = document.createElement("button");
    markerElement.type = "button";
    markerElement.tabIndex = 0;
    markerElement.dataset.institutionId = institution.id;
    markerElement.setAttribute("role", "button");
    markerElement.setAttribute("aria-label", institution.name);
    markerElement.setAttribute("title", institution.name);
    markerElement.className = "institution-marker absolute left-0 top-0 pointer-events-auto block size-[18px] z-1 -translate-x-1/2 -translate-y-full -rotate-45 rounded-[50%_50%_50%_0] border-2 border-home-surface/90 bg-linear-to-br from-home-muted to-home-ink p-0 overflow-visible shadow-lg shadow-home-ink/20 ring-1 ring-home-surface/60 cursor-pointer transition-all duration-150 ease-in-out hover:ring-2 hover:ring-home-surface/90 hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-link [&.is-active]:size-[22px] [&.is-active]:z-3 [&.is-active]:scale-[1.14] [&.is-active]:from-home-accent [&.is-active]:to-geocase [&.is-active]:ring-3 [&.is-active]:ring-home-surface/90 [&.is-active]:shadow-xl [&.is-active]:shadow-home-focus/30";

    const markerDot = document.createElement("span");
    markerDot.className = "absolute inset-1 block rounded-full bg-home-surface/90 rotate-45";
    markerElement.appendChild(markerDot);
    markerMap.set(institution.id, markerElement);

    const { popupContent, link } = buildInstitutionPopupContent({
      institution,
      localePath,
      detailLabel: t("partnersPage.viewDetails"),
    });

    const openPopup = (event?: Event) => {
      event?.preventDefault();
      event?.stopPropagation();
      for (const [markerId, markerElement] of markerMap.entries()) {
        syncMarkerState(markerElement, markerId === institution.id);
      }
      if (map) popup.setLngLat(coordinates).setDOMContent(popupContent).addTo(map);
    };

    markerElement.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      event.stopPropagation();
    });
    markerElement.addEventListener("click", openPopup);
    markerElement.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        openPopup(event);
      }
    });
    link.addEventListener("click", (event) => {
      event.stopPropagation();
    });

    container.value.appendChild(markerElement);
  }

  map.on("move", updateMarkerPositions);
  map.on("zoom", updateMarkerPositions);
  map.on("resize", updateMarkerPositions);
  updateMarkerPositions();

  if (!bounds.isEmpty()) map.fitBounds(bounds, { padding: 48, maxZoom: 5, duration: 0 });
  resizeObserver = new ResizeObserver(() => map?.resize());
  resizeObserver.observe(container.value);
});

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  map?.remove();
});
</script>

<template>
  <div
    ref="container"
    class="relative overflow-hidden min-h-80 w-full"
    role="region"
    :aria-label="t('a11y.partnerMap')"
  />
</template>
