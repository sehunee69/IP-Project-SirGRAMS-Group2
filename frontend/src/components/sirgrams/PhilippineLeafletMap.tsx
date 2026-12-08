import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { WebView } from "react-native-webview";

import { useAppTheme } from "@/context/ThemeContext";
import {
  EarthquakeDto,
  FloodRiskDto,
  getOpenWeatherApiKey,
  OpenWeatherRainfallPoint,
  TyphoonDto,
  VolcanoDto,
} from "@/services/sirgramsApi";
import type { HazardLayer } from "@/components/sirgrams/PhilippineMapSvg";

export type MapLayerKey = HazardLayer | "volcano";

export interface MapFocusTarget {
  lat?: number;
  lng?: number;
  label?: string;
}

export interface PhilippineLeafletMapProps {
  activeLayer: MapLayerKey;
  onLayerChange?: (layer: MapLayerKey) => void;
  searchQuery?: string;
  earthquakes: EarthquakeDto[];
  volcanoes: VolcanoDto[];
  typhoons: TyphoonDto[];
  floodRisks: FloodRiskDto[];
  rainfallPoints?: OpenWeatherRainfallPoint[];
  bottomOffset?: number;
  focusTarget?: MapFocusTarget | null;
}

type BasemapKey = "osm" | "dark" | "satellite";

const CARTO_API_KEY = process.env.EXPO_PUBLIC_CARTO_API_KEY?.trim();
const CARTO_KEY_QS = CARTO_API_KEY
  ? `?key=${encodeURIComponent(CARTO_API_KEY)}`
  : "";

const BASEMAP_URLS: Record<BasemapKey, { url: string; attribution: string }> = {
  osm: {
    url: `https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png${CARTO_KEY_QS}`,
    attribution: "&copy; OpenStreetMap &copy; CARTO",
  },
  dark: {
    url: `https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png${CARTO_KEY_QS}`,
    attribution: "&copy; OpenStreetMap &copy; CARTO",
  },
  satellite: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri",
  },
};

