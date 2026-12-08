import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  Pressable,
  ActivityIndicator,
  Animated,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';

import { SirgramsHeader } from '@/components/sirgrams/SirgramsHeader';
import { SirgramsBottomNav } from '@/components/sirgrams/SirgramsBottomNav';
import { LiveAdvisoryBar } from '@/components/sirgrams/LiveAdvisoryBar';
import { HazardLegendBar } from '@/components/sirgrams/HazardLegendBar';
import { WindyForecastModal } from '@/components/sirgrams/WindyForecastModal';
import {
  PhilippineLeafletMap,
  MapLayerKey,
} from '@/components/sirgrams/PhilippineLeafletMap';
import { PANAHON_TOKENS } from '@/constants/panahonTokens';
import { useAppTheme } from '@/context/ThemeContext';
import {
  AlertNotificationDto,
  EarthquakeDto,
  FloodRiskDto,
  OpenWeatherRainfallPoint,
  TyphoonDto,
  VolcanoDto,
  fetchActiveTyphoons,
  fetchFloodRisks,
  fetchNotifications,
  fetchPhilippinesRainfall,
  fetchRecentEarthquakes,
  fetchVolcanoStatuses,
  formatApiError,
} from '@/services/sirgramsApi';

type HazardType = 'Typhoons' | 'Volcanoes' | 'Floods' | 'Earthquakes' | 'Rainfall';

const HAZARD_PILLS: HazardType[] = ['Earthquakes', 'Volcanoes', 'Floods', 'Typhoons', 'Rainfall'];

const HAZARD_TO_LAYER: Record<HazardType, MapLayerKey> = {
  Typhoons: 'typhoon',
  Volcanoes: 'volcano',
  Rainfall: 'rainfall',
  Floods: 'flood',
  Earthquakes: 'earthquake',
};

const LAYER_TO_HAZARD: Record<MapLayerKey, HazardType> = {
  typhoon: 'Typhoons',
  volcano: 'Volcanoes',
  rainfall: 'Rainfall',
  flood: 'Floods',
  earthquake: 'Earthquakes',
};

const LAYER_META: Record<
  HazardType,
  { icon: React.ComponentProps<typeof MaterialCommunityIcons>['name']; color: string }
> = {
  Typhoons: { icon: 'weather-hurricane', color: '#DC2626' },
  Volcanoes: { icon: 'volcano', color: '#EA580C' },
  Floods: { icon: 'home-flood', color: '#D97706' },
  Earthquakes: { icon: 'pulse', color: '#7C3AED' },
  Rainfall: { icon: 'weather-pouring', color: '#0284C7' },
};

interface ThreatCardModel {
  marquee: string;
  badge: string;
  badgeBg: string;
  badgeColor: string;
  timestamp: string;
  title: string;
  subtitle: string;
  col1Label: string;
  col1Value: string;
  col2Label: string;
  col2Value: string;
}

function formatPht(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return `${date.toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit', hour12: true })} PHT`;
}

