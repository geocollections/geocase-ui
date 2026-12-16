<template>
  <div ref="root">
    <div
      :id="mapId"
      :class="heightClass"
      class="[&_.leaflet-popup-close-button]:min-h-6 [&_.leaflet-popup-close-button]:min-w-6"
    ></div>
    <details v-if="markers.length" class="bg-default p-3">
      <summary class="cursor-pointer py-2 font-semibold">
        {{ $t("a11y.mapLocations") }}
      </summary>
      <p role="status" class="my-2 text-sm">
        {{
          $t("a11y.locationRange", {
            start: locationPage * 20 + 1,
            end: Math.min((locationPage + 1) * 20, markers.length),
            total: markers.length,
          })
        }}
      </p>
      <ul class="space-y-1">
        <li
          v-for="(marker, index) in markers.slice(
            locationPage * 20,
            (locationPage + 1) * 20,
          )"
          :key="locationPage * 20 + index"
        >
          <button
            type="button"
            class="min-h-11 w-full rounded px-3 py-2 text-left text-primary underline"
            @click="activateLocation(marker, $event)"
          >
            {{ $t("a11y.openLocation", { name: marker.options.title }) }}
          </button>
        </li>
      </ul>
      <div v-if="markers.length > 20" class="mt-3 flex gap-3">
        <UButton
          :label="$t('a11y.previousLocations')"
          :disabled="locationPage === 0"
          @click="locationPage--"
        />
        <UButton
          :label="$t('a11y.nextLocations')"
          :disabled="(locationPage + 1) * 20 >= markers.length"
          @click="locationPage++"
        />
      </div>
    </details>
  </div>
</template>

<script setup>
import * as L from "leaflet";
import "@geoman-io/leaflet-geoman-free";
import "leaflet/dist/leaflet.css";
import "@geoman-io/leaflet-geoman-free/dist/leaflet-geoman.css";
import { useSearchStore } from "@/stores/search";
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
} from "vue";
import SearchService from "@/services/SearchService";

const props = defineProps({
  mapId: {
    type: String,
    default: "map",
  },
  heightClass: {
    type: String,
    default: "h-125",
  },
  open: {
    type: Boolean,
    default: false,
    required: false,
  },
  responseResults: {
    type: Array,
    required: true,
  },
  responseResultsCount: {
    type: Number,
    required: false,
    default: 1,
  },
  mapLevel: {
    type: String,
    default: "points",
  },
  selectableLocations: Boolean,
  loadLocationRecords: Function,
  activateSearch: Boolean,
  isDetailView: Boolean,
});

const emit = defineEmits([
  "update",
  "viewport-changed",
  "select-country",
  "select-locality",
  "select-location",
]);
const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const store = useSearchStore();
const root = ref(null);
const markers = shallowRef([]);
const locationPage = ref(0);
const activeGeomanLayer = shallowRef(null);
let allGeomanLayers = null;
let map = null;
let resizeObserver = null;
let popupTrigger = null;
let markerLayer = null;
let locationCountMarkers = [];
const countMarkerClass =
  "map-count-icon map-country-count grid! box-border place-items-center rounded-full border-2 border-geocase-600/85 bg-geocase-200/90 text-center text-xs leading-none font-bold whitespace-nowrap text-geocase-900 shadow-md focus-visible:outline-3! focus-visible:outline-offset-3 focus-visible:outline-home-focus!";