function buildLeafletHtml(
  initialBasemap: BasemapKey,
  owmKey: string | null,
): string {
  const basemapsJson = JSON.stringify(BASEMAP_URLS);
  const owmKeyJson = JSON.stringify(owmKey ?? "");
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css" />
  <style>
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: #E2E8F0; }
    .leaflet-control-attribution { font-size: 9px !important; }
    .sirgrams-volcano-icon { background: transparent; border: none; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js"></script>
  <script>
    (function () {
      const BASEMAPS = ${basemapsJson};
      const OWM_KEY = ${owmKeyJson};
      const PH_ARCHIPELAGO_BOUNDS = [[4.6, 116.8], [21.1, 126.8]];
      const PH_PAR_BOUNDS = [[-12.0, 105.0], [31.0, 145.0]];
      const PAR_COORDS = [[25.0,120.0],[25.0,135.0],[5.0,135.0],[5.0,115.0],[15.0,115.0],[21.0,120.0]];
      const BASIN_COORDS = {
        pampanga: [15.15, 120.75], agno: [15.95, 120.35], bicol: [13.62, 123.18],
        cagayan: [17.61, 121.72], 'ncr-pasig-marikina-laguna-de-bay': [14.59, 121.08],
        abra: [17.59, 120.62], 'cagayan-de-oro': [8.48, 124.65], 'ilog-hilabangan': [10.02, 122.77],
        jalaur: [10.89, 122.64], panay: [11.55, 122.75], agusan: [8.95, 125.54],
        mindanao: [7.22, 124.25], 'tagum-libuganon': [7.45, 125.81], davao: [7.07, 125.61],
        buayan: [6.12, 125.27], tagoloan: [8.54, 124.75], 'ranao-agus': [8.0, 124.28], abulog: [18.44, 121.45]
      };
      const PH_PLACES = {
        manila: [14.5995, 120.9842, 10], ncr: [14.5995, 120.9842, 10],
        cebu: [10.3157, 123.8854, 9], davao: [7.1907, 125.4553, 9],
        batanes: [20.4485, 121.9708, 9], albay: [13.1775, 123.528, 9],
        mayon: [13.257, 123.685, 10], taal: [14.002, 120.993, 10],
        kanlaon: [10.412, 123.132, 10], bulusan: [12.77, 124.05, 10],
        pampanga: [15.0794, 120.62, 9], cagayan: [17.6132, 121.727, 8],
        agusan: [8.9475, 125.5406, 8], mindanao: [7.8, 124.8, 7],
        visayas: [10.7, 123.8, 7], luzon: [15.8, 121.0, 7], palawan: [9.8349, 118.7384, 8]
      };

      const map = L.map('map', {
        center: [12.5, 122.0],
        zoom: 5,
        minZoom: 4,
        maxZoom: 14,
        maxBounds: PH_PAR_BOUNDS,
        maxBoundsViscosity: 0.7,
        zoomControl: true,
      });
      map.zoomControl.setPosition('bottomright');

      let baseLayer = L.tileLayer(BASEMAPS['${initialBasemap}'].url, {
        attribution: BASEMAPS['${initialBasemap}'].attribution,
        maxZoom: 18,
      }).addTo(map);

      const parLayer = L.polygon(PAR_COORDS, {
        color: '#2563EB',
        weight: 1.5,
        dashArray: '6 4',
        fillColor: '#3B82F6',
        fillOpacity: 0.04,
      });

      const overlayGroup = L.layerGroup().addTo(map);
      let radarLayer = null;

      function fitPhilippines() {
        map.invalidateSize();
        map.fitBounds(PH_ARCHIPELAGO_BOUNDS, { padding: [24, 24], maxZoom: 6 });
      }
      setTimeout(fitPhilippines, 150);

      window.__sirgramsRecenter = fitPhilippines;

      window.__sirgramsSetBasemap = function (key) {
        if (!BASEMAPS[key]) return;
        map.removeLayer(baseLayer);
        baseLayer = L.tileLayer(BASEMAPS[key].url, {
          attribution: BASEMAPS[key].attribution,
          maxZoom: 18,
        }).addTo(map);
      };

      window.__sirgramsSetPar = function (show) {
        if (show) {
          if (!map.hasLayer(parLayer)) parLayer.addTo(map);
        } else if (map.hasLayer(parLayer)) {
          map.removeLayer(parLayer);
        }
      };

      window.__sirgramsUpdateData = function (payload) {
        overlayGroup.clearLayers();
        if (radarLayer && map.hasLayer(radarLayer)) {
          map.removeLayer(radarLayer);
        }

        const layer = payload.activeLayer;

        if (layer === 'earthquake') {
          (payload.earthquakes || []).forEach((eq) => {
            const color = eq.magnitude >= 5 ? '#DC2626' : eq.magnitude >= 4 ? '#F59E0B' : '#3B82F6';
            const radius = Math.max(5, Math.min(18, eq.magnitude * 2.6));
            L.circleMarker([eq.latitude, eq.longitude], {
              radius,
              color: '#FFFFFF',
              weight: 1.5,
              fillColor: color,
              fillOpacity: 0.85,
            })
              .bindPopup('<b>M ' + eq.magnitude.toFixed(1) + ' Earthquake</b><br/>' + eq.locationDescription + '<br/>Depth: ' + eq.depthKm.toFixed(1) + ' km')
              .addTo(overlayGroup);
          });
        } else if (layer === 'volcano') {
          (payload.volcanoes || []).forEach((v) => {
            const level = v.latestBulletin ? v.latestBulletin.alertLevel : 0;
            const color = level >= 3 ? '#DC2626' : level === 2 ? '#EA580C' : '#D97706';
            const icon = L.divIcon({
              className: 'sirgrams-volcano-icon',
              html: '<div style="width:0;height:0;border-left:10px solid transparent;border-right:10px solid transparent;border-bottom:18px solid ' + color + ';filter:drop-shadow(0 1px 2px rgba(0,0,0,0.45));"></div>',
              iconSize: [20, 18],
              iconAnchor: [10, 18],
            });
            const so2 = v.latestBulletin && v.latestBulletin.sulfurDioxideTonnesPerDay != null ? v.latestBulletin.sulfurDioxideTonnesPerDay + ' t/d' : 'N/A';
            const qk = v.latestBulletin && v.latestBulletin.volcanicEarthquakeCount != null ? v.latestBulletin.volcanicEarthquakeCount : 'N/A';
            L.marker([v.latitude, v.longitude], { icon })
              .bindPopup('<b>' + v.name + ' Volcano (Level ' + level + ')</b><br/>' + v.province + '<br/>SO₂: ' + so2 + ' • Quakes: ' + qk)
              .addTo(overlayGroup);
          });
        } else if (layer === 'typhoon') {
          (payload.typhoons || []).forEach((t) => {
            L.circleMarker([t.latitude, t.longitude], {
              radius: 12,
              color: '#FFFFFF',
              weight: 2,
              fillColor: '#DC2626',
              fillOpacity: 0.85,
            })
              .bindPopup('<b>Typhoon ' + t.name + '</b><br/>Winds: ' + Math.round(t.maximumSustainedWindKph) + ' km/h<br/>Moving ' + t.movementDirection + ' at ' + Math.round(t.movementSpeedKph) + ' km/h')
              .addTo(overlayGroup);
          });
        } else if (layer === 'flood') {
          (payload.floodRisks || []).forEach((b) => {
            const coords = BASIN_COORDS[(b.basinCode || '').toLowerCase()];
            if (!coords) return;
            const color = b.riskLevel === 'CRITICAL' ? '#DC2626' : b.riskLevel === 'HIGH' ? '#EA580C' : b.riskLevel === 'MODERATE' ? '#D97706' : '#0284C7';
            L.circleMarker(coords, {
              radius: 8,
              color: '#FFFFFF',
              weight: 1.5,
              fillColor: color,
              fillOpacity: 0.85,
            })
              .bindPopup('<b>' + b.basinName + ' River Basin</b><br/>Status: ' + b.status + '<br/>Risk: ' + b.riskLevel)
              .addTo(overlayGroup);
          });
        } else if (layer === 'rainfall') {
          if (OWM_KEY) {
            radarLayer = L.tileLayer(
              'https://tile.openweathermap.org/map/precipitation_new/{z}/{x}/{y}.png?appid=' + encodeURIComponent(OWM_KEY),
              { opacity: 0.72, maxZoom: 18 }
            ).addTo(map);
          }
          (payload.rainfallPoints || []).forEach((pt) => {
            const color = pt.advisoryLevel === 'RED' ? '#DC2626' : pt.advisoryLevel === 'ORANGE' ? '#EA580C' : pt.advisoryLevel === 'YELLOW' ? '#EAB308' : '#0284C7';
            L.circleMarker([pt.latitude, pt.longitude], {
              radius: 8,
              color: '#FFFFFF',
              weight: 1.5,
              fillColor: color,
              fillOpacity: 0.85,
            })
              .bindPopup('<b>' + pt.city + '</b><br/>Rain: ' + pt.rainMmPerHr + ' mm/h (' + pt.advisoryLevel + ')<br/>' + pt.temperatureC + '°C • ' + pt.condition)
              .addTo(overlayGroup);
          });
        }

        if (payload.focusTarget && typeof payload.focusTarget.lat === 'number' && typeof payload.focusTarget.lng === 'number') {
          map.flyTo([payload.focusTarget.lat, payload.focusTarget.lng], 9, { duration: 0.8 });
        } else if (payload.searchQuery) {
          const q = payload.searchQuery.trim().toLowerCase();
          const matchKey = Object.keys(PH_PLACES).find((k) => k.includes(q) || q.includes(k));
          if (matchKey) {
            const [lat, lng, z] = PH_PLACES[matchKey];
            map.flyTo([lat, lng], z, { duration: 0.7 });
          }
        }
      };
    })();
  </script>
</body>
</html>`;
}

export function PhilippineLeafletMap({
  activeLayer,
  searchQuery = "",
  earthquakes,
  volcanoes,
  typhoons,
  floodRisks,
  rainfallPoints = [],
  bottomOffset = 0,
  focusTarget,
}: PhilippineLeafletMapProps) {
  const { isDark } = useAppTheme();
  const webViewRef = useRef<WebView | null>(null);
  const [webReady, setWebReady] = useState(false);
  const [basemap, setBasemap] = useState<BasemapKey>(isDark ? "dark" : "osm");
  const [showPar, setShowPar] = useState(false);

  const owmKey = useMemo(() => getOpenWeatherApiKey(), []);
  const htmlSource = useMemo(
    () => ({ html: buildLeafletHtml(isDark ? "dark" : "osm", owmKey) }),
    // Keep HTML stable once mounted; basemap updates via injectJavaScript
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [owmKey],
  );

  useEffect(() => {
    setBasemap((prev) =>
      prev === "satellite" ? prev : isDark ? "dark" : "osm",
    );
  }, [isDark]);

  useEffect(() => {
    if (!webReady) return;
    webViewRef.current?.injectJavaScript(
      `window.__sirgramsSetBasemap && window.__sirgramsSetBasemap(${JSON.stringify(basemap)}); true;`,
    );
  }, [basemap, webReady]);

  useEffect(() => {
    if (!webReady) return;
    webViewRef.current?.injectJavaScript(
      `window.__sirgramsSetPar && window.__sirgramsSetPar(${JSON.stringify(showPar)}); true;`,
    );
  }, [showPar, webReady]);

  useEffect(() => {
    if (!webReady) return;
    const payload = JSON.stringify({
      activeLayer,
      searchQuery,
      earthquakes,
      volcanoes,
      typhoons,
      floodRisks,
      rainfallPoints,
      focusTarget: focusTarget ?? null,
    });
    webViewRef.current?.injectJavaScript(
      `window.__sirgramsUpdateData && window.__sirgramsUpdateData(${payload}); true;`,
    );
  }, [
    activeLayer,
    searchQuery,
    earthquakes,
    volcanoes,
    typhoons,
    floodRisks,
    rainfallPoints,
    focusTarget,
    webReady,
  ]);

  const handleRecenter = useCallback(() => {
    webViewRef.current?.injectJavaScript(
      `window.__sirgramsRecenter && window.__sirgramsRecenter(); true;`,
    );
  }, []);

  const barBg = isDark ? "rgba(15,23,42,0.92)" : "rgba(255,255,255,0.94)";
  const barBorder = isDark ? "#334155" : "#E2E8F0";
  const idleText = isDark ? "#CBD5E1" : "#334155";
  const activeBg = isDark ? "#38BDF8" : "#0F172A";
  const activeText = isDark ? "#0F172A" : "#FFFFFF";

  return (
    <View style={styles.root}>
      <WebView
        ref={webViewRef}
        source={htmlSource}
        style={styles.webview}
        originWhitelist={["*"]}
        javaScriptEnabled
        domStorageEnabled
        mixedContentMode="compatibility"
        onLoadEnd={() => setWebReady(true)}
      />

      {/* Bottom-right floating controls matching web */}
      <View
        style={[
          styles.basemapBar,
          {
            backgroundColor: barBg,
            borderColor: barBorder,
            bottom: bottomOffset > 0 ? bottomOffset : 92,
          },
        ]}
      >
        <Pressable
          onPress={handleRecenter}
          style={styles.recenterBtn}
          accessibilityLabel="Recenter map on Philippines"
        >
          <Ionicons
            name="locate"
            size={16}
            color={isDark ? "#38BDF8" : "#0284C7"}
          />
        </Pressable>

        <Pressable
          onPress={() => setShowPar((prev) => !prev)}
          style={[styles.barPill, showPar && { backgroundColor: "#2563EB" }]}
        >
          <Text
            style={[styles.barText, { color: showPar ? "#FFFFFF" : idleText }]}
          >
            PAR
          </Text>
        </Pressable>

        {[
          { key: "osm" as BasemapKey, label: "White" },
          { key: "dark" as BasemapKey, label: "Dark" },
          { key: "satellite" as BasemapKey, label: "Satellite" },
        ].map((opt) => {
          const active = basemap === opt.key;
          return (
            <Pressable
              key={opt.key}
              onPress={() => setBasemap(opt.key)}
              style={[styles.barPill, active && { backgroundColor: activeBg }]}
            >
              <Text
                style={[
                  styles.barText,
                  { color: active ? activeText : idleText },
                ]}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    position: "relative",
  },
  webview: {
    flex: 1,
    backgroundColor: "transparent",
  },
  basemapBar: {
    position: "absolute",
    right: 12,
    bottom: 92,
    zIndex: 500,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    padding: 3,
    borderRadius: 8,
    borderWidth: 1,
    shadowColor: "#000",
    shadowOpacity: 0.14,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  recenterBtn: {
    paddingHorizontal: 7,
    paddingVertical: 5,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  barPill: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 7,
  },
  barText: {
    fontSize: 11,
    fontWeight: "700",
  },
});
