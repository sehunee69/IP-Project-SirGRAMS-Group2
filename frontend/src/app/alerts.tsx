import React, { useCallback, useEffect, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";

import { SirgramsHeader } from "@/components/sirgrams/SirgramsHeader";
import { SirgramsBottomNav } from "@/components/sirgrams/SirgramsBottomNav";
import { LiveAdvisoryBar } from "@/components/sirgrams/LiveAdvisoryBar";
import { RadarSatelliteView } from "@/components/sirgrams/RadarSatelliteView";
import { useAppTheme } from "@/context/ThemeContext";
import {
  EarthquakeDto,
  FloodRiskDto,
  TyphoonDto,
  TyphoonPositionDto,
  VolcanoDto,
  fetchActiveTyphoons,
  fetchFloodRisks,
  fetchRecentEarthquakes,
  fetchTyphoonHistory,
  fetchVolcanoStatuses,
  formatApiError,
} from "@/services/sirgramsApi";

type AlertSubTab = "Typhoon" | "Flood" | "Volcano" | "Quake";

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function formatShortTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleTimeString("en-PH", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function getWindCategory(kph: number): string {
  if (kph >= 185) return "STY";
  if (kph >= 118) return "TY";
  if (kph >= 89) return "STS";
  if (kph >= 62) return "TS";
  return "TD";
}

export default function TyphoonAlertScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const { colors, isDark } = useAppTheme();
  const initialTab: AlertSubTab =
    params.tab === "Typhoon" ||
    params.tab === "Flood" ||
    params.tab === "Volcano" ||
    params.tab === "Quake"
      ? params.tab
      : "Typhoon";
  const [activeSubTab, setActiveSubTab] = useState<AlertSubTab>(initialTab);

  useEffect(() => {
    if (
      params.tab === "Typhoon" ||
      params.tab === "Flood" ||
      params.tab === "Volcano" ||
      params.tab === "Quake"
    ) {
      setActiveSubTab(params.tab);
    }
  }, [params.tab]);
  const [typhoons, setTyphoons] = useState<TyphoonDto[]>([]);
  const [typhoonHistory, setTyphoonHistory] = useState<TyphoonPositionDto[]>(
    [],
  );
  const [floodRisks, setFloodRisks] = useState<FloodRiskDto[]>([]);
  const [volcanoes, setVolcanoes] = useState<VolcanoDto[]>([]);
  const [earthquakes, setEarthquakes] = useState<EarthquakeDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [typhoonError, setTyphoonError] = useState<string | null>(null);
  const [floodError, setFloodError] = useState<string | null>(null);
  const [volcanoError, setVolcanoError] = useState<string | null>(null);
  const [earthquakeError, setEarthquakeError] = useState<string | null>(null);

  const loadAll = useCallback(async (signal?: AbortSignal) => {
    setTyphoonError(null);
    setFloodError(null);
    setVolcanoError(null);
    setEarthquakeError(null);

    const [typRes, floodRes, volRes, eqRes] = await Promise.allSettled([
      fetchActiveTyphoons(10, signal),
      fetchFloodRisks(undefined, signal),
      fetchVolcanoStatuses(signal),
      fetchRecentEarthquakes(20, signal),
    ]);

    if (signal?.aborted) return;

    if (floodRes.status === "fulfilled") {
      setFloodRisks(floodRes.value);
    } else {
      setFloodRisks([]);
      setFloodError(formatApiError(floodRes.reason));
    }

    if (typRes.status === "fulfilled") {
      setTyphoons(typRes.value);
      const primary = typRes.value[0];
      if (primary) {
        const observedDate = primary.observedAt.slice(0, 10);
        try {
          const history = await fetchTyphoonHistory(
            observedDate,
            {
              typhoonId: primary.id,
              includeSample: primary.isSample,
              limit: 10,
            },
            signal,
          );
          if (!signal?.aborted) {
            setTyphoonHistory(history);
          }
        } catch (err) {
          if (!signal?.aborted) {
            setTyphoonHistory([]);
            setTyphoonError(formatApiError(err));
          }
        }
      } else {
        setTyphoonHistory([]);
      }
    } else {
      setTyphoons([]);
      setTyphoonHistory([]);
      setTyphoonError(formatApiError(typRes.reason));
    }

    if (volRes.status === "fulfilled") {
      setVolcanoes(volRes.value);
    } else {
      setVolcanoes([]);
      setVolcanoError(formatApiError(volRes.reason));
    }

    if (eqRes.status === "fulfilled") {
      setEarthquakes(eqRes.value);
    } else {
      setEarthquakes([]);
      setEarthquakeError(formatApiError(eqRes.reason));
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadAll(controller.signal);
    return () => controller.abort();
  }, [loadAll]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadAll();
    setRefreshing(false);
  }, [loadAll]);

  const activeTyphoon = typhoons[0] ?? null;

  const marqueeText = activeTyphoon
    ? `ACTIVE TYPHOON ${activeTyphoon.name.toUpperCase()} — MAX WINDS ${Math.round(activeTyphoon.maximumSustainedWindKph)} KM/H • MOVING ${activeTyphoon.movementDirection.toUpperCase()} AT ${Math.round(activeTyphoon.movementSpeedKph)} KM/H`
    : earthquakes[0]
      ? `LATEST SEISMIC EVENT — M ${earthquakes[0].magnitude.toFixed(1)} • ${earthquakes[0].locationDescription.toUpperCase()}`
      : "SIRGRAMS LIVE MONITORING — CONNECTED TO BACKEND API";

  const cardSurfaceStyle = {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  };
  const cellSurfaceStyle = {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
  };

  return (
    <SafeAreaView
      style={[styles.safeContainer, { backgroundColor: colors.background }]}
      edges={["top"]}
    >
      {/* Top Advisory Strip */}
      <LiveAdvisoryBar marqueeText={marqueeText} />

      {/* Main Header */}
      <SirgramsHeader />

      {/* Hazard Sub-Tabs */}
      <View
        style={[
          styles.subTabsContainer,
          {
            backgroundColor: colors.headerBg,
            borderBottomColor: colors.border,
          },
        ]}
      >
        {(["Typhoon", "Flood", "Volcano", "Quake"] as AlertSubTab[]).map(
          (tab) => {
            const isActive = activeSubTab === tab;
            return (
              <Pressable
                key={tab}
                onPress={() => setActiveSubTab(tab)}
                style={[
                  styles.subTabButton,
                  isActive && [
                    styles.activeSubTabButton,
                    { borderBottomColor: isDark ? "#4A9EFF" : "#0F172A" },
                  ],
                ]}
              >
                <View style={styles.subTabLabelRow}>
                  {isActive && (
                    <View
                      style={[
                        styles.activeDot,
                        isDark && { backgroundColor: "#4A9EFF" },
                      ]}
                    />
                  )}
                  <Text
                    style={[
                      styles.subTabText,
                      isActive
                        ? [styles.activeSubTabText, { color: colors.text }]
                        : [
                            styles.inactiveSubTabText,
                            { color: colors.textMuted },
                          ],
                    ]}
                  >
                    {tab}
                  </Text>
                </View>
              </Pressable>
            );
          },
        )}
      </View>

      {/* Scrollable Content */}
      <ScrollView
        style={[styles.scrollContainer, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {loading ? (
          <View style={[styles.cardContainer, cardSurfaceStyle]}>
            <ActivityIndicator size="small" color={colors.text} />
            <Text
              style={[
                styles.warningDetails,
                { color: colors.textMuted, textAlign: "center", marginTop: 8 },
              ]}
            >
              Loading live hazard data from SirGRAMS.API...
            </Text>
          </View>
        ) : activeSubTab === "Typhoon" ? (
          <>
            {typhoonError && (
              <View style={styles.tcwsBanner}>
                <View style={styles.tcwsTextCol}>
                  <Text style={styles.tcwsHeading}>Typhoon API Error</Text>
                  <Text style={styles.tcwsSubtext}>{typhoonError}</Text>
                </View>
              </View>
            )}

            {activeTyphoon ? (
              <>
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: "/map",
                      params: {
                        hazard: "Typhoons",
                        lat: String(activeTyphoon.latitude),
                        lng: String(activeTyphoon.longitude),
                        focus: activeTyphoon.name,
                      },
                    })
                  }
                  style={({ pressed }) => [
                    styles.tcwsBanner,
                    pressed && { opacity: 0.85 },
                  ]}
                >
                  <View style={styles.tcwsTextCol}>
                    <Text style={styles.tcwsHeading}>
                      Typhoon {activeTyphoon.name}
                    </Text>
                    <Text style={styles.tcwsSubtext}>
                      {activeTyphoon.isSample
                        ? "DEMO SAMPLE RECORD"
                        : "LIVE PAGASA RECORD"}{" "}
                      • {formatTimestamp(activeTyphoon.observedAt)} •
                    </Text>
                  </View>
                  <View style={styles.tcwsCircleBadge}>
                    <Text style={styles.tcwsBadgeNumber}>
                      {getWindCategory(activeTyphoon.maximumSustainedWindKph)}
                    </Text>
                  </View>
                </Pressable>

                <RadarSatelliteView
                  typhoon={activeTyphoon}
                  history={typhoonHistory}
                  onPress={() =>
                    router.push({
                      pathname: "/map",
                      params: {
                        hazard: "Typhoons",
                        lat: String(activeTyphoon.latitude),
                        lng: String(activeTyphoon.longitude),
                        focus: activeTyphoon.name,
                      },
                    })
                  }
                />

                <View style={[styles.cardContainer, cardSurfaceStyle]}>
                  <View style={styles.cardHeaderRow}>
                    <Text
                      style={[
                        styles.cardSectionLabel,
                        { color: colors.textMuted },
                      ]}
                    >
                      ACTIVE TYPHOON
                    </Text>
                    <Text
                      style={[
                        styles.cardTimestamp,
                        { color: colors.textMuted },
                      ]}
                    >
                      {formatShortTime(activeTyphoon.observedAt)} PHT
                    </Text>
                  </View>

                  <View style={styles.systemTitleBlock}>
                    <Text
                      style={[styles.systemLabel, { color: colors.textMuted }]}
                    >
                      SYSTEM
                    </Text>
                    <Text
                      style={[styles.systemNameText, { color: colors.text }]}
                    >
                      TYPHOON &quot;{activeTyphoon.name.toUpperCase()}&quot;
                    </Text>
                  </View>

                  <View style={styles.specsGrid}>
                    <View style={[styles.specCell, cellSurfaceStyle]}>
                      <Text
                        style={[styles.specKey, { color: colors.textMuted }]}
                      >
                        COORDINATES
                      </Text>
                      <Text style={[styles.specVal, { color: colors.text }]}>
                        {activeTyphoon.latitude.toFixed(2)}°N,{" "}
                        {activeTyphoon.longitude.toFixed(2)}°E
                      </Text>
                    </View>
                    <View style={[styles.specCell, cellSurfaceStyle]}>
                      <Text
                        style={[styles.specKey, { color: colors.textMuted }]}
                      >
                        MOVEMENT
                      </Text>
                      <Text style={[styles.specVal, { color: colors.text }]}>
                        {activeTyphoon.movementDirection}{" "}
                        {Math.round(activeTyphoon.movementSpeedKph)} km/h
                      </Text>
                    </View>
                    <View style={[styles.specCell, cellSurfaceStyle]}>
                      <Text
                        style={[styles.specKey, { color: colors.textMuted }]}
                      >
                        MAX WINDS
                      </Text>
                      <Text style={[styles.specVal, { color: colors.text }]}>
                        {Math.round(activeTyphoon.maximumSustainedWindKph)} km/h
                      </Text>
                    </View>
                    <View style={[styles.specCell, cellSurfaceStyle]}>
                      <Text
                        style={[styles.specKey, { color: colors.textMuted }]}
                      >
                        GUSTS
                      </Text>
                      <Text style={[styles.specVal, { color: colors.text }]}>
                        Up to {Math.round(activeTyphoon.gustinessKph)} km/h
                      </Text>
                    </View>
                    <View style={[styles.specCell, cellSurfaceStyle]}>
                      <Text
                        style={[styles.specKey, { color: colors.textMuted }]}
                      >
                        EXTERNAL ID
                      </Text>
                      <Text style={[styles.specVal, { color: colors.text }]}>
                        {activeTyphoon.externalId}
                      </Text>
                    </View>
                    <View style={[styles.specCell, cellSurfaceStyle]}>
                      <Text
                        style={[styles.specKey, { color: colors.textMuted }]}
                      >
                        CATEGORY
                      </Text>
                      <Text style={[styles.specVal, { color: colors.text }]}>
                        {getWindCategory(activeTyphoon.maximumSustainedWindKph)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.forecastSection}>
                    <Text
                      style={[
                        styles.forecastHeaderTitle,
                        { color: colors.textMuted },
                      ]}
                    >
                      RECORDED TRACK HISTORY ({typhoonHistory.length})
                    </Text>
                    {typhoonHistory.length === 0 ? (
                      <Text
                        style={[
                          styles.warningDetails,
                          { color: colors.textSecondary },
                        ]}
                      >
                        No position history entries returned for{" "}
                        {activeTyphoon.observedAt.slice(0, 10)}.
                      </Text>
                    ) : (
                      <View style={styles.forecastRow}>
                        {typhoonHistory.slice(0, 5).map((pos, index) => (
                          <View
                            key={`${pos.typhoonId}-${pos.observedAt}-${index}`}
                            style={[
                              styles.forecastCol,
                              cellSurfaceStyle,
                              index === 0 && styles.forecastColActive,
                            ]}
                          >
                            <Text
                              style={[
                                styles.forecastPeriod,
                                { color: colors.textMuted },
                                index === 0 && styles.forecastPeriodActive,
                              ]}
                            >
                              {formatShortTime(pos.observedAt)}
                            </Text>
                            <Text
                              style={[
                                styles.forecastCoords,
                                { color: colors.textSecondary },
                              ]}
                            >
                              {`${pos.latitude.toFixed(1)}°N\n${pos.longitude.toFixed(1)}°E`}
                            </Text>
                            <Text
                              style={[
                                styles.forecastWinds,
                                { color: colors.text },
                                index === 0 && styles.forecastWindsActive,
                              ]}
                            >
                              {Math.round(pos.maximumSustainedWindKph)}km/h
                            </Text>
                            <Text
                              style={[
                                styles.forecastCategory,
                                { color: colors.textMuted },
                              ]}
                            >
                              {getWindCategory(pos.maximumSustainedWindKph)}
                            </Text>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                </View>
              </>
            ) : !typhoonError ? (
              <View style={[styles.cardContainer, cardSurfaceStyle]}>
                <Text style={[styles.cardSectionLabel, { color: colors.text }]}>
                  NO ACTIVE TYPHOONS
                </Text>
                <Text
                  style={[
                    styles.warningDetails,
                    { color: colors.textSecondary, marginTop: 6 },
                  ]}
                >
                  GET /api/typhoons returned 0 active tropical typhoons in the
                  database.
                </Text>
              </View>
            ) : null}
          </>
        ) : activeSubTab === "Flood" ? (
          <>
            {floodError ? (
              <View style={styles.tcwsBanner}>
                <View style={styles.tcwsTextCol}>
                  <Text style={styles.tcwsHeading}>Flood API Error</Text>
                  <Text style={styles.tcwsSubtext}>{floodError}</Text>
                </View>
              </View>
            ) : floodRisks.length === 0 ? (
              <View style={[styles.cardContainer, cardSurfaceStyle]}>
                <Text style={[styles.cardSectionLabel, { color: colors.text }]}>
                  NO FLOOD BASIN DATA
                </Text>
                <Text
                  style={[
                    styles.warningDetails,
                    { color: colors.textSecondary, marginTop: 6 },
                  ]}
                >
                  GET /api/floods returned 0 river basins. Swipe down to refresh
                  live statuses.
                </Text>
              </View>
            ) : (
              floodRisks.map((basin) => (
                <Pressable
                  key={basin.id}
                  onPress={() =>
                    router.push({
                      pathname: "/map",
                      params: { hazard: "Floods", focus: basin.basinCode },
                    })
                  }
                  style={({ pressed }) => [
                    styles.cardContainer,
                    cardSurfaceStyle,
                    pressed && { opacity: 0.82 },
                  ]}
                >
                  <View style={styles.cardHeaderRow}>
                    <Text
                      style={[
                        styles.cardSectionLabel,
                        { color: colors.textMuted },
                      ]}
                    >
                      {basin.riskLevel} RISK
                    </Text>
                    <Text
                      style={[
                        styles.cardTimestamp,
                        { color: colors.textMuted },
                      ]}
                    >
                      RAINFALL: {basin.rainfallAdvisoryLevel}
                    </Text>
                  </View>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <Text
                      style={[styles.warningLocations, { color: colors.text }]}
                    >
                      {basin.basinName}
                    </Text>
                    <Ionicons name="map-outline" size={16} color="#0284C7" />
                  </View>
                  <Text
                    style={[
                      styles.warningDetails,
                      { color: colors.textSecondary, marginTop: 4 },
                    ]}
                  >
                    PAGASA Status: {basin.status} • Updated{" "}
                    {formatTimestamp(basin.observedAt)}
                  </Text>
                </Pressable>
              ))
            )}
          </>
        ) : activeSubTab === "Volcano" ? (
          <>
            {volcanoError ? (
              <View style={styles.tcwsBanner}>
                <View style={styles.tcwsTextCol}>
                  <Text style={styles.tcwsHeading}>Volcano API Error</Text>
                  <Text style={styles.tcwsSubtext}>{volcanoError}</Text>
                </View>
              </View>
            ) : volcanoes.length === 0 ? (
              <View style={[styles.cardContainer, cardSurfaceStyle]}>
                <Text style={[styles.cardSectionLabel, { color: colors.text }]}>
                  NO VOLCANO BULLETINS
                </Text>
                <Text
                  style={[
                    styles.warningDetails,
                    { color: colors.textSecondary, marginTop: 6 },
                  ]}
                >
                  GET /api/volcanoes returned 0 monitored volcano records in the
                  database.
                </Text>
              </View>
            ) : (
              volcanoes.map((v) => (
                <Pressable
                  key={v.id}
                  onPress={() =>
                    router.push({
                      pathname: "/map",
                      params: {
                        hazard: "Volcanoes",
                        lat: String(v.latitude),
                        lng: String(v.longitude),
                        focus: v.name,
                      },
                    })
                  }
                  style={({ pressed }) => [
                    styles.cardContainer,
                    cardSurfaceStyle,
                    pressed && { opacity: 0.82 },
                  ]}
                >
                  <View style={styles.cardHeaderRow}>
                    <Text
                      style={[
                        styles.cardSectionLabel,
                        { color: colors.textMuted },
                      ]}
                    >
                      {v.province.toUpperCase()}
                    </Text>
                    <Text
                      style={[
                        styles.cardTimestamp,
                        { color: colors.textMuted },
                      ]}
                    >
                      {v.latestBulletin
                        ? `ALERT LEVEL ${v.latestBulletin.alertLevel}`
                        : "NO BULLETIN"}
                    </Text>
                  </View>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <Text
                      style={[styles.systemNameText, { color: colors.text }]}
                    >
                      {v.name}
                    </Text>
                    <Ionicons name="map-outline" size={17} color="#0284C7" />
                  </View>
                  <Text
                    style={[
                      styles.warningDetails,
                      { color: colors.textSecondary, marginTop: 6 },
                    ]}
                  >
                    {v.latestBulletin?.alertDescription ||
                      "No latest bulletin description."}
                  </Text>
                  {v.latestBulletin && (
                    <View style={[styles.specsGrid, { marginTop: 10 }]}>
                      <View style={[styles.specCell, cellSurfaceStyle]}>
                        <Text
                          style={[styles.specKey, { color: colors.textMuted }]}
                        >
                          BULLETIN DATE
                        </Text>
                        <Text style={[styles.specVal, { color: colors.text }]}>
                          {v.latestBulletin.bulletinDate}
                        </Text>
                      </View>
                      <View style={[styles.specCell, cellSurfaceStyle]}>
                        <Text
                          style={[styles.specKey, { color: colors.textMuted }]}
                        >
                          VOLCANIC QUAKES
                        </Text>
                        <Text style={[styles.specVal, { color: colors.text }]}>
                          {v.latestBulletin.volcanicEarthquakeCount ?? "N/A"}
                        </Text>
                      </View>
                      <View style={[styles.specCell, cellSurfaceStyle]}>
                        <Text
                          style={[styles.specKey, { color: colors.textMuted }]}
                        >
                          SO₂ FLUX (T/DAY)
                        </Text>
                        <Text style={[styles.specVal, { color: colors.text }]}>
                          {v.latestBulletin.sulfurDioxideTonnesPerDay ?? "N/A"}
                        </Text>
                      </View>
                      <View style={[styles.specCell, cellSurfaceStyle]}>
                        <Text
                          style={[styles.specKey, { color: colors.textMuted }]}
                        >
                          COORDINATES
                        </Text>
                        <Text style={[styles.specVal, { color: colors.text }]}>
                          {v.latitude.toFixed(2)}°N, {v.longitude.toFixed(2)}°E
                        </Text>
                      </View>
                    </View>
                  )}
                </Pressable>
              ))
            )}
          </>
        ) : (
          <>
            {earthquakeError ? (
              <View style={styles.tcwsBanner}>
                <View style={styles.tcwsTextCol}>
                  <Text style={styles.tcwsHeading}>Earthquake API Error</Text>
                  <Text style={styles.tcwsSubtext}>{earthquakeError}</Text>
                </View>
              </View>
            ) : earthquakes.length === 0 ? (
              <View style={[styles.cardContainer, cardSurfaceStyle]}>
                <Text style={[styles.cardSectionLabel, { color: colors.text }]}>
                  NO EARTHQUAKE RECORDS
                </Text>
                <Text
                  style={[
                    styles.warningDetails,
                    { color: colors.textSecondary, marginTop: 6 },
                  ]}
                >
                  GET /api/earthquakes returned 0 seismic events in the
                  database.
                </Text>
              </View>
            ) : (
              earthquakes.map((eq) => (
                <Pressable
                  key={eq.id}
                  onPress={() =>
                    router.push({
                      pathname: "/map",
                      params: {
                        hazard: "Earthquakes",
                        lat: String(eq.latitude),
                        lng: String(eq.longitude),
                        focus: eq.locationDescription,
                      },
                    })
                  }
                  style={({ pressed }) => [
                    styles.cardContainer,
                    cardSurfaceStyle,
                    pressed && { opacity: 0.82 },
                  ]}
                >
                  <View style={styles.cardHeaderRow}>
                    <Text
                      style={[
                        styles.cardSectionLabel,
                        { color: colors.textMuted },
                      ]}
                    >
                      MAGNITUDE {eq.magnitude.toFixed(1)} Mw
                    </Text>
                    <Text
                      style={[
                        styles.cardTimestamp,
                        { color: colors.textMuted },
                      ]}
                    >
                      {formatTimestamp(eq.occurredAt)}
                    </Text>
                  </View>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 8,
                    }}
                  >
                    <Text
                      style={[
                        styles.warningLocations,
                        { color: colors.text, flex: 1 },
                      ]}
                    >
                      {eq.locationDescription}
                    </Text>
                    <Ionicons name="map-outline" size={16} color="#0284C7" />
                  </View>
                  <Text
                    style={[
                      styles.warningDetails,
                      { color: colors.textSecondary, marginTop: 4 },
                    ]}
                  >
                    Depth: {eq.depthKm.toFixed(1)} km • Coords:{" "}
                    {eq.latitude.toFixed(2)}°N, {eq.longitude.toFixed(2)}°E
                  </Text>
                </Pressable>
              ))
            )}
          </>
        )}
      </ScrollView>

      {/* Bottom Navigation */}
      <SirgramsBottomNav activeTab="alerts" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  subTabsContainer: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
  },
  subTabButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  activeSubTabButton: {
    borderBottomWidth: 2.5,
    borderBottomColor: "#DC2626",
  },
  subTabLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#DC2626",
  },
  subTabText: {
    fontSize: 13,
    letterSpacing: 0.2,
  },
  activeSubTabText: {
    fontWeight: "800",
    color: "#0F172A",
  },
  inactiveSubTabText: {
    fontWeight: "600",
    color: "#64748B",
  },
  scrollContainer: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  contentContainer: {
    paddingBottom: 32,
  },
  tcwsBanner: {
    marginHorizontal: 16,
    marginTop: 14,
    marginBottom: 4,
    backgroundColor: "#EA580C",
    borderRadius: 12,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  tcwsTextCol: {
    flex: 1,
  },
  tcwsHeading: {
    fontSize: 18,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: -0.3,
  },
  tcwsSubtext: {
    fontSize: 10,
    fontWeight: "700",
    color: "#FED7AA",
    marginTop: 3,
    letterSpacing: 0.4,
  },
  tcwsCircleBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 12,
  },
  tcwsBadgeNumber: {
    fontSize: 22,
    fontWeight: "900",
    color: "#EA580C",
  },
  cardContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginHorizontal: 16,
    marginTop: 12,
    padding: 14,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  cardSectionLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 0.6,
  },
  cardTimestamp: {
    fontSize: 10,
    fontWeight: "700",
    color: "#94A3B8",
  },
  systemTitleBlock: {
    marginBottom: 12,
  },
  systemLabel: {
    fontSize: 9.5,
    fontWeight: "700",
    color: "#94A3B8",
    letterSpacing: 0.5,
  },
  systemNameText: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
    marginTop: 1,
  },
  specsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 10,
    columnGap: 8,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  specCell: {
    width: "48%",
  },
  specKey: {
    fontSize: 9,
    fontWeight: "700",
    color: "#64748B",
    letterSpacing: 0.4,
  },
  specVal: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
    marginTop: 1,
  },
  forecastSection: {
    marginTop: 12,
  },
  forecastHeaderTitle: {
    fontSize: 10,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  forecastRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  forecastCol: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 6,
    borderRadius: 6,
  },
  forecastColActive: {
    backgroundColor: "#FFF7ED",
  },
  forecastPeriod: {
    fontSize: 10,
    fontWeight: "700",
    color: "#64748B",
  },
  forecastPeriodActive: {
    color: "#EA580C",
    fontWeight: "800",
  },
  forecastCoords: {
    fontSize: 8.5,
    color: "#64748B",
    textAlign: "center",
    marginVertical: 4,
    lineHeight: 11,
  },
  forecastWinds: {
    fontSize: 10,
    fontWeight: "700",
    color: "#0F172A",
  },
  forecastWindsActive: {
    color: "#EA580C",
    fontWeight: "800",
  },
  forecastCategory: {
    fontSize: 9,
    fontWeight: "700",
    color: "#94A3B8",
    marginTop: 2,
  },
  rainfallBlock: {
    flexDirection: "row",
    borderRadius: 8,
    overflow: "hidden",
    marginBottom: 8,
  },
  redWarningBlock: {
    backgroundColor: "#FEF2F2",
  },
  orangeWarningBlock: {
    backgroundColor: "#FFF7ED",
  },
  yellowWarningBlock: {
    backgroundColor: "#FEFCE8",
  },
  warningStripRed: {
    width: 4,
    backgroundColor: "#DC2626",
  },
  warningStripOrange: {
    width: 4,
    backgroundColor: "#EA580C",
  },
  warningStripYellow: {
    width: 4,
    backgroundColor: "#CA8A04",
  },
  rainfallBlockContent: {
    flex: 1,
    padding: 10,
  },
  warningLevelRed: {
    fontSize: 10,
    fontWeight: "800",
    color: "#DC2626",
    letterSpacing: 0.4,
  },
  warningLevelOrange: {
    fontSize: 10,
    fontWeight: "800",
    color: "#EA580C",
    letterSpacing: 0.4,
  },
  warningLevelYellow: {
    fontSize: 10,
    fontWeight: "800",
    color: "#A16207",
    letterSpacing: 0.4,
  },
  warningLocations: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
    marginVertical: 2,
  },
  warningDetails: {
    fontSize: 11,
    color: "#475569",
    lineHeight: 15,
  },
  stormSurgeCard: {
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
    borderRadius: 12,
    marginHorizontal: 16,
    marginTop: 12,
    padding: 14,
  },
  surgeHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  surgeTitle: {
    fontSize: 11,
    fontWeight: "800",
    color: "#1D4ED8",
    letterSpacing: 0.5,
  },
  surgeCoastline: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 4,
  },
  surgeBody: {
    fontSize: 11,
    color: "#334155",
    lineHeight: 16,
  },
  navyBulletinCard: {
    backgroundColor: "#0F172A",
    borderRadius: 12,
    marginHorizontal: 16,
    marginTop: 12,
    padding: 16,
  },
  bulletinTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  bulletinTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: "#F8FAFC",
    letterSpacing: 0.4,
  },
  bulletinBadgeRow: {
    flexDirection: "row",
    gap: 6,
  },
  bulletinActivePill: {
    backgroundColor: "#DC2626",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  bulletinActiveText: {
    fontSize: 9,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: 0.3,
  },
  bulletinAgencyPill: {
    backgroundColor: "#334155",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  bulletinAgencyText: {
    fontSize: 9,
    fontWeight: "700",
    color: "#E2E8F0",
  },
  bulletinDivider: {
    height: 1,
    backgroundColor: "#1E293B",
    marginVertical: 10,
  },
  bulletinSection: {
    marginBottom: 10,
  },
  bulletinSectionHeading: {
    fontSize: 10,
    fontWeight: "800",
    color: "#94A3B8",
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  bulletinSectionBody: {
    fontSize: 11,
    color: "#CBD5E1",
    lineHeight: 16,
  },
  bulletinFooter: {
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#1E293B",
  },
  bulletinFooterText: {
    fontSize: 9.5,
    color: "#64748B",
    lineHeight: 14,
  },
});
