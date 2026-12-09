import React, { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { PANAHON_TOKENS } from "@/constants/panahonTokens";
import { useAppTheme } from "@/context/ThemeContext";
import { getOpenWeatherApiKey } from "@/services/sirgramsApi";
import type { PhilippineLeafletMapProps } from "./PhilippineLeafletMap";

type BasemapKey = "osm" | "dark" | "satellite";

const CARTO_API_KEY = process.env.EXPO_PUBLIC_CARTO_API_KEY?.trim();
const CARTO_KEY_QS = CARTO_API_KEY
  ? `?key=${encodeURIComponent(CARTO_API_KEY)}`
  : "";

const BASEMAPS: Record<
  BasemapKey,
  { label: string; url: string; attribution: string }
> = {
  osm: {
    label: "White",
    url: `https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png${CARTO_KEY_QS}`,
    attribution: "&copy; OpenStreetMap contributors &copy; CARTO",
  },
  dark: {
    label: "Dark",
    url: `https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png${CARTO_KEY_QS}`,
    attribution: "&copy; OpenStreetMap &copy; CARTO",
  },
  satellite: {
    label: "Satellite",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri",
  },
};

// Official PAGASA Philippine Area of Responsibility (PAR) 6-point boundary
const PAR_COORDS: [number, number][] = [
  [25.0, 120.0],
  [25.0, 135.0],
  [5.0, 135.0],
  [5.0, 115.0],
  [15.0, 115.0],
  [21.0, 120.0],
];

// Exact bounding box for the entire Philippine Archipelago (Tawi-Tawi to Batanes, Palawan to Surigao)
const PH_ARCHIPELAGO_BOUNDS: [[number, number], [number, number]] = [
  [4.6, 116.8],
  [21.1, 126.8],
];

// Generous pan bounds around the Philippines & PAR so fitBounds/recenter and downward scrolling have plenty of room
const PH_PAR_BOUNDS: [[number, number], [number, number]] = [
  [-12.0, 105.0],
  [31.0, 145.0],
];

// Approximate coordinates for PAGASA's major Philippine river basins
const BASIN_COORDS: Record<string, [number, number]> = {
  pampanga: [15.15, 120.75],
  agno: [15.95, 120.35],
  bicol: [13.62, 123.18],
  cagayan: [17.61, 121.72],
  "ncr-pasig-marikina-laguna-de-bay": [14.59, 121.08],
  abra: [17.59, 120.62],
  "cagayan-de-oro": [8.48, 124.65],
  "ilog-hilabangan": [10.02, 122.77],
  jalaur: [10.89, 122.64],
  panay: [11.55, 122.75],
  agusan: [8.95, 125.54],
  mindanao: [7.22, 124.25],
  "tagum-libuganon": [7.45, 125.81],
  davao: [7.07, 125.61],
  buayan: [6.12, 125.27],
  tagoloan: [8.54, 124.75],
  "ranao-agus": [8.0, 124.28],
  abulog: [18.44, 121.45],
};

// Quick search targets across the Philippines
const PH_PLACES: Record<string, [number, number, number]> = {
  manila: [14.5995, 120.9842, 10],
  ncr: [14.5995, 120.9842, 10],
  cebu: [10.3157, 123.8854, 9],
  davao: [7.1907, 125.4553, 9],
  batanes: [20.4485, 121.9708, 9],
  albay: [13.1775, 123.528, 9],
  mayon: [13.257, 123.685, 10],
  taal: [14.002, 120.993, 10],
  kanlaon: [10.412, 123.132, 10],
  bulusan: [12.77, 124.05, 10],
  pampanga: [15.0794, 120.62, 9],
  cagayan: [17.6132, 121.727, 8],
  agusan: [8.9475, 125.5406, 8],
  mindanao: [7.8, 124.8, 7],
  visayas: [10.7, 123.8, 7],
  luzon: [15.8, 121.0, 7],
  palawan: [9.8349, 118.7384, 8],
};

function ensureLeafletLoaded(): Promise<any> {
  if (typeof window === "undefined") return Promise.resolve(null);
  const win = window as any;
  if (win.L) return Promise.resolve(win.L);

  return new Promise((resolve, reject) => {
    if (!document.getElementById("sirgrams-leaflet-css")) {
      const link = document.createElement("link");
      link.id = "sirgrams-leaflet-css";
      link.rel = "stylesheet";
      link.href =
        "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css";
      document.head.appendChild(link);
    }

    const existingScript = document.getElementById(
      "sirgrams-leaflet-js",
    ) as HTMLScriptElement | null;
    if (existingScript) {
      existingScript.addEventListener("load", () => resolve(win.L));
      existingScript.addEventListener("error", reject);
      return;
    }

    const script = document.createElement("script");
    script.id = "sirgrams-leaflet-js";
    script.src =
      "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js";
    script.async = true;
    script.onload = () => resolve(win.L);
    script.onerror = reject;
    document.body.appendChild(script);
  });
}

function getMagColor(mag: number): string {
  if (mag >= 5.0) return PANAHON_TOKENS.crit;
  if (mag >= 4.0) return PANAHON_TOKENS.high;
  if (mag >= 3.0) return PANAHON_TOKENS.warn;
  return PANAHON_TOKENS.accent;
}

function getAlertColor(level: number): string {
  if (level >= 4) return "#991B1B";
  if (level === 3) return PANAHON_TOKENS.crit;
  if (level === 2) return PANAHON_TOKENS.high;
  if (level === 1) return PANAHON_TOKENS.warn;
  return PANAHON_TOKENS.good;
}

function getFloodColor(riskLevel: string): string {
  switch (riskLevel.toUpperCase()) {
    case "CRITICAL":
      return PANAHON_TOKENS.crit;
    case "HIGH":
      return PANAHON_TOKENS.high;
    case "MODERATE":
      return PANAHON_TOKENS.warn;
    default:
      return PANAHON_TOKENS.good;
  }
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
  focusTarget = null,
  compact = false,
}: PhilippineLeafletMapProps) {
  const { isDark, colors } = useAppTheme();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const tileLayerRef = useRef<any>(null);
  const rainTileLayerRef = useRef<any>(null);
  const parLayerRef = useRef<any>(null);
  const markersGroupRef = useRef<any>(null);
  const [basemap, setBasemap] = useState<BasemapKey>(isDark ? "dark" : "osm");
  const [showPar, setShowPar] = useState(false);
  const [ready, setReady] = useState(false);

  // Sync default basemap when user toggles Light / Dark mode
  useEffect(() => {
    setBasemap((prev) => {
      if (prev === "satellite") return prev;
      return isDark ? "dark" : "osm";
    });
  }, [isDark]);

  // Initialize Leaflet map centered on the Philippine Archipelago
  useEffect(() => {
    let cancelled = false;

    ensureLeafletLoaded()
      .then((L) => {
        if (cancelled || !L || !containerRef.current || mapRef.current) return;

        const map = L.map(containerRef.current, {
          center: [12.8797, 121.774],
          zoom: 6,
          minZoom: 4,
          maxZoom: 16,
          maxBounds: PH_PAR_BOUNDS,
          maxBoundsViscosity: 0.7,
          zoomControl: false,
        });

        L.control.zoom({ position: "bottomright" }).addTo(map);

        const cfg = BASEMAPS[isDark ? "dark" : "osm"];
        tileLayerRef.current = L.tileLayer(cfg.url, {
          attribution: cfg.attribution,
          maxZoom: 18,
          noWrap: true,
        }).addTo(map);

        // Draw official PAGASA PAR boundary polygon + label
        const parGroup = L.layerGroup();
        const parPoly = L.polygon(PAR_COORDS, {
          color: "#38BDF8",
          weight: 2,
          dashArray: "8 6",
          fillColor: "#38BDF8",
          fillOpacity: 0.05,
        });
        parPoly.bindPopup(
          `<div style="font-family:'Google Sans',system-ui,sans-serif;min-width:210px">
            <div style="font-weight:800;font-size:13px;color:#0F172A">Philippine Area of Responsibility (PAR)</div>
            <div style="font-size:11.5px;color:#475569;margin-top:4px">
              Official DOST-PAGASA meteorological monitoring boundary:<br/>
              25°N 120°E → 25°N 135°E → 5°N 135°E → 5°N 115°E → 15°N 115°E → 21°N 120°E
            </div>
          </div>`,
        );
        parPoly.addTo(parGroup);

        const parLabel = L.marker([24.4, 127.5], {
          interactive: false,
          icon: L.divIcon({
            className: "sirgrams-par-label",
            html: `<div style="font-family:'Google Sans',system-ui,sans-serif;font-size:10px;font-weight:800;letter-spacing:0.6px;color:#38BDF8;background:rgba(15,23,42,0.78);border:1px solid rgba(56,189,248,0.55);padding:3px 8px;border-radius:6px;white-space:nowrap;">PHILIPPINE AREA OF RESPONSIBILITY (PAR)</div>`,
            iconSize: [240, 22],
            iconAnchor: [120, 11],
          }),
        });
        parLabel.addTo(parGroup);
        parLayerRef.current = parGroup;

        markersGroupRef.current = L.layerGroup().addTo(map);
        mapRef.current = map;

        const centerPhilippines = () => {
          map.invalidateSize();
          map.fitBounds(PH_ARCHIPELAGO_BOUNDS, {
            padding: [24, 24],
            animate: false,
          });
        };

        centerPhilippines();
        setTimeout(centerPhilippines, 150);
        setReady(true);
      })
      .catch((err) => {
        console.error("[SirGRAMS Map] Failed to load Leaflet:", err);
      });

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Toggle PAR boundary visibility
  useEffect(() => {
    if (!ready || !mapRef.current || !parLayerRef.current) return;
    if (showPar) {
      if (!mapRef.current.hasLayer(parLayerRef.current)) {
        parLayerRef.current.addTo(mapRef.current);
      }
    } else if (mapRef.current.hasLayer(parLayerRef.current)) {
      mapRef.current.removeLayer(parLayerRef.current);
    }
  }, [ready, showPar]);

  // Switch basemap tiles
  useEffect(() => {
    const win = window as any;
    if (!ready || !mapRef.current || !win.L) return;
    if (tileLayerRef.current) {
      mapRef.current.removeLayer(tileLayerRef.current);
    }
    const cfg = BASEMAPS[basemap];
    tileLayerRef.current = win.L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: 18,
    }).addTo(mapRef.current);
  }, [basemap, ready]);

  // Toggle OpenWeatherMap live precipitation radar overlay when Rainfall layer is active
  useEffect(() => {
    const win = window as any;
    if (!ready || !mapRef.current || !win.L) return;

    if (rainTileLayerRef.current) {
      mapRef.current.removeLayer(rainTileLayerRef.current);
      rainTileLayerRef.current = null;
    }

    const owmKey = getOpenWeatherApiKey();
    if (activeLayer === "rainfall" && owmKey) {
      rainTileLayerRef.current = win.L.tileLayer(
        `https://tile.openweathermap.org/map/precipitation_new/{z}/{x}/{y}.png?appid=${encodeURIComponent(owmKey)}`,
        {
          attribution: "&copy; OpenWeatherMap",
          opacity: 0.72,
          maxZoom: 18,
          noWrap: true,
        },
      ).addTo(mapRef.current);
    }
  }, [activeLayer, ready]);

  // Render live markers for the active layer
  useEffect(() => {
    const win = window as any;
    if (!ready || !mapRef.current || !markersGroupRef.current || !win.L) return;

    const L = win.L;
    const group = markersGroupRef.current;
    group.clearLayers();

    if (activeLayer === "earthquake") {
      earthquakes.forEach((eq) => {
        const color = getMagColor(eq.magnitude);
        const radius = Math.max(6, Math.min(20, eq.magnitude * 3));
        const marker = L.circleMarker([eq.latitude, eq.longitude], {
          radius,
          color: "#FFFFFF",
          weight: 1.5,
          fillColor: color,
          fillOpacity: 0.85,
        });
        marker.bindPopup(
          `<div style="font-family:'Google Sans',system-ui,sans-serif;min-width:180px">
            <div style="font-weight:800;font-size:14px;color:#0F172A">M ${eq.magnitude.toFixed(1)} Earthquake</div>
            <div style="font-size:12px;color:#475569;margin-top:4px">${eq.locationDescription}</div>
            <div style="font-size:11px;color:#64748B;margin-top:6px">
              <b>Depth:</b> ${eq.depthKm.toFixed(1)} km<br/>
              <b>Coords:</b> ${eq.latitude.toFixed(2)}°N, ${eq.longitude.toFixed(2)}°E<br/>
              <b>Time:</b> ${new Date(eq.occurredAt).toLocaleString("en-PH")}
            </div>
          </div>`,
        );
        marker.addTo(group);
      });
    } else if (activeLayer === "volcano") {
      volcanoes.forEach((v) => {
        const level = v.latestBulletin?.alertLevel ?? 0;
        const color = getAlertColor(level);
        const icon = L.divIcon({
          className: "sirgrams-volcano-pin",
          html: `<div style="width:0;height:0;border-left:10px solid transparent;border-right:10px solid transparent;border-bottom:18px solid ${color};filter:drop-shadow(0 2px 4px rgba(0,0,0,0.5));"></div>`,
          iconSize: [20, 18],
          iconAnchor: [10, 18],
        });
        const marker = L.marker([v.latitude, v.longitude], { icon });
        marker.bindPopup(
          `<div style="font-family:'Google Sans',system-ui,sans-serif;min-width:190px">
            <div style="font-weight:800;font-size:14px;color:#0F172A">${v.name} Volcano — Level ${level}</div>
            <div style="font-size:12px;color:#475569;margin-top:4px">${v.latestBulletin?.alertDescription ?? "Monitored"}</div>
            <div style="font-size:11px;color:#64748B;margin-top:6px">
              <b>Province:</b> ${v.province}<br/>
              <b>Volcanic Quakes:</b> ${v.latestBulletin?.volcanicEarthquakeCount ?? "N/A"}<br/>
              <b>SO₂ Flux:</b> ${v.latestBulletin?.sulfurDioxideTonnesPerDay ?? "N/A"} t/day
            </div>
          </div>`,
        );
        marker.addTo(group);
      });
    } else if (activeLayer === "typhoon") {
      const parseBearingDeg = (rawDir: string): number => {
        const d = (rawDir || "").trim().toUpperCase().replace(/[^A-Z]/g, "");
        const map: Record<string, number> = {
          N: 0, NORTH: 0,
          NNE: 22.5, NORTHNORTHEAST: 22.5,
          NE: 45, NORTHEAST: 45,
          ENE: 67.5, EASTNORTHEAST: 67.5,
          E: 90, EAST: 90,
          ESE: 112.5, EASTSOUTHEAST: 112.5,
          SE: 135, SOUTHEAST: 135,
          SSE: 157.5, SOUTHSOUTHEAST: 157.5,
          S: 180, SOUTH: 180,
          SSW: 202.5, SOUTHSOUTHWEST: 202.5,
          SW: 225, SOUTHWEST: 225,
          WSW: 247.5, WESTSOUTHWEST: 247.5,
          W: 270, WEST: 270,
          WNW: 292.5, WESTNORTHWEST: 292.5,
          NW: 315, NORTHWEST: 315,
          NNW: 337.5, NORTHNORTHWEST: 337.5,
        };
        return map[d] ?? 292.5;
      };

      const getIntensityCode = (kph: number): string => {
        if (kph >= 185) return "ST";
        if (kph >= 118) return "T";
        if (kph >= 62) return "S";
        return "D";
      };

      const formatForecastLabel = (baseIso: string, addHours: number): string => {
        const base = new Date(baseIso);
        const dt = Number.isNaN(base.getTime())
          ? new Date(Date.now() + addHours * 3600000)
          : new Date(base.getTime() + addHours * 3600000);
        return dt.toLocaleString("en-PH", {
          hour: "numeric",
          hour12: true,
          day: "numeric",
          month: "short",
        });
      };

      typhoons.forEach((t) => {
        // Outer strong-wind radius (yellow, PAGASA style) + inner storm-force radius (red)
        L.circle([t.latitude, t.longitude], {
          radius: 140000,
          color: "#EAB308",
          weight: 2,
          fillColor: "#FACC15",
          fillOpacity: 0.16,
        }).addTo(group);

        L.circle([t.latitude, t.longitude], {
          radius: 55000,
          color: "#DC2626",
          weight: 2,
          fillColor: "#EF4444",
          fillOpacity: 0.18,
        }).addTo(group);

        // Compute PAGASA-style 12h / 24h / 36h / 48h / 72h forecast points + cone of uncertainty
        const bearingRad = (parseBearingDeg(t.movementDirection) * Math.PI) / 180;
        const speedKph = Math.max(8, t.movementSpeedKph || 15);
        const forecastHours = [0, 12, 24, 36, 48, 72];
        const trackPts: { lat: number; lng: number; hrs: number; coneDeg: number }[] =
          forecastHours.map((hrs) => {
            const distKm = speedKph * hrs;
            const dLat = (distKm * Math.cos(bearingRad)) / 111.0;
            const cosLat = Math.max(0.25, Math.cos((t.latitude * Math.PI) / 180));
            const dLng = (distKm * Math.sin(bearingRad)) / (111.0 * cosLat);
            // Cone of uncertainty expands from 0.25° at 0h to ~1.65° at 72h
            const coneDeg = 0.22 + (hrs / 72) * 1.45;
            return {
              lat: t.latitude + dLat,
              lng: t.longitude + dLng,
              hrs,
              coneDeg,
            };
          });

        // Build cone polygon (left edge forward, right edge backward)
        const perpRad = bearingRad + Math.PI / 2;
        const leftEdge: [number, number][] = [];
        const rightEdge: [number, number][] = [];
        trackPts.forEach((p) => {
          const cosLat = Math.max(0.25, Math.cos((p.lat * Math.PI) / 180));
          const offLat = p.coneDeg * Math.cos(perpRad);
          const offLng = (p.coneDeg * Math.sin(perpRad)) / cosLat;
          leftEdge.push([p.lat + offLat, p.lng + offLng]);
          rightEdge.unshift([p.lat - offLat, p.lng - offLng]);
        });

        L.polygon([...leftEdge, ...rightEdge], {
          color: "#334155",
          weight: 1.5,
          fillColor: "#94A3B8",
          fillOpacity: 0.28,
        }).addTo(group);

        // Solid dark PAGASA forecast track line
        L.polyline(
          trackPts.map((p) => [p.lat, p.lng] as [number, number]),
          {
            color: "#0F172A",
            weight: 2.5,
          },
        ).addTo(group);

        const code = getIntensityCode(t.maximumSustainedWindKph);
        const badgeTag = t.isSample ? "DEMO" : "LIVE";

        // Forecast nodes along the track (+12h, +24h, +36h, +48h, +72h)
        trackPts.slice(1).forEach((p) => {
          const nodeIcon = L.divIcon({
            className: "sirgrams-track-node",
            html: `<div style="width:20px;height:20px;border-radius:10px;background:#0F172A;border:2px solid #FFFFFF;color:#FFFFFF;font-family:'Google Sans',system-ui,sans-serif;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 4px rgba(0,0,0,0.4)">${code}</div>`,
            iconSize: [20, 20],
            iconAnchor: [10, 10],
          });
          const nodeMarker = L.marker([p.lat, p.lng], { icon: nodeIcon });
          const timeLbl = formatForecastLabel(t.observedAt, p.hrs);
          if (p.hrs === 24 || p.hrs === 48 || p.hrs === 72) {
            nodeMarker.bindTooltip(
              `<span style="font-family:'Google Sans',system-ui,sans-serif;font-size:10px;font-weight:700;color:#0F172A">+${p.hrs}h • ${timeLbl}</span>`,
              { permanent: true, direction: "right", offset: [10, 0] },
            );
          }
          nodeMarker.bindPopup(
            `<div style="font-family:'Google Sans',system-ui,sans-serif;min-width:170px">
              <div style="font-weight:800;font-size:13px;color:#0F172A">Forecast +${p.hrs}h (${timeLbl})</div>
              <div style="font-size:11px;color:#475569;margin-top:4px">
                Projected Track of Typhoon ${t.name}<br/>
                <b>Est. Pos:</b> ${p.lat.toFixed(2)}°N, ${p.lng.toFixed(2)}°E
              </div>
            </div>`,
          );
          nodeMarker.addTo(group);
        });

        // Current Storm Eye with PAGASA Intensity Badge
        const eyeIcon = L.divIcon({
          className: "sirgrams-typhoon-eye",
          html: `<div style="width:24px;height:24px;border-radius:12px;background:#DC2626;border:2.5px solid #FFFFFF;color:#FFFFFF;font-family:'Google Sans',system-ui,sans-serif;font-size:11px;font-weight:900;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(220,38,38,0.6)">${code}</div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });
        const eye = L.marker([t.latitude, t.longitude], { icon: eyeIcon });
        eye.bindTooltip(
          `<div style="font-family:'Google Sans',system-ui,sans-serif;font-weight:800;font-size:11px;color:#0F172A;line-height:1.25">
            Typhoon ${t.name} <span style="color:#DC2626">[${badgeTag}]</span><br/>
            <span style="font-weight:600;color:#475569">${Math.round(t.maximumSustainedWindKph)} km/h • ${t.movementDirection} ${Math.round(t.movementSpeedKph)} km/h</span>
          </div>`,
          {
            permanent: true,
            direction: "bottom",
            offset: [0, 14],
          },
        );
        eye.bindPopup(
          `<div style="font-family:'Google Sans',system-ui,sans-serif;min-width:195px">
            <div style="font-weight:800;font-size:14px;color:#0F172A">Typhoon ${t.name} (${badgeTag})</div>
            <div style="font-size:12px;color:#475569;margin-top:4px">Moving ${t.movementDirection} at ${Math.round(t.movementSpeedKph)} km/h</div>
            <div style="font-size:11px;color:#64748B;margin-top:6px">
              <b>Max Winds:</b> ${Math.round(t.maximumSustainedWindKph)} km/h<br/>
              <b>Gusts:</b> ${Math.round(t.gustinessKph)} km/h<br/>
              <b>Coords:</b> ${t.latitude.toFixed(2)}°N, ${t.longitude.toFixed(2)}°E
            </div>
          </div>`,
        );
        eye.addTo(group);
      });
    } else if (activeLayer === "flood") {
      floodRisks.forEach((b) => {
        const coords = BASIN_COORDS[b.basinCode];
        if (!coords) return;
        const color = getFloodColor(b.riskLevel);
        const marker = L.circleMarker(coords, {
          radius: b.riskLevel === "LOW" ? 7 : 11,
          color: "#FFFFFF",
          weight: 1.5,
          fillColor: color,
          fillOpacity: 0.85,
        });
        marker.bindPopup(
          `<div style="font-family:'Google Sans',system-ui,sans-serif;min-width:185px">
            <div style="font-weight:800;font-size:14px;color:#0F172A">${b.basinName} River Basin</div>
            <div style="font-size:12px;color:#475569;margin-top:4px">PAGASA: <b>${b.status}</b></div>
            <div style="font-size:11px;color:#64748B;margin-top:6px">
              <b>Risk Level:</b> ${b.riskLevel}<br/>
              <b>Rainfall Advisory:</b> ${b.rainfallAdvisoryLevel}
            </div>
          </div>`,
        );
        marker.addTo(group);
      });
    } else if (activeLayer === "rainfall") {
      rainfallPoints.forEach((pt) => {
        const color =
          pt.advisoryLevel === "RED"
            ? PANAHON_TOKENS.crit
            : pt.advisoryLevel === "ORANGE"
              ? PANAHON_TOKENS.high
              : pt.advisoryLevel === "YELLOW"
                ? PANAHON_TOKENS.warn
                : PANAHON_TOKENS.accent;
        const radius =
          pt.rainMmPerHr > 0 ? Math.min(18, 8 + pt.rainMmPerHr * 0.4) : 7;
        const marker = L.circleMarker([pt.latitude, pt.longitude], {
          radius,
          color: "#FFFFFF",
          weight: 1.5,
          fillColor: color,
          fillOpacity: 0.85,
        });
        marker.bindPopup(
          `<div style="font-family:'Google Sans',system-ui,sans-serif;min-width:190px">
            <div style="font-weight:800;font-size:14px;color:#0F172A">${pt.city} — ${pt.rainMmPerHr.toFixed(1)} mm/hr</div>
            <div style="font-size:12px;color:#475569;margin-top:4px;text-transform:capitalize">${pt.condition} • PAGASA: <b>${pt.advisoryLevel}</b></div>
            <div style="font-size:11px;color:#64748B;margin-top:6px">
              <b>Temp:</b> ${pt.temperatureC}°C • <b>Humidity:</b> ${pt.humidityPct}%<br/>
              <b>Wind:</b> ${pt.windKph} km/h<br/>
              <b>Source:</b> OpenWeatherMap
            </div>
          </div>`,
        );
        marker.addTo(group);
      });
    }
  }, [
    activeLayer,
    earthquakes,
    floodRisks,
    rainfallPoints,
    ready,
    typhoons,
    volcanoes,
  ]);

  // Fly directly to a specific disaster clicked from /alerts
  useEffect(() => {
    if (!ready || !mapRef.current || !focusTarget) return;
    if (
      typeof focusTarget.lat === 'number' &&
      typeof focusTarget.lng === 'number' &&
      !Number.isNaN(focusTarget.lat) &&
      !Number.isNaN(focusTarget.lng)
    ) {
      mapRef.current.flyTo([focusTarget.lat, focusTarget.lng], 9, { duration: 0.9 });
      return;
    }
    const label = focusTarget.label?.trim().toLowerCase();
    if (!label) return;
    const basinCoords = BASIN_COORDS[label];
    if (basinCoords) {
      mapRef.current.flyTo(basinCoords, 9, { duration: 0.9 });
      return;
    }
    const placeMatch = Object.entries(PH_PLACES).find(
      ([key]) => key.includes(label) || label.includes(key)
    );
    if (placeMatch) {
      const [lat, lng, zoom] = placeMatch[1];
      mapRef.current.flyTo([lat, lng], zoom, { duration: 0.9 });
    }
  }, [focusTarget, ready]);

  // Smooth fly-to when user types a Philippine location/volcano/basin in searchQuery
  useEffect(() => {
    if (!ready || !mapRef.current) return;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return;

    const match = Object.entries(PH_PLACES).find(
      ([key]) => key.includes(q) || q.includes(key),
    );
    if (match) {
      const [lat, lng, zoom] = match[1];
      mapRef.current.flyTo([lat, lng], zoom, { duration: 0.8 });
      return;
    }

    const eqMatch = earthquakes.find((e) =>
      e.locationDescription.toLowerCase().includes(q),
    );
    if (eqMatch) {
      mapRef.current.flyTo([eqMatch.latitude, eqMatch.longitude], 9, {
        duration: 0.8,
      });
    }
  }, [earthquakes, ready, searchQuery]);

  const handleRecenter = useCallback(() => {
    if (!mapRef.current) return;
    mapRef.current.invalidateSize();
    mapRef.current.flyToBounds(PH_ARCHIPELAGO_BOUNDS, {
      padding: [24, 24],
      duration: 0.7,
    });
  }, []);

  const barBg = isDark
    ? PANAHON_TOKENS.hudSurface
    : "rgba(255, 255, 255, 0.94)";
  const barBorder = isDark ? PANAHON_TOKENS.hudBorder : colors.border;
  const activeBg = isDark ? PANAHON_TOKENS.accentSoft : "#0F172A";
  const activeText = "#FFFFFF";
  const inactiveText = isDark ? PANAHON_TOKENS.hudDim : colors.textSecondary;

  return (
    <View style={styles.root}>
      <div
        ref={containerRef}
        style={{
          width: "100%",
          height: "100%",
          backgroundColor: colors.background,
        }}
      />

      {/* Floating Basemap + PAR + Recenter Switcher (Lifts above threat card when open) */}
      {!compact && (
      <View
        style={[
          styles.basemapBar,
          {
            backgroundColor: barBg,
            borderColor: barBorder,
            bottom: bottomOffset > 0 ? bottomOffset + 8 : 92,
          },
        ]}
      >
        <Pressable
          onPress={handleRecenter}
          accessibilityRole="button"
          accessibilityLabel="Recenter map on the Philippines"
          style={styles.recenterBtn}
        >
          <Ionicons
            name="locate"
            size={14}
            color={isDark ? "#4A9EFF" : "#0284C7"}
          />
        </Pressable>
        <Pressable
          onPress={() => setShowPar((prev) => !prev)}
          style={[styles.basemapBtn, showPar && { backgroundColor: activeBg }]}
        >
          <Text
            style={[
              styles.basemapText,
              { color: showPar ? activeText : inactiveText },
            ]}
          >
            PAR
          </Text>
        </Pressable>
        {(["osm", "dark", "satellite"] as BasemapKey[]).map((key) => {
          const active = basemap === key;
          return (
            <Pressable
              key={key}
              onPress={() => setBasemap(key)}
              style={[
                styles.basemapBtn,
                active && { backgroundColor: activeBg },
              ]}
            >
              <Text
                style={[
                  styles.basemapText,
                  { color: active ? activeText : inactiveText },
                ]}
              >
                {BASEMAPS[key].label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    width: "100%",
    height: "100%",
    position: "relative",
  },
  basemapBar: {
    position: "absolute",
    right: 12,
    bottom: 92,
    zIndex: 500,
    flexDirection: "row",
    backgroundColor: PANAHON_TOKENS.hudSurface,
    borderWidth: 1,
    borderColor: PANAHON_TOKENS.hudBorder,
    borderRadius: PANAHON_TOKENS.radiusSm,
    padding: 3,
    gap: 3,
  },
  basemapBtn: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 4,
  },
  recenterBtn: {
    paddingHorizontal: 7,
    paddingVertical: 5,
    borderRadius: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  basemapBtnActive: {
    backgroundColor: PANAHON_TOKENS.accentSoft,
  },
  basemapText: {
    fontSize: 11,
    fontWeight: "700",
    color: PANAHON_TOKENS.hudDim,
  },
  basemapTextActive: {
    color: PANAHON_TOKENS.hudText,
  },
});