const markerIcon = L.divIcon({
  html: "<i class='v-icon notranslate fas fa-circle theme--light text-primary searchMap-marker-icon text-xs! opacity-50'/>",
  className: "flex! items-center justify-center focus-visible:outline-3! focus-visible:outline-offset-3 focus-visible:outline-home-focus!",
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});
const baseMaps = [
  {
    name: "ArcGIS Light Gray",
    leafletObject: L.tileLayer(
      "https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
      {
        attribution:
          'Tiles &copy; <a href="https://www.esri.com/">Esri</a>, HERE, Garmin, (c) <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, and the GIS user community',
      },
    ),
    minZoom: 1,
    maxZoom: 18,
  },
  {
    name: "OpenStreetMap",
    leafletObject: L.tileLayer(
      "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        attribution:
          '&copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      },
    ),
    minZoom: 1,
    maxZoom: 18,
  },
  {
    name: "OpenTopoMap",
    leafletObject: L.tileLayer(
      "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
      {
        attribution:
          'Map data: &copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a>, <a href="http://viewfinderpanoramas.org">SRTM</a> | Map style: &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC-BY-SA</a>)',
      },
    ),
    minZoom: 1,
    maxZoom: 18,
  },
  {
    name: "Estonian satellite",
    leafletObject: L.tileLayer(
      "https://tiles.maaamet.ee/tm/tms/1.0.0/foto@GMC/{z}/{x}/{-y}.png&ASUTUS=TALTECH&KESKKOND=LIVE&IS=SARV",
      {
        attribution:
          "Estonian maps: <a  href='http://www.maaamet.ee/'>Republic of Estonia Land Board</a>",
        tms: true,
        worldCopyJump: true,
        detectRetina: true,
        zIndex: 1,
        updateWhenIdle: true,
        continuousWorld: true,
      },
    ),
    minZoom: 6,
    maxZoom: 18,
  },
  {
    name: "Estonian map",
    leafletObject: L.tileLayer(
      "https://tiles.maaamet.ee/tm/tms/1.0.0/kaart@GMC/{z}/{x}/{-y}.png&ASUTUS=TALTECH&KESKKOND=LIVE&IS=SARV",
      {
        attribution:
          "Estonian maps: <a  href='http://www.maaamet.ee/'>Republic of Estonia Land Board</a>",
        tms: true,
        worldCopyJump: true,
        detectRetina: true,
        zIndex: 1,
        updateWhenIdle: true,
        continuousWorld: true,
      },
    ),
    minZoom: 6,
    maxZoom: 18,
  },
];
const overlayMaps = [
  {
    name: "Estonian hybrid",
    leafletObject: L.tileLayer(
      "https://tiles.maaamet.ee/tm/tms/1.0.0/hybriid@GMC/{z}/{x}/{-y}.png&ASUTUS=TALTECH&KESKKOND=LIVE&IS=SARV",
      {
        attribution:
          "Estonian maps: <a  href='http://www.maaamet.ee/'>Republic of Estonia Land Board</a>",
        tms: true,
        worldCopyJump: true,
        detectRetina: true,
        zIndex: 2,
        updateWhenIdle: true,
        continuousWorld: true,
      },
    ),
    minZoom: 6,
    maxZoom: 18,
  },
];

const geoJSON = computed({
  get: () => store.search.map.value,
  set: (value) => store.updateSearchField({ id: "map", value }),
});
const localities = computed(() =>
  props.responseResultsCount > 0
    ? props.responseResults.filter((item) => item.has_map)
    : [],
);
const hasEstonia = computed(() =>
  localities.value.some((item) => item.country === "Estonia"),
);
function availableProvider(provider) {
  return !provider.name.includes("Estonia") || hasEstonia.value;
}
const filteredBaseMaps = computed(() => baseMaps.filter(availableProvider));
const filteredOverlayMaps = computed(() =>
  overlayMaps.filter(availableProvider),
);

watch(
  localities,
  (items) => {
    setMarkers(items);
    if (map) nextTick(() => map?.invalidateSize());
  },
  { deep: true },
);
watch(
  () => props.open,
  (open) => {
    if (open) updateMapSize();
  },
  { flush: "post" },
);
watch(activeGeomanLayer, (layer) => {
  const geometry = layer?.toGeoJSON() ?? null;
  if (layer instanceof L.Circle) geometry.properties.radius = layer.getRadius();
  geoJSON.value = geometry;
  emit("update");
});
watch(geoJSON, (geometry) => {
  if (!geometry) removeAllGeomanLayers();
});
onMounted(() => {
  initMap();
  if (props.activateSearch) initLeafletGeoman();
  setMarkers(localities.value);
  resizeObserver = new ResizeObserver(updateMapSize);
  resizeObserver.observe(root.value);
});

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  if (map) {
    map.off("baselayerchange", handleLayerChange);
    map.off("zoomend", updateLocationMarkerIcons);
    if (props.activateSearch) {
      map.off("moveend", handleMapViewportChange);
      terminateLeafletGeoman();
    }
    map.remove();
  }
});

