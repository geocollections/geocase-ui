<script setup lang="ts">
import type { WatchStopHandle } from "vue";
import { filterKeys } from "@/stores/query";
import * as maplibregl from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import "maplibre-gl/dist/maplibre-gl.css";
import type { FeatureCollection, Point } from "geojson";

import { Geoman } from "@geoman-io/maplibre-geoman-free";
import "@geoman-io/maplibre-geoman-free/dist/maplibre-geoman.css";
import { polygonWkt, readSearchArea } from "#shared/utils/searchQuery";

type Specimen = {
  latitude?: string | number;
  longitude?: string | number;
  recordURI?: string;
  locality?: string;
  fullscientificname?: string;
  geocase_id?: string;
  unitid?: string;
};

type SiteCollection = FeatureCollection<
  Point,
  { records?: Specimen[]; count?: number }
>;

const props = defineProps<{
  mapId: string;
  specimenLocation?: [longitude: number, latitude: number];
}>();

const mapWrapper = ref<HTMLDivElement>();
const active = ref(Boolean(props.specimenLocation));

function deactivateOutside(event: PointerEvent) {
  if (!mapWrapper.value?.contains(event.target as Node)) {
    active.value = false;
  }
}

function activateMap() {
  active.value = true;
  nextTick(() => mapWrapper.value?.querySelector("canvas")?.focus({ preventScroll: true }));
}

const showCountries = defineModel<boolean>("showCountries", { default: false });
const viewControl = shallowRef<HTMLDivElement>();
const baseMaps = [
  { id: "satellite-base", label: "search.layout.satellite" },
  { id: "arcgis-gray", label: "search.layout.arcgisGray" },
  { id: "osm", label: "search.layout.openStreetMap" },
] as const;
const baseMap = ref<(typeof baseMaps)[number]["id"]>("satellite-base");
const mapViews = [
  { countries: false, icon: "i-lucide-hexagon", label: "search.layout.locationView" },
  { countries: true, icon: "i-lucide-flag", label: "search.layout.countryView" },
];

const POINT_ZOOM = 12;
const SEARCH_AREA_SOURCE = "search-area";
const POINT_SOURCE = "sites";
const POINT_ID = "unclustered-point";
const HEX_SOURCE = "hexes";
const HEX_ID = "hex-id";
const COUNTRY_SOURCE = "countries";
const COUNTRY_ID = "countries-id";

const { t, n } = useI18n();
const emit = defineEmits<{ "select-location": [record: Specimen] }>();
const route = useRoute();
const router = useRouter();

const popupView = shallowRef<{
  target: HTMLElement;
  lat: number;
  lon: number;
} | null>(null);

const pointFilters = computed(() =>
  Object.fromEntries(
    Object.entries(route.query).filter(([key]) => filterKeys.has(key)),
  ),
);

const tileRequestBody = computed(() => JSON.stringify(pointFilters.value));

function isDrawing(map: maplibregl.Map & { gm?: Geoman }) {
  return Boolean(map.gm?.getActiveDrawModes().length);
}

// Canvas features cannot receive keyboard focus. Expose the same points as buttons.
const locations = shallowRef<[number, number][]>([]);
let openLocation: (lon: number, lat: number, trigger?: HTMLElement) => void;

function showPointPopup(target: maplibregl.Map, popup: maplibregl.Popup, lon: number, lat: number) {
  const targetDiv = document.createElement("div");
  popup.setLngLat([lon, lat]).setDOMContent(targetDiv).addTo(target);
  popupView.value = {
    target: targetDiv,
    lat,
    lon
  };
  // MapLibre chooses its anchor using the rendered card dimensions.
  nextTick(() => {
    popup.setLngLat([lon, lat]);
  });
}

function areaData(wkt: unknown): FeatureCollection {
  const geometry = readSearchArea(wkt);
  return {
    type: "FeatureCollection",
    features: geometry ? [{ type: "Feature", properties: {}, geometry }] : [],
  };
}