export default function MapScreen() {
  const router = useRouter();
  const { colors, isDark } = useAppTheme();
  const { width } = useWindowDimensions();
  const isWide = width >= 768;
  const params = useLocalSearchParams<{
    hazard?: string;
    lat?: string;
    lng?: string;
    focus?: string;
  }>();
  const focusTarget = useMemo(() => {
    const parsedLat = params.lat ? Number(params.lat) : undefined;
    const parsedLng = params.lng ? Number(params.lng) : undefined;
    if (
      (parsedLat !== undefined && !Number.isNaN(parsedLat) && parsedLng !== undefined && !Number.isNaN(parsedLng)) ||
      params.focus
    ) {
      return { lat: parsedLat, lng: parsedLng, label: params.focus };
    }
    return null;
  }, [params.focus, params.lat, params.lng]);
  const [selectedHazard, setSelectedHazard] = useState<HazardType>('Earthquakes');
  const [focusedLabel, setFocusedLabel] = useState<string | null>(params.focus ?? null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showThreatCard, setShowThreatCard] = useState(true);
  const [showLegend, setShowLegend] = useState(false);
  const [windyModalVisible, setWindyModalVisible] = useState(false);

  // Windy-style expandable layer switcher (merged from origin/main)
  const [layerMenuOpen, setLayerMenuOpen] = useState(false);
  const [threatCardHeight, setThreatCardHeight] = useState(0);
  const menuAnim = useRef(new Animated.Value(0)).current;

  const [typhoons, setTyphoons] = useState<TyphoonDto[]>([]);
  const [earthquakes, setEarthquakes] = useState<EarthquakeDto[]>([]);
  const [volcanoes, setVolcanoes] = useState<VolcanoDto[]>([]);
  const [floodRisks, setFloodRisks] = useState<FloodRiskDto[]>([]);
  const [rainfallPoints, setRainfallPoints] = useState<OpenWeatherRainfallPoint[]>([]);
  const [criticalAlerts, setCriticalAlerts] = useState<AlertNotificationDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [typhoonError, setTyphoonError] = useState<string | null>(null);
  const [earthquakeError, setEarthquakeError] = useState<string | null>(null);
  const [volcanoError, setVolcanoError] = useState<string | null>(null);
  const [floodError, setFloodError] = useState<string | null>(null);
  const [rainfallError, setRainfallError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      setLoading(true);
      setTyphoonError(null);
      setEarthquakeError(null);
      setVolcanoError(null);
      setFloodError(null);
      setRainfallError(null);
      const [typRes, eqRes, volRes, floodRes, rainRes, critRes] = await Promise.allSettled([
        fetchActiveTyphoons(10, controller.signal),
        fetchRecentEarthquakes(25, controller.signal),
        fetchVolcanoStatuses(controller.signal),
        fetchFloodRisks(undefined, controller.signal),
        fetchPhilippinesRainfall(controller.signal),
        fetchNotifications({ severity: 'CRITICAL', limit: 5 }, controller.signal),
      ]);
      if (controller.signal.aborted) return;

      if (critRes.status === 'fulfilled') {
        setCriticalAlerts(critRes.value);
      } else {
        setCriticalAlerts([]);
      }

      if (typRes.status === 'fulfilled') {
        setTyphoons(typRes.value);
      } else {
        setTyphoons([]);
        setTyphoonError(formatApiError(typRes.reason));
      }

      if (eqRes.status === 'fulfilled') {
        setEarthquakes(eqRes.value);
      } else {
        setEarthquakes([]);
        setEarthquakeError(formatApiError(eqRes.reason));
      }

      if (volRes.status === 'fulfilled') {
        setVolcanoes(volRes.value);
      } else {
        setVolcanoes([]);
        setVolcanoError(formatApiError(volRes.reason));
      }

      if (floodRes.status === 'fulfilled') {
        setFloodRisks(floodRes.value);
      } else {
        setFloodRisks([]);
        setFloodError(formatApiError(floodRes.reason));
      }

      if (rainRes.status === 'fulfilled') {
        setRainfallPoints(rainRes.value);
      } else {
        setRainfallPoints([]);
        setRainfallError(formatApiError(rainRes.reason));
      }

      setLoading(false);
    })();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (params.hazard && HAZARD_PILLS.includes(params.hazard as HazardType)) {
      setSelectedHazard(params.hazard as HazardType);
      setShowThreatCard(true);
    }
    setFocusedLabel(params.focus ?? null);
  }, [params.hazard, params.focus]);

  const handleSelectHazard = (hazard: HazardType) => {
    setSelectedHazard(hazard);
    setFocusedLabel(null);
    setShowThreatCard(true);
  };

  const toggleLayerMenu = (open?: boolean) => {
    const next = open ?? !layerMenuOpen;
    setLayerMenuOpen(next);
    Animated.timing(menuAnim, {
      toValue: next ? 1 : 0,
      duration: 180,
      useNativeDriver: true,
    }).start();
  };

  const activeThreat = useMemo<ThreatCardModel>(() => {
    const focusKey = focusedLabel?.trim().toLowerCase() ?? '';

    if (selectedHazard === 'Typhoons') {
      if (typhoonError) {
        return {
          marquee: `TYPHOON API ERROR — ${typhoonError}`,
          badge: 'API ERROR',
          badgeBg: '#FEE2E2',
          badgeColor: '#DC2626',
          timestamp: 'ERROR',
          title: 'Failed to load typhoons',
          subtitle: typhoonError,
          col1Label: 'ENDPOINT',
          col1Value: '/api/typhoons',
          col2Label: 'STATUS',
          col2Value: 'FAILED',
        };
      }
      const primary =
        (focusKey &&
          typhoons.find((t) => t.name.toLowerCase().includes(focusKey))) ||
        typhoons[0];
      if (!primary) {
        return {
          marquee: 'NO ACTIVE TYPHOONS RECORDED IN DATABASE',
          badge: 'ALL CLEAR',
          badgeBg: '#E0F2FE',
          badgeColor: '#0284C7',
          timestamp: 'LIVE',
          title: 'No Active Typhoons',
          subtitle: 'GET /api/typhoons returned 0 active tropical cyclones.',
          col1Label: 'ACTIVE COUNT',
          col1Value: '0',
          col2Label: 'SOURCE',
          col2Value: 'SirGRAMS.API',
        };
      }
      return {
        marquee: `TYPHOON ${primary.name.toUpperCase()} — MAX WINDS ${Math.round(primary.maximumSustainedWindKph)} KM/H • MOVING ${primary.movementDirection.toUpperCase()}`,
        badge: primary.isSample ? 'DEMO TYPHOON' : 'ACTIVE THREAT',
        badgeBg: '#FEE2E2',
        badgeColor: '#DC2626',
        timestamp: formatPht(primary.observedAt),
        title: `Typhoon ${primary.name}`,
        subtitle: `${primary.latitude.toFixed(2)}°N, ${primary.longitude.toFixed(2)}°E • Moving ${primary.movementDirection} at ${Math.round(primary.movementSpeedKph)} km/h`,
        col1Label: 'MAX WINDS',
        col1Value: `${Math.round(primary.maximumSustainedWindKph)} km/h`,
        col2Label: 'GUSTINESS',
        col2Value: `${Math.round(primary.gustinessKph)} km/h`,
      };
    }

    if (selectedHazard === 'Earthquakes') {
      if (earthquakeError) {
        return {
          marquee: `EARTHQUAKE API ERROR — ${earthquakeError}`,
          badge: 'API ERROR',
          badgeBg: '#FEE2E2',
          badgeColor: '#DC2626',
          timestamp: 'ERROR',
          title: 'Failed to load earthquakes',
          subtitle: earthquakeError,
          col1Label: 'ENDPOINT',
          col1Value: '/api/earthquakes',
          col2Label: 'STATUS',
          col2Value: 'FAILED',
        };
      }
      const latest =
        (focusKey &&
          earthquakes.find((e) =>
            e.locationDescription.toLowerCase().includes(focusKey)
          )) ||
        earthquakes[0];
      if (!latest) {
        return {
          marquee: 'NO EARTHQUAKE EVENTS RECORDED IN DATABASE',
          badge: 'NO EVENTS',
          badgeBg: '#E0F2FE',
          badgeColor: '#0284C7',
          timestamp: 'LIVE',
          title: 'No Earthquakes Recorded',
          subtitle: 'GET /api/earthquakes returned 0 recent seismic events.',
          col1Label: 'EVENTS',
          col1Value: '0',
          col2Label: 'SOURCE',
          col2Value: 'SirGRAMS.API',
        };
      }
      return {
        marquee: `PHIVOLCS SEISMIC EVENT — M ${latest.magnitude.toFixed(1)} • ${latest.locationDescription.toUpperCase()}`,
        badge: 'SEISMIC LIVE',
        badgeBg: '#FEE2E2',
        badgeColor: '#DC2626',
        timestamp: formatPht(latest.occurredAt),
        title: `M ${latest.magnitude.toFixed(1)} — ${latest.locationDescription}`,
        subtitle: `${latest.latitude.toFixed(2)}°N, ${latest.longitude.toFixed(2)}°E • ${earthquakes.length} recent events`,
        col1Label: 'MAGNITUDE',
        col1Value: `${latest.magnitude.toFixed(1)} Mw`,
        col2Label: 'DEPTH',
        col2Value: `${latest.depthKm.toFixed(1)} km`,
      };
    }

    if (selectedHazard === 'Volcanoes') {
      if (volcanoError) {
        return {
          marquee: `VOLCANO API ERROR — ${volcanoError}`,
          badge: 'API ERROR',
          badgeBg: '#FEE2E2',
          badgeColor: '#DC2626',
          timestamp: 'ERROR',
          title: 'Failed to load volcanoes',
          subtitle: volcanoError,
          col1Label: 'ENDPOINT',
          col1Value: '/api/volcanoes',
          col2Label: 'STATUS',
          col2Value: 'FAILED',
        };
      }
      const matchedVolcano = focusKey
        ? volcanoes.find(
            (v) =>
              v.name.toLowerCase() === focusKey ||
              v.code.toLowerCase() === focusKey ||
              v.name.toLowerCase().includes(focusKey)
          )
        : undefined;
      const highest =
        matchedVolcano ??
        [...volcanoes].sort(
          (a, b) => (b.latestBulletin?.alertLevel ?? -1) - (a.latestBulletin?.alertLevel ?? -1)
        )[0];
      if (!highest) {
        return {
          marquee: 'NO VOLCANO BULLETINS RECORDED',
          badge: 'NO DATA',
          badgeBg: '#E0F2FE',
          badgeColor: '#0284C7',
          timestamp: 'LIVE',
          title: 'No Volcanoes Loaded',
          subtitle: 'GET /api/volcanoes returned 0 monitored volcanoes.',
          col1Label: 'VOLCANOES',
          col1Value: '0',
          col2Label: 'SOURCE',
          col2Value: 'PHIVOLCS',
        };
      }
      const level = highest.latestBulletin?.alertLevel ?? 0;
      return {
        marquee: `PHIVOLCS VOLCANO ALERT — ${highest.name.toUpperCase()} AT ALERT LEVEL ${level} (${highest.province.toUpperCase()})`,
        badge: level >= 3 ? 'CRITICAL UNREST' : level === 2 ? 'INCREASED UNREST' : 'MONITORED',
        badgeBg: level >= 3 ? '#FEE2E2' : level === 2 ? '#FFEDD5' : '#FEF3C7',
        badgeColor: level >= 3 ? '#DC2626' : level === 2 ? '#C2410C' : '#B45309',
        timestamp: highest.latestBulletin?.bulletinDate ?? 'LIVE',
        title: `${highest.name} Volcano — Level ${level}`,
        subtitle: highest.latestBulletin?.alertDescription ?? highest.province,
        col1Label: 'SO₂ FLUX',
        col1Value:
          highest.latestBulletin?.sulfurDioxideTonnesPerDay != null
            ? `${highest.latestBulletin.sulfurDioxideTonnesPerDay} t/d`
            : 'N/A',
        col2Label: 'VOLC. QUAKES',
        col2Value:
          highest.latestBulletin?.volcanicEarthquakeCount != null
            ? `${highest.latestBulletin.volcanicEarthquakeCount}`
            : 'N/A',
      };
    }

    if (selectedHazard === 'Floods') {
      if (floodError) {
        return {
          marquee: `FLOOD API ERROR — ${floodError}`,
          badge: 'API ERROR',
          badgeBg: '#FEE2E2',
          badgeColor: '#DC2626',
          timestamp: 'ERROR',
          title: 'Failed to load flood basins',
          subtitle: floodError,
          col1Label: 'ENDPOINT',
          col1Value: '/api/floods',
          col2Label: 'STATUS',
          col2Value: 'FAILED',
        };
      }
      const topBasin =
        (focusKey &&
          floodRisks.find(
            (b) =>
              b.basinCode.toLowerCase() === focusKey ||
              b.basinName.toLowerCase().includes(focusKey)
          )) ||
        floodRisks[0];
      if (!topBasin) {
        return {
          marquee: 'NO PAGASA FLOOD BASIN RECORDS SYNCED YET',
          badge: 'NO DATA',
          badgeBg: '#E0F2FE',
          badgeColor: '#0284C7',
          timestamp: 'LIVE',
          title: 'No Flood Basins Synced',
          subtitle: 'GET /api/floods returned 0 river basins. Pull down on Alerts to refresh.',
          col1Label: 'BASINS',
          col1Value: '0',
          col2Label: 'SOURCE',
          col2Value: 'PAGASA',
        };
      }
      const elevated = floodRisks.filter((b) => b.riskLevel !== 'LOW').length;
      return {
        marquee: `PAGASA FLOOD MONITORING — ${topBasin.basinName.toUpperCase()}: ${topBasin.status.toUpperCase()} (${floodRisks.length} MAJOR RIVER BASINS)`,
        badge: topBasin.riskLevel === 'LOW' ? 'PAGASA LIVE' : `${topBasin.riskLevel} FLOOD RISK`,
        badgeBg: topBasin.riskLevel === 'LOW' ? '#E0F2FE' : '#FEF3C7',
        badgeColor: topBasin.riskLevel === 'LOW' ? '#0284C7' : '#B45309',
        timestamp: formatPht(topBasin.observedAt),
        title: `${topBasin.basinName} River Basin`,
        subtitle: `Status: ${topBasin.status} • ${elevated} of ${floodRisks.length} basins elevated`,
        col1Label: 'RISK LEVEL',
        col1Value: topBasin.riskLevel,
        col2Label: 'RAINFALL ADV.',
        col2Value: topBasin.rainfallAdvisoryLevel,
      };
    }

    if (rainfallError) {
      return {
        marquee: `OPENWEATHERMAP RAINFALL — ${rainfallError.toUpperCase()}`,
        badge: 'API KEY NEEDED',
        badgeBg: '#FEF3C7',
        badgeColor: '#B45309',
        timestamp: 'OWM',
        title: 'OpenWeatherMap Rainfall',
        subtitle: rainfallError,
        col1Label: 'SOURCE',
        col1Value: 'OpenWeatherMap',
        col2Label: 'STATUS',
        col2Value: 'CONFIG',
      };
    }

    const peakRain = rainfallPoints[0];
    if (!peakRain) {
      return {
        marquee: 'OPENWEATHERMAP LIVE PRECIPITATION RADAR — NO STATION READINGS',
        badge: 'LIVE RADAR',
        badgeBg: '#E0F2FE',
        badgeColor: '#0284C7',
        timestamp: 'LIVE',
        title: 'No Rainfall Readings',
        subtitle: 'OpenWeatherMap returned 0 station readings.',
        col1Label: 'PEAK RAINFALL',
        col1Value: '0.0 mm/hr',
        col2Label: 'STATIONS',
        col2Value: '0',
      };
    }

    return {
      marquee: `OPENWEATHERMAP RAINFALL — ${peakRain.city.toUpperCase()}: ${peakRain.rainMmPerHr.toFixed(1)} MM/HR (${peakRain.condition.toUpperCase()})`,
      badge: peakRain.advisoryLevel === 'NONE' ? 'OWM LIVE' : `${peakRain.advisoryLevel} RAINFALL`,
      badgeBg:
        peakRain.advisoryLevel === 'RED'
          ? '#FEE2E2'
          : peakRain.advisoryLevel === 'ORANGE'
            ? '#FFEDD5'
            : peakRain.advisoryLevel === 'YELLOW'
              ? '#FEF9C3'
              : '#E0F2FE',
      badgeColor:
        peakRain.advisoryLevel === 'RED'
          ? '#DC2626'
          : peakRain.advisoryLevel === 'ORANGE'
            ? '#C2410C'
            : peakRain.advisoryLevel === 'YELLOW'
              ? '#A16207'
              : '#0284C7',
      timestamp: formatPht(peakRain.observedAt),
      title: `${peakRain.city} — ${peakRain.rainMmPerHr.toFixed(1)} mm/hr`,
      subtitle: `${peakRain.condition} • ${peakRain.temperatureC}°C • Humidity ${peakRain.humidityPct}%`,
      col1Label: 'PEAK RAINFALL',
      col1Value: `${peakRain.rainMmPerHr.toFixed(1)} mm/hr`,
      col2Label: 'WIND SPEED',
      col2Value: `${peakRain.windKph} km/h`,
    };
  }, [
    earthquakeError,
    earthquakes,
    floodError,
    floodRisks,
    focusedLabel,
    rainfallError,
    rainfallPoints,
    selectedHazard,
    typhoonError,
    typhoons,
    volcanoError,
    volcanoes,
  ]);

  const activeLayerMeta = LAYER_META[selectedHazard];
  const layerCounts: Partial<Record<HazardType, number>> = {
    Earthquakes: earthquakes.length,
    Volcanoes: volcanoes.length,
    Floods: floodRisks.length,
    Typhoons: typhoons.length,
    Rainfall: rainfallPoints.length,
  };

  // When the threat card is open on mobile, lift the basemap bar above it and keep the Windy dot above that
  const mobileThreatOffset = !isWide && showThreatCard && threatCardHeight > 0 ? 16 + threatCardHeight + 4 : 0;
  const layerSwitcherBottom = isWide
    ? 140
    : mobileThreatOffset > 0
      ? mobileThreatOffset + 54
      : 140;

  const hudSurfaceBg = isDark ? PANAHON_TOKENS.hudSurface : 'rgba(255, 255, 255, 0.94)';
  const hudBorderCol = isDark ? PANAHON_TOKENS.hudBorder : colors.border;
  const hudTextCol = isDark ? PANAHON_TOKENS.hudText : colors.text;
  const hudMutedCol = isDark ? PANAHON_TOKENS.hudDim : colors.textMuted;

  const criticalMarqueeText = useMemo(() => {
    const messages: string[] = [];

    for (const alert of criticalAlerts) {
      messages.push(`${alert.title.toUpperCase()} (${alert.region.toUpperCase()})`);
    }

    for (const v of volcanoes) {
      const level = v.latestBulletin?.alertLevel ?? 0;
      if (level >= 3) {
        messages.push(
          `CRITICAL VOLCANO: ${v.name.toUpperCase()} ALERT LEVEL ${level} (${v.province.toUpperCase()})`
        );
      }
    }

    for (const t of typhoons) {
      if (t.maximumSustainedWindKph >= 118) {
        messages.push(
          `CRITICAL TYPHOON: ${t.name.toUpperCase()} — ${Math.round(t.maximumSustainedWindKph)} KM/H`
        );
      }
    }

    for (const eq of earthquakes) {
      if (eq.magnitude >= 5.0) {
        messages.push(
          `CRITICAL SEISMIC: M ${eq.magnitude.toFixed(1)} — ${eq.locationDescription.toUpperCase()}`
        );
      }
    }

    for (const b of floodRisks) {
      if (b.riskLevel === 'CRITICAL' || b.riskLevel === 'HIGH') {
        messages.push(
          `CRITICAL FLOOD: ${b.basinName.toUpperCase()} BASIN (${b.status.toUpperCase()})`
        );
      }
    }

    return messages.length > 0
      ? messages.join('  •  ')
      : 'NO CRITICAL ALERTS ACTIVE — MONITORING PHILIPPINE ARCHIPELAGO';
  }, [criticalAlerts, earthquakes, floodRisks, typhoons, volcanoes]);

  return (
    <SafeAreaView style={[styles.safeContainer, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Top Live Advisory Bar (Driven strictly by CRITICAL alerts) */}
      <LiveAdvisoryBar marqueeText={criticalMarqueeText} />

      {/* Main Header */}
      <SirgramsHeader />

      {/* Viewport-First Interactive Leaflet Philippine Map + PAR + Windy Layer Switcher */}
      <View style={[styles.mapContainer, { backgroundColor: colors.background }]}>
        <PhilippineLeafletMap
          activeLayer={HAZARD_TO_LAYER[selectedHazard]}
          onLayerChange={(layer) => handleSelectHazard(LAYER_TO_HAZARD[layer])}
          searchQuery={searchQuery}
          earthquakes={earthquakes}
          volcanoes={volcanoes}
          typhoons={typhoons}
          floodRisks={floodRisks}
          rainfallPoints={rainfallPoints}
          bottomOffset={mobileThreatOffset}
          focusTarget={focusTarget}
        />

        {/* Backdrop: tap anywhere on the map to close the Windy layer menu */}
        {layerMenuOpen && (
          <Pressable
            style={[StyleSheet.absoluteFill, { zIndex: 550 }]}
            onPress={() => toggleLayerMenu(false)}
          />
        )}

        {/* Floating Top HUD: Search Pill + Legend Toggle + Telemetry Toggle */}
        <View style={styles.hudTopOverlay} pointerEvents="box-none">
          <View style={styles.hudTopRow} pointerEvents="box-none">
            <View
              style={[
                styles.hudSearchBar,
                { backgroundColor: hudSurfaceBg, borderColor: hudBorderCol },
              ]}>
              <Ionicons name="search" size={15} color={hudMutedCol} />
              <TextInput
                placeholder="Search province, volcano, basin..."
                placeholderTextColor={hudMutedCol}
                value={searchQuery}
                onChangeText={setSearchQuery}
                style={[styles.hudSearchInput, { color: hudTextCol }]}
              />
              {searchQuery.length > 0 && (
                <Pressable onPress={() => setSearchQuery('')} hitSlop={6}>
                  <Ionicons name="close-circle" size={16} color={hudMutedCol} />
                </Pressable>
              )}
            </View>

            <Pressable
              onPress={() => setShowLegend((prev) => !prev)}
              style={[
                styles.hudIconBtn,
                { backgroundColor: hudSurfaceBg, borderColor: hudBorderCol },
              ]}
              accessibilityLabel="Toggle risk legend">
              <Ionicons
                name={showLegend ? 'color-palette' : 'color-palette-outline'}
                size={16}
                color={showLegend ? '#2563EB' : hudTextCol}
              />
            </Pressable>

            <Pressable
              onPress={() => setShowThreatCard((prev) => !prev)}
              style={[
                styles.hudIconBtn,
                { backgroundColor: hudSurfaceBg, borderColor: hudBorderCol },
              ]}
              accessibilityLabel="Toggle telemetry panel">
              <Ionicons
                name={showThreatCard ? 'stats-chart' : 'stats-chart-outline'}
                size={16}
                color={showThreatCard ? '#2563EB' : hudTextCol}
              />
            </Pressable>
          </View>

          {showLegend && (
            <View style={styles.hudLegendWrapper}>
              <HazardLegendBar
                variant={isDark ? 'hud' : 'light'}
                title="SIRGRAMS RISK SCALE"
              />
            </View>
          )}
        </View>

        {/* Floating Bottom Telemetry Card */}
        {showThreatCard && (
          <Pressable
            onLayout={(e) => setThreatCardHeight(e.nativeEvent.layout.height)}
            style={({ pressed }) => [
              styles.floatingThreatCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
              isWide && styles.floatingThreatCardWide,
              pressed && styles.cardPressed,
            ]}
            onPress={() => router.push('/alerts')}>
            <View style={styles.threatHeader}>
              <View style={[styles.threatBadge, { backgroundColor: activeThreat.badgeBg }]}>
                <View style={[styles.redDot, { backgroundColor: activeThreat.badgeColor }]} />
                <Text style={[styles.threatBadgeText, { color: activeThreat.badgeColor }]}>
                  {activeThreat.badge}
                </Text>
              </View>
              <Text style={[styles.threatTimestamp, { color: colors.textMuted }]}>
                {activeThreat.timestamp}
              </Text>
              <Pressable
                hitSlop={8}
                onPress={(e) => {
                  e.stopPropagation();
                  setShowThreatCard(false);
                }}
                style={styles.closeBtn}>
                <Ionicons name="close" size={16} color={colors.textMuted} />
              </Pressable>
            </View>

            {loading ? (
              <ActivityIndicator
                size="small"
                color={colors.text}
                style={{ alignSelf: 'flex-start', marginVertical: 10 }}
              />
            ) : (
              <>
                <Text style={[styles.threatTitle, { color: colors.text }]}>{activeThreat.title}</Text>
                <Text style={[styles.threatSubtitle, { color: colors.textSecondary }]}>
                  {activeThreat.subtitle}
                </Text>
              </>
            )}

            <View
              style={[
                styles.metricsBox,
                { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
              ]}>
              <View style={styles.metricCol}>
                <Text style={[styles.colLabel, { color: colors.textMuted }]}>
                  {activeThreat.col1Label}
                </Text>
                <Text style={[styles.colValue, { color: colors.text }]}>
                  {activeThreat.col1Value}
                </Text>
              </View>
              <View style={[styles.colDivider, { backgroundColor: colors.border }]} />
              <View style={styles.metricCol}>
                <Text style={[styles.colLabel, { color: colors.textMuted }]}>
                  {activeThreat.col2Label}
                </Text>
                <Text style={[styles.colValue, { color: colors.text }]}>
                  {activeThreat.col2Value}
                </Text>
              </View>
            </View>

            {selectedHazard === 'Rainfall' && (
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  setWindyModalVisible(true);
                }}
                style={({ pressed }) => [
                  {
                    marginTop: 10,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    backgroundColor: '#0284C7',
                    borderRadius: 8,
                    paddingVertical: 9,
                  },
                  pressed && { opacity: 0.85 },
                ]}>
                <Ionicons name="rainy-outline" size={15} color="#FFFFFF" />
                <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '800' }}>
                  Open Windy Rainfall Forecast
                </Text>
              </Pressable>
            )}
          </Pressable>
        )}

        {/* Windy-style layer switcher (from origin/main, enhanced with Volcanoes & live counts) */}
        <View
          pointerEvents="box-none"
          style={[styles.layerSwitcher, { bottom: layerSwitcherBottom }]}>
          <Animated.View
            pointerEvents={layerMenuOpen ? 'auto' : 'none'}
            style={[
              styles.layerMenu,
              {
                opacity: menuAnim,
                transform: [
                  {
                    translateY: menuAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [12, 0],
                    }),
                  },
                ],
              },
            ]}>
            {HAZARD_PILLS.map((hazard) => {
              const isSelected = selectedHazard === hazard;
              const meta = LAYER_META[hazard];
              const count = layerCounts[hazard];
              return (
                <Pressable
                  key={hazard}
                  onPress={() => {
                    handleSelectHazard(hazard);
                    toggleLayerMenu(false);
                  }}
                  style={({ pressed }) => [styles.layerRow, pressed && styles.layerRowPressed]}>
                  <View
                    style={[
                      styles.layerLabel,
                      {
                        backgroundColor: isSelected
                          ? isDark
                            ? '#FFFFFF'
                            : '#0F172A'
                          : hudSurfaceBg,
                        borderWidth: 1,
                        borderColor: hudBorderCol,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.layerLabelText,
                        {
                          color: isSelected
                            ? isDark
                              ? '#0F172A'
                              : '#FFFFFF'
                            : hudTextCol,
                        },
                      ]}>
                      {count !== undefined ? `${hazard} (${count})` : hazard}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.layerIcon,
                      {
                        backgroundColor: isSelected ? meta.color : hudSurfaceBg,
                        borderColor: isSelected ? meta.color : hudBorderCol,
                      },
                    ]}>
                    <MaterialCommunityIcons
                      name={meta.icon}
                      size={18}
                      color={isSelected ? '#FFFFFF' : hudTextCol}
                    />
                  </View>
                </Pressable>
              );
            })}
          </Animated.View>

          <Pressable
            hitSlop={10}
            onPress={() => toggleLayerMenu()}
            accessibilityRole="button"
            accessibilityLabel={`Map layers, current layer ${selectedHazard}`}
            style={({ pressed }) => [
              styles.layerDot,
              { backgroundColor: layerMenuOpen ? '#0F172A' : activeLayerMeta.color },
              pressed && styles.layerRowPressed,
            ]}>
            {layerMenuOpen ? (
              <Ionicons name="close" size={16} color="#FFFFFF" />
            ) : (
              <MaterialCommunityIcons name={activeLayerMeta.icon} size={15} color="#FFFFFF" />
            )}
          </Pressable>
        </View>
      </View>

      {/* Bottom Navigation */}
      <SirgramsBottomNav activeTab="map" />

      {/* Windy Interactive Rainfall Forecast Modal */}
      <WindyForecastModal
        visible={windyModalVisible}
        onClose={() => setWindyModalVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#0B0F14',
  },
  hudTopOverlay: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    zIndex: 520,
    gap: 8,
  },
  hudTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    maxWidth: 460,
  },
  hudSearchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: PANAHON_TOKENS.hudSurface,
    borderWidth: 1,
    borderColor: PANAHON_TOKENS.hudBorder,
    borderRadius: PANAHON_TOKENS.radius,
    paddingHorizontal: 10,
    height: 36,
  },
  hudSearchInput: {
    flex: 1,
    fontSize: 12,
    color: PANAHON_TOKENS.hudText,
  },
  hudIconBtn: {
    width: 36,
    height: 36,
    borderRadius: PANAHON_TOKENS.radius,
    backgroundColor: PANAHON_TOKENS.hudSurface,
    borderWidth: 1,
    borderColor: PANAHON_TOKENS.hudBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hudLegendWrapper: {
    maxWidth: 320,
  },
  floatingThreatCard: {
    position: 'absolute',
    bottom: 16,
    left: 14,
    right: 14,
    zIndex: 510,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 6,
  },
  floatingThreatCardWide: {
    right: undefined,
    width: PANAHON_TOKENS.opsRailWidth,
  },
  cardPressed: {
    opacity: 0.85,
  },
  threatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  threatBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  redDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  threatBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  threatTimestamp: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
    marginLeft: 'auto',
    marginRight: 8,
  },
  closeBtn: {
    padding: 2,
  },
  threatTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  threatSubtitle: {
    fontSize: 12,
    color: '#475569',
    marginTop: 2,
    marginBottom: 12,
  },
  metricsBox: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  metricCol: {
    flex: 1,
    alignItems: 'center',
  },
  colDivider: {
    width: 1,
    backgroundColor: '#E2E8F0',
    marginHorizontal: 8,
  },
  colLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.4,
  },
  colValue: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 2,
  },
  layerSwitcher: {
    position: 'absolute',
    right: 14,
    zIndex: 560,
    alignItems: 'flex-end',
  },
  layerMenu: {
    gap: 8,
    marginBottom: 10,
    alignItems: 'flex-end',
  },
  layerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  layerRowPressed: {
    opacity: 0.75,
  },
  layerLabel: {
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  layerLabelSelected: {
    backgroundColor: '#FFFFFF',
  },
  layerLabelText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#F1F5F9',
  },
  layerLabelTextSelected: {
    color: '#0F172A',
  },
  layerIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  layerDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
});