function activateLocation(marker, event) {
  popupTrigger = event.currentTarget;
  map.panTo(marker.getLatLng());
  marker.fire("click");
}

function prepareMarker(marker) {
  marker.on("add", () => {
    const element = marker.getElement();
    element.setAttribute(
      "aria-label",
      t("a11y.openLocation", { name: marker.options.title }),
    );
    element.addEventListener("keydown", (event) => {
      if (event.key === " ") {
        event.preventDefault();
        marker.fire("click");
      }
    });
  });
  marker.on("popupopen", ({ popup }) => {
    const element = popup.getElement();
    element.onkeydown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        marker.closePopup();
      }
    };
    element.setAttribute("tabindex", "-1");
    element.setAttribute("role", "region");
    element.setAttribute("aria-label", marker.options.title);
    element
      .querySelector(".leaflet-popup-close-button")
      ?.setAttribute("aria-label", t("a11y.closePopup"));
    element.focus();
  });
  marker.on("popupclose", () => {
    const target = popupTrigger?.isConnected
      ? popupTrigger
      : marker.getElement();
    target?.focus();
    popupTrigger = null;
  });
}

function updateMapSize() {
  if (map && root.value.clientWidth > 0 && root.value.clientHeight > 0) {
    map.invalidateSize({ animate: false });
  }
}

function initMap() {
  if (map === null) {
    map = L.map(props.mapId, {
      layers: [baseMaps[0].leafletObject],
      scrollWheelZoom: true,
      zoomControl: false,
      minZoom: props.isDetailView ? 3 : undefined,
      maxBounds: props.isDetailView
        ? L.latLngBounds([-85, -180], [85, 180])
        : undefined,
      maxBoundsViscosity: props.isDetailView ? 1 : 0,
    }).setView(
      props.activateSearch ? L.latLng(45, 15) : L.latLng(58.5, 25.5),
      props.activateSearch ? 2.5 : 6,
    );

    const baseLayers = {};
    filteredBaseMaps.value.forEach(
      (provider) => (baseLayers[provider.name] = provider.leafletObject),
    );
    const overlayLayers = {};
    filteredOverlayMaps.value.forEach(
      (provider) => (overlayLayers[provider.name] = provider.leafletObject),
    );
    L.control.layers(baseLayers, overlayLayers).addTo(map);

    L.control
      .zoom({
        zoomInTitle: t("a11y.zoomIn"),
        zoomOutTitle: t("a11y.zoomOut"),
      })
      .addTo(map);
    const layersToggle = map
      .getContainer()
      .querySelector(".leaflet-control-layers-toggle");
    layersToggle?.setAttribute("aria-label", t("a11y.mapLayers"));
    L.control.scale({ imperial: false }).addTo(map);

    map.on("baselayerchange", handleLayerChange);
    map.on("zoomend", updateLocationMarkerIcons);
    if (props.activateSearch) {
      map.on("moveend", handleMapViewportChange);
    }
  }
}

function handleLayerChange(event) {
  if (props.isDetailView) {
    const provider = filteredBaseMaps.value.find(
      (baseMap) => baseMap.name === event.name,
    );
    map.setMinZoom(Math.max(3, provider?.minZoom ?? 3));
  }
  if (event.name && event.name === "Estonian satellite") {
    map.addLayer(overlayMaps[0].leafletObject);
  } else {
    map.removeLayer(overlayMaps[0].leafletObject);
  }
}

function locationMarkerIcon(count) {
  if (!map || map.getZoom() < 7) return markerIcon;
  return L.divIcon({
    html: `<span>${Number(count).toLocaleString()}</span>`,
    className: countMarkerClass,
    iconSize: [40, 40],
    iconAnchor: [20, 20],
  });
}