function addDrawingControls(map: maplibregl.Map) {
  map.addSource(SEARCH_AREA_SOURCE, { type: "geojson", data: areaData(route.query.wkt) });
  const outline = map.getSource<maplibregl.GeoJSONSource>(SEARCH_AREA_SOURCE);

  map.addLayer({
    id: `${SEARCH_AREA_SOURCE}-outline`,
    source: SEARCH_AREA_SOURCE,
    type: "line",
    paint: { "line-color": "#fff", "line-width": 3, "line-dasharray": [3, 2] },
  });
  const gm = new Geoman(map, {
    settings: {
      controlsUiEnabledByDefault: false,
      polygonAsPolygon: true,
      polygonSelfIntersection: "reject",
    },
    controls: {
      draw: {
        polygon: { uiEnabled: true },
        rectangle: { uiEnabled: true },
        circle: { uiEnabled: true },
      },
    },
  });
  gm.mapAdapter.on("gm:create", (event) => {
    const { geometry } = event.feature.getGeoJson();
    if (geometry.type !== "Polygon") return;
    const wkt = polygonWkt(geometry);
    router.push({
      path: route.path,
      query: { ...route.query, wkt, page: "1" },
      hash: route.hash,
    });
    gm.disableDraw();
    // The URL-backed outline owns the completed shape.
    void gm.features.delete(event.feature);
  });
  return router.afterEach((to, from, failure) => {
    if (!failure && to.query.wkt !== from.query.wkt) {
      outline?.setData(areaData(to.query.wkt));
    }
  });
}

function addHexLayer(map: maplibregl.Map) {
  map.addSource(HEX_SOURCE, {
    type: "vector",
    maxzoom: POINT_ZOOM - 1,
    tiles: [`${window.location.origin}/map/hex-image?z={z}&x={x}&y={y}`],
  });

  map.addLayer({
    id: HEX_ID,
    type: "fill",
    source: HEX_SOURCE,
    "source-layer": "hexes",
    maxzoom: POINT_ZOOM,
    paint: {
      "fill-opacity": 0.78,
      "fill-color": [
        "interpolate",
        ["linear"],
        ["log10", ["max", 1, ["get", "count"]]],
        0,
        "#eedbf6", // 1
        1,
        "#e3c2ef", // 10
        2,
        "#d6abe6", // 100
        3,
        "#cc9cde", // 1,000
        4,
        "#ac68c5", // 10,000
        5,
        "#843ba2", // 100,000
        6,
        "#602078", // 1,000,000
        7,
        "#400e54", // 10,000,000+
      ],
    },
  });

  const hoverPopup = new maplibregl.Popup({
    closeButton: false,
    closeOnClick: false,
    offset: 8,
  });

  map.on("mousemove", HEX_ID, (event) => {
    const cell = event.features?.[0];
    if (!cell) return;

    map.getCanvas().classList.add("cursor-pointer!");

    const count = Number(cell.properties.count);
    hoverPopup
      .setLngLat(event.lngLat)
      .setText(t("search.layout.countryMapCount", { count: n(count) }, count));

    if (!hoverPopup.isOpen()) hoverPopup.addTo(map);
  });

  map.on("mouseleave", HEX_ID, () => {
    map.getCanvas().classList.remove("cursor-pointer!");
    hoverPopup.remove();
  });

  map.on("click", HEX_ID, (event) => {
    if (isDrawing(map)) {
      return;
    }

    map.easeTo({
      center: event.lngLat,
      zoom: map.getZoom() + 1,
    });
  });
}

function addPointLayer(currentMap: maplibregl.Map) {
  currentMap.addSource(POINT_SOURCE, {
    type: "geojson",
    data: { type: "FeatureCollection", features: [] },
  });

  currentMap.addLayer({
    id: POINT_ID,
    type: "circle",
    source: POINT_SOURCE,
    minzoom: POINT_ZOOM,
    paint: {
      "circle-color": "#11b4da",
      "circle-radius": 6,
      "circle-stroke-width": 2,
      "circle-stroke-color": "#fff",
    },
  });

  const popup = new maplibregl.Popup({
    className: [
      "[&_.maplibregl-popup-content]:h-[min(320px,calc(100dvh_-_40px))]",
      "[&_.maplibregl-popup-content]:overflow-hidden [&_.maplibregl-popup-content]:p-0!",
      "[&_.maplibregl-popup-content]:rounded-[14px]! [&_.maplibregl-popup-content]:bg-[var(--ui-bg,white)]!",
      "[&_.maplibregl-popup-content]:shadow-[0_5px_24px_rgb(26_10_39/22%)]!",
      "[&_.maplibregl-popup-content>div]:h-full",
      "[&_.maplibregl-popup-close-button]:size-[36px]! [&_.maplibregl-popup-close-button]:text-[20px]!",
      "[&_.maplibregl-popup-close-button]:text-[#472056]!",
    ].join(" "),
    offset: 8,
    maxWidth: "min(320px, calc(100vw - 32px))",
    closeOnMove: true,
  });

  popup.on("close", () => {
    popupView.value = null;
  });

  openLocation = (lon, lat, trigger) => {
    showPointPopup(currentMap, popup, lon, lat);
    const element = popup.getElement();
    element.querySelector("button")?.setAttribute("aria-label", t("a11y.closePopup"));
    element.onkeydown = (event) => {
      if (event.key === "Escape") popup.remove();
    };
    if (trigger) {
      element.tabIndex = -1;
      element.focus();
      popup.once("close", () => trigger.focus());
    }
  };

  currentMap.on("click", POINT_ID, event => {
    const point = event.features?.[0]?.properties;
    if (point && !isDrawing(currentMap)) openLocation(point.lon, point.lat);
  });
  currentMap.on("mouseenter", POINT_ID, () => {
    currentMap.getCanvas().classList.add("cursor-pointer!");
  });
  currentMap.on("mouseleave", POINT_ID, () => {
    currentMap.getCanvas().classList.remove("cursor-pointer!");
  });
}

function addCountriesLayer(map: maplibregl.Map){
    map.addSource(COUNTRY_SOURCE, {
      type: "vector",
      tiles: [`${window.location.origin}/map/countries?z={z}&x={x}&y={y}`],
      maxzoom: 6,
      attribution: '<a href="https://datahub.io/core/geo-countries">Country boundaries: Natural Earth / DataHub</a>',
    });

    map.addLayer({
      id: COUNTRY_ID,
      type: "fill",
      layout: {
        visibility: "none"
      },
      source: COUNTRY_SOURCE,
      "source-layer": COUNTRY_SOURCE,
      paint: {
        "fill-color": ["interpolate", ["linear"], ["log10", ["max", 1, ["get", "count"]]],
          0, "#eedbf6", 3, "#c694d8", 6, "#602078"],
        "fill-opacity": 0.78,
        "fill-outline-color": "#f8effc",
      },
    });

    const countryPopup = new maplibregl.Popup({ closeOnMove: true });
    map.on("click", COUNTRY_ID, event => {
      if (isDrawing(map)) return;
      const feature = event.features?.[0];
      if (!feature) return;
      const count = feature.properties.count;
      if (!count) return;
      countryPopup.remove()
        .setLngLat(event.lngLat)
        .setText(t("search.layout.countryMapCount", {country:feature.properties.name, count:n(count)}, count))
        .addTo(map);
    });
}