function updateLocationMarkerIcons() {
  for (const { marker, count } of locationCountMarkers) {
    marker.setIcon(locationMarkerIcon(count));
  }
}

function handleMapViewportChange() {
  if (!map || !props.activateSearch) return;
  const bounds = map.getBounds();
  emit("viewport-changed", {
    zoom: map.getZoom(),
    bounds: {
      west: bounds.getWest(),
      south: bounds.getSouth(),
      east: bounds.getEast(),
      north: bounds.getNorth(),
    },
  });
}

function isGeomanInteractionActive() {
  return (
    props.activateSearch &&
    (map.pm.globalDrawModeEnabled() || map.pm.globalRemovalModeEnabled())
  );
}

function handleGroupedMarkerClick(item) {
  if (isGeomanInteractionActive()) return;
  if (props.mapLevel === "country") {
    emit("select-country", item.country);
    map.setView([item.latitude, item.longitude], 5);
  } else if (props.mapLevel === "locality") {
    emit("select-locality", item.locality);
    map.setView([item.latitude, item.longitude], 9);
  }
}

function bindLocationPopup(marker, item) {
  const container = document.createElement("div");
  container.className = "min-w-60 max-w-80";
  const heading = document.createElement("strong");
  heading.textContent = `${item.locality || `${item.latitude}, ${item.longitude}`} (${item.mapCount})`;
  container.append(heading);
  const list = document.createElement("div");
  list.className = "mt-2 max-h-60 overflow-auto";
  list.setAttribute("aria-live", "polite");
  container.append(list);
  const next = document.createElement("button");
  next.type = "button";
  next.textContent = t("detail.showMore");
  next.className = "mt-2 cursor-pointer underline";
  container.append(next);
  // Dataset popups use their loaded records and do not need search state.

  const params = !props.loadLocationRecords
    ? {
        page: 1,
        paginateBy: 20,
        sortBy: [...store.sortBy],
        sortDesc: [...store.sortDesc],
        searchIds: [...store.searchIds],
        search: JSON.parse(JSON.stringify(store.search)),
      }
    : null;
  let page = 1;
  let loading = false;
  let loaded = false;
  const load = async () => {
    if (loading) return;
    loading = true;
    next.disabled = true;
    try {
      const response = props.loadLocationRecords
        ? await props.loadLocationRecords(item.latitude, item.longitude, page)
        : await SearchService.searchMapLocation(
            params,
            item.latitude,
            item.longitude,
            page,
          );
      for (const record of response.docs) {
        const link = document.createElement("a");
        link.textContent = [
          record.fullscientificname,
          record.unitid,
          record.geocase_id,
        ]
          .filter(Boolean)
          .join(" · ");
        link.href = router.resolve({
          name: "Detail",
          params: {
            id: record.geocase_id,
            ...(route.params.locale ? { locale: route.params.locale } : {}),
          },
        }).href;
        link.className = "block border-b border-[#ddd] py-2";
        list.append(link);
      }
      loaded = true;
      next.hidden = page * 20 >= response.numFound;
      page += 1;
    } catch {
      next.textContent = t("search.layout.mapRetry");
    } finally {
      loading = false;
      next.disabled = false;
    }
  };
  next.addEventListener("click", load);
  marker.bindPopup(container, { maxWidth: 360 });
  marker.on("click", () => {
    if (isGeomanInteractionActive()) {
      marker.closePopup();
      return;
    }
    if (!loaded) load();
  });
}

function formatMapCount(value) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
  return String(value);
}