onMounted(() => {
  maplibregl.setWorkerUrl(workerUrl);
  const location = props.specimenLocation;
  const map = new maplibregl.Map({
    container: props.mapId,
    transformRequest(url, type) {
      // Unfiltered tiles can use the server's five-minute browser cache.
      if (type !== "Tile" || tileRequestBody.value === "{}") return { url };
      const { origin, pathname } = new URL(url, window.location.origin);
      if (origin === window.location.origin && (pathname === "/map/hex-image" || pathname === "/map/countries")) {
        return { url, method: "POST", headers: { "Content-Type": "application/json" }, body: tileRequestBody.value };
      }
      return { url };
    },
    center: location ?? [0, 50],
    zoom: location ? 15 : 3,
    style: {
      version: 8,
      sources: {
        "satellite-base": {
          type: "raster",
          tiles: [
            "https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
          ],
          tileSize: 256,
          maxzoom: 21,
          attribution:
            "Source: Esri, Vantor, Earthstar Geographics, and the GIS User Community",
        },
        "arcgis-gray": {
          type: "raster",
          tiles: ["https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}"],
          tileSize: 256,
          maxzoom: 16,
          attribution: "Tiles © Esri, HERE, Garmin, © OpenStreetMap contributors, and the GIS user community",
        },
        osm: {
          type: "raster",
          tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
          tileSize: 256,
          maxzoom: 19,
          attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
        },
        "boundaries-places": {
          type: "raster",
          tiles: [
            "https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
          ],
          tileSize: 256,
          maxzoom: 23,
          attribution:
            "Esri, HERE, Garmin, (c) OpenStreetMap contributors, and the GIS user community",
        },
      },
      layers: [
        ...baseMaps.map(({ id }) => ({
          id,
          type: "raster" as const,
          source: id,
          layout: { visibility: id === baseMap.value ? "visible" as const : "none" as const },
        })),
        {
          id: "boundaries-places",
          type: "raster",
          source: "boundaries-places",
        },
      ],
    },
  });

  map.addControl(
    new maplibregl.NavigationControl({ showCompass: false }),
    "top-left"
  );

  // A specimen already has its location. Skip all search sources and controls.
  if (location) {
    const marker = new maplibregl.Marker({ color: "#843ba2" })
      .setLngLat(location)
      .addTo(map);
    const [longitude, latitude] = location;
    marker.getElement().setAttribute(
      "aria-label",
      `${t("search.table.latitude")} ${latitude}, ${t("search.table.longitude")} ${longitude}`,
    );
    onScopeDispose(() => {
      marker.remove();
      map.remove();
    });
    return;
  }

  document.addEventListener("pointerdown", deactivateOutside, true);


  watch(baseMap, (selected) => {
    for (const { id } of baseMaps) {
      map.setLayoutProperty(id, "visibility", id === selected ? "visible" : "none");
    }
    map.setLayoutProperty("boundaries-places", "visibility", selected === "satellite-base" ? "visible" : "none");
  });

  let requestId = 0;
  const updatePointData = async () => {
    const id = ++requestId;
    locations.value = [];
    if (showCountries.value) {
      return;
    }

    const zoom = map.getZoom();
    if (zoom < POINT_ZOOM) {
      return;
    }

    const bounds = map.getBounds();

    try {
      const data = await $fetch<SiteCollection>("/map/coordinates", {
        method: "POST",
        body: {
          filters: pointFilters.value,
          bounds: {
            west: bounds.getWest(),
            south: bounds.getSouth(),
            east: bounds.getEast(),
            north: bounds.getNorth(),
            precision: Math.min(18, Math.floor(zoom)) + 1,
          },
        },
      });

      if (id !== requestId) return;
      locations.value = data.features.map(({ geometry }) => [
        geometry.coordinates[0]!, geometry.coordinates[1]!,
      ]);
      // Keep exact coordinates on the rendered feature; vector tiling rounds its geometry.
      map.getSource<maplibregl.GeoJSONSource>(POINT_SOURCE)?.setData({
        ...data,
        features: data.features.map((site) => ({
          ...site,
          properties: {
            ...site.properties,
            lon: site.geometry.coordinates[0],
            lat: site.geometry.coordinates[1],
          },
        })),
      });

    } catch (error) {
      console.error("Could not load map points:", error);
    }
  }

  let stopFilters: WatchStopHandle | undefined;
  let stopCountries: WatchStopHandle | undefined;
  let removeRouteHook: (() => void) | undefined;
  // Start overlay requests alongside the satellite imagery.
  const onStyleLoad = () => {
    addHexLayer(map);
    addPointLayer(map);
    addCountriesLayer(map);
    map.addControl({
      onAdd() {
        const container = document.createElement("div");
        container.className = "maplibregl-ctrl maplibregl-ctrl-group";
        viewControl.value = container;
        return container;
      },
      onRemove() {
        viewControl.value?.remove();
        viewControl.value = undefined;
      },
    }, "top-left");
    map.on("moveend", updatePointData);


    stopFilters = watch(tileRequestBody, () => {
      if (showCountries.value) {
        map.refreshTiles(COUNTRY_SOURCE);
        return;
      }
      const zoom = map.getZoom();
      if (zoom < POINT_ZOOM) {
        map.refreshTiles(HEX_SOURCE);
        return;
      }
      updatePointData();
    });

    stopCountries = watch(showCountries, (isVisible) => {
      updatePointData();
      map.setLayoutProperty(COUNTRY_ID, "visibility", isVisible ? "visible" : "none");
      for (const id of [POINT_ID, HEX_ID]) {
        map.setLayoutProperty(id, "visibility", isVisible ? "none" : "visible");
      }
    });

  };
  const onLoad = () => { removeRouteHook = addDrawingControls(map); };
  map.once("style.load", onStyleLoad);
  map.once("load", onLoad);

  onScopeDispose(() => {
    requestId++;
    stopFilters?.();
    stopCountries?.();
    removeRouteHook?.();
    map.remove();
    map.off("style.load", onStyleLoad);
    map.off("load", onLoad);
  });
});
</script>

<template>
  <div>
    <div ref="mapWrapper" class="relative" @keydown.esc="active = !!specimenLocation">
      <div :id="mapId" :inert="!active" class="w-full" :class="specimenLocation ? 'h-[50vh]' : 'h-180'" />
      <button
        v-if="!active"
        type="button"
        class="absolute inset-0 z-10 grid cursor-pointer touch-pan-y items-start justify-items-center pt-3 focus-visible:-outline-offset-3"
        @click="activateMap"
      >
        <span class="rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-home-ink shadow-md">
          {{ t("frontPage.map.activate") }}
        </span>
      </button>
    </div>
    <Teleport v-if="viewControl" :to="viewControl">
      <UPopover :portal="false" :content="{ side: 'right', align: 'start' }">
        <button
          type="button"
          :title="t('search.layout.layers')"
          :aria-label="t('search.layout.layers')"
          class="grid! place-items-center"
        >
          <UIcon name="i-lucide-layers" class="size-4" aria-hidden="true" />
        </button>
        <template #content>
          <div class="w-52 space-y-3 p-3 text-sm text-default">
            <fieldset>
              <legend class="mb-1 font-semibold">{{ t("search.layout.baseMap") }}</legend>
              <label v-for="base in baseMaps" :key="base.id" class="flex min-h-9 cursor-pointer items-center gap-2">
                <input v-model="baseMap" type="radio" :name="mapId + '-base'" :value="base.id" class="accent-primary" />
                {{ t(base.label) }}
              </label>
            </fieldset>
            <fieldset class="border-t border-default pt-2">
              <legend class="font-semibold">{{ t("search.layout.mapView") }}</legend>
              <label v-for="view in mapViews" :key="view.label" class="flex min-h-9 cursor-pointer items-center gap-2">
                <input v-model="showCountries" type="radio" :name="mapId + '-view'" :value="view.countries" class="accent-primary" />
                <UIcon :name="view.icon" class="size-4" aria-hidden="true" />
                {{ t(view.label) }}
              </label>
            </fieldset>
          </div>
        </template>
      </UPopover>
    </Teleport>
    <Teleport v-if="popupView" :to="popupView.target">
      <MapPointPopup
        :key="[popupView.lat, popupView.lon].join()"
        :lat="popupView.lat"
        :lon="popupView.lon"
      />
    </Teleport>
  </div>
</template>