function setMarkers(localities) {
  if (markerLayer !== null) map.removeLayer(markerLayer);
  const nextMarkers = [];
  locationPage.value = 0;
  locationCountMarkers = [];

  if (localities && localities.length > 0) {
    localities.forEach((item) => {
      if (
        Number.isFinite(Number(item.latitude)) &&
        Number.isFinite(Number(item.longitude))
      ) {
        if (props.mapLevel !== "points" && item.mapCount) {
          const radius = Math.min(38, 20 + Math.log10(item.mapCount) * 2);
          const label =
            props.mapLevel === "country"
              ? item.country
              : item.locality || item.country;
          const marker = L.marker(
            [Number(item.latitude), Number(item.longitude)],
            {
              icon: L.divIcon({
                html: `<span class="leading-none whitespace-nowrap">${formatMapCount(item.mapCount)}</span>`,
                className: countMarkerClass,
                iconSize: [radius * 2, radius * 2],
                iconAnchor: [radius, radius],
              }),
              pmIgnore: true,
              title: `${label}: ${item.mapCount}`,
            },
          );
          marker.bindTooltip(
            `${item.country || ""}${item.locality ? `, ${item.locality}` : ""}: ${item.mapCount.toLocaleString()}`,
            { direction: "top" },
          );
          marker.on("click", () => handleGroupedMarkerClick(item));
          nextMarkers.push(marker);
          return;
        }

        let marker = L.marker(
          {
            lat: parseFloat(item.latitude),
            lng: parseFloat(item.longitude),
          },
          {
            icon:
              !props.isDetailView && item.mapCount > 1
                ? locationMarkerIcon(item.mapCount)
                : markerIcon,
            pmIgnore: true,
            title:
              [
                item.locality,
                item.fullscientificname ||
                  item.unitid ||
                  `${item.latitude}, ${item.longitude}`,
              ]
                .filter(Boolean)
                .join(" · ") + (item.mapCount > 1 ? ` (${item.mapCount})` : ""),
          },
        );

        if (!props.isDetailView && item.mapCount > 1) {
          locationCountMarkers.push({
            marker: marker,
            count: item.mapCount,
          });
          bindLocationPopup(marker, item);
        } else if (props.selectableLocations) {
          marker.on("click", () => emit("select-location", item));
        } else if (props.isDetailView ? item.recordURI : item.geocase_id) {
          marker.on("click", () => {
            if (isGeomanInteractionActive()) return;
            if (props.isDetailView) {
              window.open(item.recordURI, "RecordUriWindow");
            } else {
              router.push({
                name: "Detail",
                params: {
                  id: item.geocase_id,
                  ...(route.params.locale
                    ? { locale: route.params.locale }
                    : {}),
                },
              });
            }
          });
        }
        if (item.locality) {
          marker.bindTooltip(item.locality, {
            permanent: false,
            direction: "right",
          });
        }

        nextMarkers.push(marker);
      }
    });
    nextMarkers.forEach((marker) => prepareMarker(marker));
    markerLayer = L.layerGroup(nextMarkers);
    map.addLayer(markerLayer);

    if (nextMarkers.length > 0 && !props.activateSearch) {
      let bounds = L.featureGroup(nextMarkers).getBounds();
      map.fitBounds(bounds, {
        maxZoom: props.mapId === "tab-map" ? 4 : 6,
        padding: props.mapId === "tab-map" ? [0] : [15, 15],
      });
    }
  }
  markers.value = nextMarkers;
}

function initLeafletGeoman() {
  if (map) {
    map.pm.addControls({
      position: "topleft",
      drawMarker: false,
      drawCircleMarker: false,
      drawPolyline: false,
      editMode: false,
      dragMode: false,
      cutPolygon: false,
      rotateMode: false,
    });

    map.pm.setGlobalOptions({
      allowSelfIntersection: false,
      finishOn: "dblclick",
      snappable: false,
    });

    allGeomanLayers = L.layerGroup();
    allGeomanLayers.addTo(map);

    map.on("pm:create", handlePmCreate);
    map.on("pm:remove", handlePmRemove);
  }
}

function terminateLeafletGeoman() {
  map.off("pm:create", handlePmCreate);
  map.off("pm:remove", handlePmRemove);
}

function handlePmCreate({ layer }) {
  removeAllGeomanLayers();
  layer.addTo(allGeomanLayers);
  activeGeomanLayer.value = layer;
}

function handlePmRemove() {
  removeAllGeomanLayers();
  activeGeomanLayer.value = null;
  geoJSON.value = null;
  emit("update");
}

function removeAllGeomanLayers() {
  if (allGeomanLayers) allGeomanLayers.eachLayer((layer) => layer.remove());
}
</script>
