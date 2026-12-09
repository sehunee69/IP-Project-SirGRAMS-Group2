import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  RefreshControl,
  ActivityIndicator,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { SirgramsHeader } from "@/components/sirgrams/SirgramsHeader";
import { SirgramsBottomNav } from "@/components/sirgrams/SirgramsBottomNav";
import { NdrrmcAlertModal } from "@/components/sirgrams/NdrrmcAlertModal";
import { TelemetryCard } from "@/components/sirgrams/TelemetryCard";
import { HazardLegendBar } from "@/components/sirgrams/HazardLegendBar";
import { GoBagModal } from "@/components/sirgrams/GoBagModal";
import { useAppTheme } from "@/context/ThemeContext";
import { useAuth } from "@/context/AuthContext";
import { SURVIVAL_KIT_ITEMS } from "@/app/go-bag";
import {
  AlertNotificationDto,
  EarthquakeDto,
  FloodRiskDto,
  TyphoonDto,
  VolcanoDto,
  fetchActiveTyphoons,
  fetchFloodRisks,
  fetchMyGoBag,
  fetchNotifications,
  fetchRecentEarthquakes,
  fetchVolcanoStatuses,
  formatApiError,
  markNotificationRead,
} from "@/services/sirgramsApi";

type DataStatus = "loading" | "live" | "error";

interface LiveAlertItem {
  id: string;
  title: string;
  body: string;
  timeLabel: string;
  severityLabel: string;
  severityBg: string;
  severityColor: string;
  regionTag: string;
  iconBg: string;
  iconName: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
}

function formatPhtTime(date: Date): string {
  return date.toLocaleTimeString("en-PH", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function formatIsoTime(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return formatPhtTime(parsed);
}

export default function DashboardScreen() {
  const router = useRouter();
  const { colors, isDark } = useAppTheme();
  const { isAuthenticated } = useAuth();
  const { width } = useWindowDimensions();
  const isWide = width >= 640;
  const [earthquakes, setEarthquakes] = useState<EarthquakeDto[]>([]);
  const [volcanoes, setVolcanoes] = useState<VolcanoDto[]>([]);
  const [typhoons, setTyphoons] = useState<TyphoonDto[]>([]);
  const [floodRisks, setFloodRisks] = useState<FloodRiskDto[]>([]);
  const [unreadAlerts, setUnreadAlerts] = useState<AlertNotificationDto[]>([]);
  const [acknowledgingId, setAcknowledgingId] = useState<string | null>(null);
  const [earthquakeStatus, setEarthquakeStatus] =
    useState<DataStatus>("loading");
  const [volcanoStatus, setVolcanoStatus] = useState<DataStatus>("loading");
  const [typhoonStatus, setTyphoonStatus] = useState<DataStatus>("loading");
  const [floodStatus, setFloodStatus] = useState<DataStatus>("loading");
  const [earthquakeError, setEarthquakeError] = useState<string | null>(null);
  const [volcanoError, setVolcanoError] = useState<string | null>(null);
  const [typhoonError, setTyphoonError] = useState<string | null>(null);
  const [floodError, setFloodError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [goBagModalVisible, setGoBagModalVisible] = useState(false);
  const [packedCount, setPackedCount] = useState<number>(0);

  useEffect(() => {
    if (!isAuthenticated) {
      setPackedCount(0);
      return;
    }
    fetchMyGoBag()
      .then((res) => setPackedCount(res.checkedItemIds.length))
      .catch(() => {});
  }, [isAuthenticated]);

  const loadHazardData = useCallback(async (signal?: AbortSignal) => {
    setEarthquakeError(null);
    setVolcanoError(null);
    setTyphoonError(null);
    setFloodError(null);

    const [eqResult, volResult, typResult, floodResult, notifResult] =
      await Promise.allSettled([
        fetchRecentEarthquakes(10, signal),
        fetchVolcanoStatuses(signal),
        fetchActiveTyphoons(10, signal),
        fetchFloodRisks(undefined, signal),
        fetchNotifications({ unreadOnly: true, limit: 10 }, signal),
      ]);

    if (signal?.aborted) return;

    if (eqResult.status === "fulfilled") {
      setEarthquakes(eqResult.value);
      setEarthquakeStatus("live");
    } else {
      setEarthquakes([]);
      setEarthquakeStatus("error");
      setEarthquakeError(formatApiError(eqResult.reason));
    }

    if (volResult.status === "fulfilled") {
      setVolcanoes(volResult.value);
      setVolcanoStatus("live");
    } else {
      setVolcanoes([]);
      setVolcanoStatus("error");
      setVolcanoError(formatApiError(volResult.reason));
    }

    if (typResult.status === "fulfilled") {
      setTyphoons(typResult.value);
      setTyphoonStatus("live");
    } else {
      setTyphoons([]);
      setTyphoonStatus("error");
      setTyphoonError(formatApiError(typResult.reason));
    }

    if (floodResult.status === "fulfilled") {
      setFloodRisks(floodResult.value);
      setFloodStatus("live");
    } else {
      setFloodRisks([]);
      setFloodStatus("error");
      setFloodError(formatApiError(floodResult.reason));
    }

    if (notifResult.status === "fulfilled") {
      setUnreadAlerts(notifResult.value);
    }

    if (
      eqResult.status === "fulfilled" ||
      volResult.status === "fulfilled" ||
      typResult.status === "fulfilled" ||
      floodResult.status === "fulfilled"
    ) {
      setLastUpdated(new Date());
    }
  }, []);

  const handleAcknowledgeNdrrmc = useCallback(
    async (alert: AlertNotificationDto) => {
      setAcknowledgingId(alert.id);
      try {
        await markNotificationRead(alert.id);
        setUnreadAlerts((prev) => prev.filter((item) => item.id !== alert.id));
      } catch (err) {
        console.error("Failed to acknowledge NDRRMC alert:", err);
      } finally {
        setAcknowledgingId(null);
      }
    },
    [],
  );

  const activeNdrrmcAlert = useMemo(
    () => unreadAlerts.find((n) => n.isNdrrmcAlert && !n.isRead) ?? null,
    [unreadAlerts],
  );

  const hasUnread = unreadAlerts.length > 0;
  const topFloodBasin = floodRisks[0] ?? null;
  const elevatedFloodCount = useMemo(
    () => floodRisks.filter((b) => b.riskLevel !== "LOW").length,
    [floodRisks],
  );

  useEffect(() => {
    const controller = new AbortController();
    loadHazardData(controller.signal);
    return () => controller.abort();
  }, [loadHazardData]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadHazardData();
    setRefreshing(false);
  }, [loadHazardData]);

  const latestEarthquake = earthquakes[0] ?? null;

  const highestAlertVolcano = useMemo(() => {
    if (volcanoes.length === 0) return null;
    return volcanoes.reduce<VolcanoDto | null>((highest, current) => {
      const currentLevel = current.latestBulletin?.alertLevel ?? -1;
      const highestLevel = highest?.latestBulletin?.alertLevel ?? -1;
      return currentLevel > highestLevel ? current : highest;
    }, null);
  }, [volcanoes]);

  const activeVolcanoCount = useMemo(
    () =>
      volcanoes.filter((v) => (v.latestBulletin?.alertLevel ?? 0) > 0).length,
    [volcanoes],
  );

  const liveAlerts = useMemo<LiveAlertItem[]>(() => {
    const items: LiveAlertItem[] = [];

    for (const typhoon of typhoons) {
      if (typhoon.maximumSustainedWindKph < 62) continue;
      items.push({
        id: `typhoon-${typhoon.id}`,
        title: `Typhoon ${typhoon.name}`,
        body: `Max winds ${Math.round(typhoon.maximumSustainedWindKph)} km/h (gusts ${Math.round(typhoon.gustinessKph)} km/h), moving ${typhoon.movementDirection} at ${Math.round(typhoon.movementSpeedKph)} km/h.`,
        timeLabel: formatIsoTime(typhoon.observedAt),
        severityLabel: typhoon.isSample ? "DEMO" : "ACTIVE",
        severityBg: "#FEE2E2",
        severityColor: "#DC2626",
        regionTag: `${typhoon.latitude.toFixed(1)}°N, ${typhoon.longitude.toFixed(1)}°E`,
        iconBg: "#DC2626",
        iconName: "warning",
        onPress: () =>
          router.push({ pathname: "/alerts", params: { tab: "Typhoon" } }),
      });
    }

    for (const volcano of volcanoes) {
      const level = volcano.latestBulletin?.alertLevel ?? 0;
      if (level < 2) continue;
      items.push({
        id: `volcano-${volcano.id}`,
        title: `${volcano.name} — Alert Level ${level}`,
        body:
          volcano.latestBulletin?.alertDescription ||
          "Elevated volcanic activity reported.",
        timeLabel: volcano.latestBulletin?.bulletinDate ?? "",
        severityLabel: level >= 3 ? "CRITICAL" : "HIGH",
        severityBg: level >= 3 ? "#FEE2E2" : "#FFEDD5",
        severityColor: level >= 3 ? "#DC2626" : "#EA580C",
        regionTag: volcano.province.toUpperCase(),
        iconBg: "#D97706",
        iconName: "flame",
        onPress: () =>
          router.push({ pathname: "/alerts", params: { tab: "Volcano" } }),
      });
    }

    for (const eq of earthquakes) {
      if (eq.magnitude < 4.5) continue;
      const isStrong = eq.magnitude >= 5.0;
      items.push({
        id: `eq-${eq.id}`,
        title: `M ${eq.magnitude.toFixed(1)} Earthquake`,
        body: `${eq.locationDescription} • Depth ${eq.depthKm.toFixed(1)} km`,
        timeLabel: formatIsoTime(eq.occurredAt),
        severityLabel: isStrong ? "CRITICAL" : "HIGH",
        severityBg: isStrong ? "#FEE2E2" : "#FFEDD5",
        severityColor: isStrong ? "#DC2626" : "#EA580C",
        regionTag: `${eq.latitude.toFixed(2)}°N, ${eq.longitude.toFixed(2)}°E`,
        iconBg: isStrong ? "#DC2626" : "#EA580C",
        iconName: "pulse",
        onPress: () =>
          router.push({
            pathname: "/map",
            params: {
              hazard: "Earthquakes",
              lat: String(eq.latitude),
              lng: String(eq.longitude),
              focus: eq.locationDescription,
            },
          }),
      });
    }

    for (const basin of floodRisks) {
      if (basin.riskLevel !== "HIGH" && basin.riskLevel !== "CRITICAL") continue;
      const isCritical = basin.riskLevel === "CRITICAL";
      items.push({
        id: `flood-${basin.id}`,
        title: `${basin.basinName} River Basin — ${basin.riskLevel}`,
        body: `PAGASA Status: ${basin.status} • Rainfall Advisory: ${basin.rainfallAdvisoryLevel}`,
        timeLabel: formatIsoTime(basin.observedAt),
        severityLabel: basin.riskLevel,
        severityBg: isCritical ? "#FEE2E2" : "#FFEDD5",
        severityColor: isCritical ? "#DC2626" : "#EA580C",
        regionTag: basin.basinCode.toUpperCase(),
        iconBg: isCritical ? "#DC2626" : "#D97706",
        iconName: "water",
        onPress: () =>
          router.push({
            pathname: "/map",
            params: { hazard: "Floods", focus: basin.basinCode },
          }),
      });
    }

    return items;
  }, [earthquakes, floodRisks, router, typhoons, volcanoes]);

  const anyLoading =
    earthquakeStatus === "loading" ||
    volcanoStatus === "loading" ||
    typhoonStatus === "loading" ||
    floodStatus === "loading";
  const apiErrors = [
    earthquakeError ? `Earthquakes: ${earthquakeError}` : null,
    volcanoError ? `Volcanoes: ${volcanoError}` : null,
    typhoonError ? `Typhoons: ${typhoonError}` : null,
    floodError ? `Floods: ${floodError}` : null,
  ].filter(Boolean) as string[];

  const handleNotificationPress = () => {
    router.push("/notifications");
  };

  const handleMenuPress = () => {
    // Open drawer navigation or menu modal
  };

  return (
    <SafeAreaView
      style={[styles.safeContainer, { backgroundColor: colors.background }]}
      edges={["top"]}
    >
      {/* Integrated Header */}
      <SirgramsHeader hasUnreadNotifications={hasUnread} />

      {/* Main Scrollable Content */}
      <ScrollView
        style={[styles.scrollContainer, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {/* Title Block */}
        <View style={styles.titleSection}>
          <Text style={[styles.pageTitle, { color: colors.text }]}>
            Overview
          </Text>
          <Text style={[styles.pageSubtitle, { color: colors.textMuted }]}>
            Real-time risk assessment for the Philippine Archipelago.
          </Text>
        </View>

        {/* Hazard Summary Telemetry Grid (1 col on mobile, 2 cols on tablet/desktop) */}
        <View style={styles.metricsStack}>
          <View style={isWide ? styles.twoColRow : styles.oneColStack}>
            <View style={isWide ? styles.twoColCell : undefined}>
              <TelemetryCard
                title="Earthquakes"
                icon={<Ionicons name="pulse" size={17} color={colors.icon} />}
                badgeLabel={
                  earthquakeStatus === "live"
                    ? `${earthquakes.length} LIVE`
                    : earthquakeStatus === "error"
                      ? "ERROR"
                      : "SYNCING"
                }
                severity={
                  latestEarthquake
                    ? latestEarthquake.magnitude >= 5.0
                      ? "critical"
                      : latestEarthquake.magnitude >= 4.0
                        ? "high"
                        : "normal"
                    : "neutral"
                }
                loading={earthquakeStatus === "loading"}
                error={earthquakeError}
                value={
                  latestEarthquake ? latestEarthquake.magnitude.toFixed(1) : "—"
                }
                unit={latestEarthquake ? "Mw" : undefined}
                subtitle={
                  latestEarthquake
                    ? latestEarthquake.locationDescription
                    : "No earthquakes recorded yet"
                }
                footerMeta={
                  latestEarthquake
                    ? `Depth ${latestEarthquake.depthKm.toFixed(1)} km`
                    : "GET /api/earthquakes"
                }
                observedAtLabel={
                  latestEarthquake
                    ? formatIsoTime(latestEarthquake.occurredAt)
                    : undefined
                }
                onPress={() =>
                  router.push({
                    pathname: "/map",
                    params: latestEarthquake
                      ? {
                          hazard: "Earthquakes",
                          lat: String(latestEarthquake.latitude),
                          lng: String(latestEarthquake.longitude),
                          focus: latestEarthquake.locationDescription,
                        }
                      : { hazard: "Earthquakes" },
                  })
                }
              />
            </View>

            <View style={isWide ? styles.twoColCell : undefined}>
              <TelemetryCard
                title="Volcanoes"
                icon={
                  <MaterialCommunityIcons
                    name="volcano"
                    size={18}
                    color={colors.icon}
                  />
                }
                badgeLabel={
                  volcanoStatus === "live"
                    ? `${activeVolcanoCount} ALERT${activeVolcanoCount === 1 ? "" : "S"}`
                    : volcanoStatus === "error"
                      ? "ERROR"
                      : "SYNCING"
                }
                severity={
                  highestAlertVolcano?.latestBulletin
                    ? highestAlertVolcano.latestBulletin.alertLevel >= 3
                      ? "critical"
                      : highestAlertVolcano.latestBulletin.alertLevel === 2
                        ? "high"
                        : highestAlertVolcano.latestBulletin.alertLevel === 1
                          ? "advisory"
                          : "normal"
                    : "neutral"
                }
                loading={volcanoStatus === "loading"}
                error={volcanoError}
                value={
                  highestAlertVolcano
                    ? `L${highestAlertVolcano.latestBulletin?.alertLevel ?? 0}`
                    : "—"
                }
                unit={highestAlertVolcano ? "Alert" : undefined}
                subtitle={
                  highestAlertVolcano?.latestBulletin?.alertDescription ||
                  (volcanoes.length > 0
                    ? `${volcanoes.length} monitored volcanoes`
                    : "No volcano bulletins recorded yet")
                }
                footerMeta={
                  highestAlertVolcano
                    ? `${highestAlertVolcano.name}, ${highestAlertVolcano.province}`
                    : "GET /api/volcanoes"
                }
                observedAtLabel={
                  highestAlertVolcano?.latestBulletin?.bulletinDate
                }
                onPress={() =>
                  router.push({
                    pathname: "/map",
                    params: highestAlertVolcano
                      ? {
                          hazard: "Volcanoes",
                          lat: String(highestAlertVolcano.latitude),
                          lng: String(highestAlertVolcano.longitude),
                          focus: highestAlertVolcano.name,
                        }
                      : { hazard: "Volcanoes" },
                  })
                }
              />
            </View>
          </View>

          <View style={isWide ? styles.twoColRow : styles.oneColStack}>
            <View style={isWide ? styles.twoColCell : undefined}>
              <TelemetryCard
                title="Typhoons"
                icon={
                  <MaterialCommunityIcons
                    name="weather-hurricane"
                    size={18}
                    color={colors.icon}
                  />
                }
                badgeLabel={
                  typhoonStatus === "live"
                    ? typhoons[0]?.isSample
                      ? "DEMO"
                      : `${typhoons.length} ACTIVE`
                    : typhoonStatus === "error"
                      ? "ERROR"
                      : "SYNCING"
                }
                severity={
                  typhoons[0]
                    ? typhoons[0].maximumSustainedWindKph >= 118
                      ? "critical"
                      : "high"
                    : "normal"
                }
                loading={typhoonStatus === "loading"}
                error={typhoonError}
                value={
                  typhoons[0]
                    ? `${Math.round(typhoons[0].maximumSustainedWindKph)}`
                    : "0"
                }
                unit={typhoons[0] ? "km/h" : "Active"}
                subtitle={
                  typhoons[0]
                    ? `Typhoon ${typhoons[0].name} (Gusts ${Math.round(typhoons[0].gustinessKph)} km/h)`
                    : "No active typhoons in PAR"
                }
                footerMeta={
                  typhoons[0]
                    ? `${typhoons[0].movementDirection} at ${Math.round(typhoons[0].movementSpeedKph)} km/h`
                    : "GET /api/typhoons"
                }
                observedAtLabel={
                  typhoons[0]
                    ? formatIsoTime(typhoons[0].observedAt)
                    : undefined
                }
                onPress={() =>
                  router.push({
                    pathname: "/map",
                    params: typhoons[0]
                      ? {
                          hazard: "Typhoons",
                          lat: String(typhoons[0].latitude),
                          lng: String(typhoons[0].longitude),
                          focus: typhoons[0].name,
                        }
                      : { hazard: "Typhoons" },
                  })
                }
              />
            </View>

            <View style={isWide ? styles.twoColCell : undefined}>
              <TelemetryCard
                title="Flood Risk"
                icon={<Ionicons name="water" size={17} color={colors.icon} />}
                badgeLabel={
                  floodStatus === "live"
                    ? elevatedFloodCount > 0
                      ? `${elevatedFloodCount} ELEVATED`
                      : `${floodRisks.length} BASINS`
                    : floodStatus === "error"
                      ? "ERROR"
                      : "SYNCING"
                }
                severity={
                  topFloodBasin
                    ? topFloodBasin.riskLevel === "CRITICAL"
                      ? "critical"
                      : topFloodBasin.riskLevel === "HIGH"
                        ? "high"
                        : topFloodBasin.riskLevel === "MODERATE"
                          ? "advisory"
                          : "normal"
                    : "neutral"
                }
                loading={floodStatus === "loading"}
                error={floodError}
                value={topFloodBasin ? topFloodBasin.riskLevel : "—"}
                unit={
                  topFloodBasin
                    ? topFloodBasin.rainfallAdvisoryLevel
                    : undefined
                }
                subtitle={
                  topFloodBasin
                    ? `${topFloodBasin.basinName} • ${topFloodBasin.status}`
                    : "No PAGASA basin records synced yet"
                }
                footerMeta={
                  topFloodBasin
                    ? `PAGASA: ${floodRisks.length} Major River Basins`
                    : "GET /api/floods"
                }
                observedAtLabel={
                  topFloodBasin
                    ? formatIsoTime(topFloodBasin.observedAt)
                    : undefined
                }
                onPress={() =>
                  router.push({
                    pathname: "/map",
                    params: topFloodBasin
                      ? {
                          hazard: "Floods",
                          focus: topFloodBasin.basinCode,
                        }
                      : { hazard: "Floods" },
                  })
                }
              />
            </View>
          </View>
        </View>

        {/* Status / Warning Banner (Active High-Level Events) */}
        <View
          style={[
            styles.warningCard,
            {
              backgroundColor: colors.warningBg,
              borderColor: colors.warningBorder,
            },
          ]}
        >
          <Pressable
            onPress={() => router.push("/alerts")}
            style={({ pressed }) => [
              styles.warningTopRow,
              pressed && styles.cardPressed,
            ]}
          >
            <View style={styles.warningIconBadge}>
              <Ionicons
                name={apiErrors.length > 0 ? "alert-circle" : "warning"}
                size={18}
                color="#FFFFFF"
              />
            </View>
            <View style={styles.warningTextContainer}>
              <Text
                style={[styles.warningTitle, { color: colors.warningTitle }]}
              >
                {apiErrors.length > 0
                  ? "Backend API Error"
                  : anyLoading
                    ? "Syncing Hazard Data..."
                    : liveAlerts.length > 0
                      ? `${liveAlerts.length} Active High-Level ${liveAlerts.length === 1 ? "Event" : "Events"}`
                      : "All Clear — No High-Level Events"}
              </Text>
              <Text
                style={[
                  styles.warningDescription,
                  { color: colors.warningBody },
                ]}
              >
                {apiErrors.length > 0
                  ? apiErrors.join(" | ")
                  : anyLoading
                    ? "Fetching live records from SirGRAMS.API..."
                    : liveAlerts.length > 0
                      ? "Ongoing Volcano L2+, M 4.5+ quakes, storms (≥62 km/h), and High/Critical floods:"
                      : "No high-level volcanic (L2+), seismic (M 4.5+), typhoon, or flood alerts active."}
              </Text>
            </View>
          </Pressable>

          {liveAlerts.length > 0 && (
            <View style={{ marginTop: 10, gap: 8 }}>
              {liveAlerts.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={item.onPress}
                  style={({ pressed }) => [
                    {
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 10,
                      padding: 10,
                      borderRadius: 10,
                      backgroundColor: colors.surface,
                      borderWidth: 1,
                      borderColor: colors.border,
                    },
                    pressed && styles.cardPressed,
                  ]}
                >
                  <View
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 8,
                      backgroundColor: item.iconBg,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Ionicons name={item.iconName} size={15} color="#FFFFFF" />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 6,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 13,
                          fontWeight: "700",
                          color: colors.text,
                          flex: 1,
                        }}
                        numberOfLines={1}
                      >
                        {item.title}
                      </Text>
                      <View
                        style={{
                          backgroundColor: item.severityBg,
                          paddingHorizontal: 6,
                          paddingVertical: 2,
                          borderRadius: 5,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 9,
                            fontWeight: "800",
                            color: item.severityColor,
                          }}
                        >
                          {item.severityLabel}
                        </Text>
                      </View>
                    </View>
                    <Text
                      style={{
                        fontSize: 11,
                        color: colors.textSecondary,
                      }}
                      numberOfLines={2}
                    >
                      {item.body}
                    </Text>
                    <Text
                      style={{
                        fontSize: 10,
                        fontWeight: "600",
                        color: colors.textMuted,
                      }}
                      numberOfLines={1}
                    >
                      {item.regionTag}
                      {item.timeLabel ? ` • ${item.timeLabel}` : ""}
                    </Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={colors.textMuted}
                  />
                </Pressable>
              ))}
            </View>
          )}

          <Text style={[styles.warningTimestamp, { marginTop: 10 }]}>
            {lastUpdated
              ? `UPDATED: ${formatPhtTime(lastUpdated)} PHT`
              : anyLoading
                ? "CONNECTING TO API..."
                : "NOT SYNCED"}
          </Text>
        </View>

        {/* Compact PANaHON-style Risk Telemetry Legend */}
        <View style={{ marginBottom: 18 }}>
          <HazardLegendBar title="MULTI-HAZARD RISK TELEMETRY SCALE" />
        </View>

        {/* PAGASA Rainfall Advisory Scale (Static Reference Legend) */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
            PAGASA RAINFALL ADVISORY SCALE
          </Text>
        </View>

        <Pressable
          onPress={() =>
            router.push({ pathname: "/map", params: { hazard: "Rainfall" } })
          }
          style={({ pressed }) => [
            styles.rainfallScaleRow,
            pressed && styles.cardPressed,
          ]}
        >
          <View
            style={[
              styles.scaleCard,
              styles.yellowScale,
              isDark && { backgroundColor: "#2B2310", borderColor: "#854D0E" },
            ]}
          >
            <Text
              style={[
                styles.scaleName,
                { color: isDark ? "#FACC15" : "#854D0E" },
              ]}
            >
              YELLOW
            </Text>
            <Text style={[styles.scaleRange, { color: colors.text }]}>
              7.5–15 mm/hr
            </Text>
            <Text style={[styles.scaleDesc, { color: colors.textSecondary }]}>
              Potentially hazardous
            </Text>
          </View>

          <View
            style={[
              styles.scaleCard,
              styles.orangeScale,
              isDark && { backgroundColor: "#2D1A10", borderColor: "#C2410C" },
            ]}
          >
            <Text
              style={[
                styles.scaleName,
                { color: isDark ? "#FB923C" : "#9A3412" },
              ]}
            >
              ORANGE
            </Text>
            <Text style={[styles.scaleRange, { color: colors.text }]}>
              15–30 mm/hr
            </Text>
            <Text style={[styles.scaleDesc, { color: colors.textSecondary }]}>
              Hazardous
            </Text>
          </View>

          <View
            style={[
              styles.scaleCard,
              styles.redScale,
              isDark && { backgroundColor: "#2D1216", borderColor: "#B91C1C" },
            ]}
          >
            <Text
              style={[
                styles.scaleName,
                { color: isDark ? "#F87171" : "#991B1B" },
              ]}
            >
              RED
            </Text>
            <Text style={[styles.scaleRange, { color: colors.text }]}>
              &gt;30 mm/hr
            </Text>
            <Text style={[styles.scaleDesc, { color: colors.textSecondary }]}>
              Extremely hazardous
            </Text>
          </View>
        </Pressable>

        {/* Go-Health Bag & Calamity Preparedness Checklist (RBAC-Protected) */}
        <View style={styles.alertsSectionHeader}>
          <Text style={[styles.alertsTitle, { color: colors.text }]}>
            Go-Health Bag &amp; Preparedness
          </Text>
        </View>

        <Pressable
          onPress={() =>
            isAuthenticated ? setGoBagModalVisible(true) : router.push("/login")
          }
          style={({ pressed }) => [
            styles.feedPanel,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              padding: 14,
              gap: 10,
            },
            pressed && styles.cardPressed,
          ]}
        >
          {isAuthenticated ? (
            (() => {
              const totalKit = SURVIVAL_KIT_ITEMS.length;
              const pct = Math.round((packedCount / totalKit) * 100);
              return (
                <>
                  <View style={styles.feedRowCompact}>
                    <View style={styles.feedLeft}>
                      <View
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 9,
                          backgroundColor: isDark ? "#143322" : "#DCFCE7",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <MaterialCommunityIcons
                          name="medical-bag"
                          size={20}
                          color="#22C55E"
                        />
                      </View>
                      <View>
                        <Text style={[styles.feedName, { color: colors.text }]}>
                          Essential Survival Kit Checklist
                        </Text>
                        <Text
                          style={[
                            styles.feedEndpoint,
                            { color: colors.textMuted },
                          ]}
                        >
                          {packedCount} of {totalKit} items packed ({pct}%
                          ready)
                        </Text>
                      </View>
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color={colors.textMuted}
                    />
                  </View>

                  <View
                    style={{
                      height: 6,
                      borderRadius: 3,
                      backgroundColor: colors.surfaceMuted,
                      overflow: "hidden",
                    }}
                  >
                    <View
                      style={{
                        width: `${pct}%`,
                        height: "100%",
                        borderRadius: 3,
                        backgroundColor: pct >= 75 ? "#22C55E" : "#F59E0B",
                      }}
                    />
                  </View>

                  <View style={styles.quickOpsRow}>
                    {[
                      "Essential",
                      "Typhoon / Flood",
                      "Earthquake",
                      "Volcano",
                    ].map((cat) => (
                      <View
                        key={cat}
                        style={[
                          styles.kitTag,
                          {
                            backgroundColor: colors.surfaceMuted,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.kitTagText,
                            { color: colors.textSecondary },
                          ]}
                        >
                          {cat}
                        </Text>
                      </View>
                    ))}
                  </View>
                </>
              );
            })()
          ) : (
            <View style={styles.feedRowCompact}>
              <View style={styles.feedLeft}>
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 9,
                    backgroundColor: isDark ? "#1E3A5F" : "#EFF6FF",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Ionicons name="lock-closed" size={11} color="#2563EB" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.feedName, { color: colors.text }]}>
                    Sign In to Unlock
                  </Text>
                  <Text
                    style={[styles.feedEndpoint, { color: colors.textMuted }]}
                  >
                    Registered users save survival kit progress across sessions
                  </Text>
                </View>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={colors.textMuted}
              />
            </View>
          )}
        </Pressable>

        {/* Quick Map & Operations Actions */}
        <View style={[styles.sectionHeader, { marginTop: 18 }]}>
          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
            QUICK OPERATIONS
          </Text>
        </View>

        <View style={styles.quickOpsRow}>
          <Pressable
            onPress={() =>
              router.push({
                pathname: "/map",
                params: { hazard: "Earthquakes" },
              })
            }
            style={({ pressed }) => [
              styles.quickOpChip,
              { backgroundColor: colors.surface, borderColor: colors.border },
              pressed && styles.cardPressed,
            ]}
          >
            <Ionicons name="map-outline" size={15} color="#0284C7" />
            <Text style={[styles.quickOpText, { color: colors.text }]}>
              Open Live Map
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push("/alerts")}
            style={({ pressed }) => [
              styles.quickOpChip,
              { backgroundColor: colors.surface, borderColor: colors.border },
              pressed && styles.cardPressed,
            ]}
          >
            <Ionicons name="warning-outline" size={15} color="#D97706" />
            <Text style={[styles.quickOpText, { color: colors.text }]}>
              All Bulletins
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push("/notifications")}
            style={({ pressed }) => [
              styles.quickOpChip,
              { backgroundColor: colors.surface, borderColor: colors.border },
              pressed && styles.cardPressed,
            ]}
          >
            <Ionicons name="megaphone-outline" size={15} color="#DC2626" />
            <Text style={[styles.quickOpText, { color: colors.text }]}>
              NDRRMC Push
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Bottom Navigation */}
      <SirgramsBottomNav activeTab="dashboard" />

      {/* Go-Health Bag Bottom-Sheet Modal */}
      <GoBagModal
        visible={goBagModalVisible}
        onClose={() => setGoBagModalVisible(false)}
        onCountChange={setPackedCount}
      />

      {/* NDRRMC High-Risk Emergency Push Modal */}
      <NdrrmcAlertModal
        alert={activeNdrrmcAlert}
        acknowledging={acknowledgingId !== null}
        onAcknowledge={handleAcknowledgeNdrrmc}
        onViewDetails={() => {
          router.push("/notifications");
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  scrollContainer: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  contentContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 28,
  },
  titleSection: {
    marginBottom: 16,
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: "#0F172A",
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 4,
    lineHeight: 18,
  },
  warningCard: {
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  warningTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  warningIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: "#DC2626",
    alignItems: "center",
    justifyContent: "center",
  },
  warningTextContainer: {
    flex: 1,
  },
  warningTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#DC2626",
    marginBottom: 3,
  },
  warningDescription: {
    fontSize: 12,
    color: "#334155",
    lineHeight: 17,
  },
  warningTimestamp: {
    fontSize: 10,
    fontWeight: "700",
    color: "#991B1B",
    marginTop: 10,
    letterSpacing: 0.5,
  },
  metricsStack: {
    gap: 12,
    marginBottom: 20,
  },
  metricCard: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    padding: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  cardPressed: {
    opacity: 0.7,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  cardHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cardCategoryTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0F172A",
  },
  timeBadge: {
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  timeBadgeText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#475569",
  },
  activeBadge: {
    backgroundColor: "#EFF6FF",
  },
  activeBadgeText: {
    color: "#2563EB",
  },
  valueRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 6,
    marginVertical: 2,
  },
  majorValue: {
    fontSize: 32,
    fontWeight: "800",
    color: "#0F172A",
    letterSpacing: -1,
  },
  majorValueText: {
    fontSize: 26,
    fontWeight: "800",
    color: "#0F172A",
    letterSpacing: -0.5,
  },
  unitText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#94A3B8",
  },
  metricSublabel: {
    fontSize: 12,
    color: "#64748B",
    marginBottom: 10,
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  locationText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#334155",
  },
  trendRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  trendText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#0284C7",
  },
  saturationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  saturationRing: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: "#EA580C",
  },
  saturationText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#334155",
  },
  sectionHeader: {
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 0.6,
  },
  rainfallScaleRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },
  scaleCard: {
    flex: 1,
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
  },
  yellowScale: {
    backgroundColor: "#FEFCE8",
    borderColor: "#FEF08A",
  },
  orangeScale: {
    backgroundColor: "#FFF7ED",
    borderColor: "#FED7AA",
  },
  redScale: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
  },
  scaleName: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  scaleRange: {
    fontSize: 11,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 2,
  },
  scaleDesc: {
    fontSize: 9,
    color: "#64748B",
    lineHeight: 12,
  },
  thunderstormCard: {
    backgroundColor: "#FFFBEB",
    borderWidth: 1,
    borderColor: "#FDE68A",
    borderRadius: 10,
    padding: 12,
    marginBottom: 20,
  },
  thunderstormTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 6,
  },
  thunderstormIconContainer: {
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: "#FEF3C7",
    alignItems: "center",
    justifyContent: "center",
  },
  thunderstormHeading: {
    fontSize: 11,
    fontWeight: "800",
    color: "#92400E",
    letterSpacing: 0.3,
  },
  thunderstormText: {
    fontSize: 12,
    color: "#78350F",
    lineHeight: 17,
  },
  alertsSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  alertsTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0F172A",
  },
  viewAllText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#2563EB",
    letterSpacing: 0.4,
  },
  alertsList: {
    gap: 10,
  },
  alertRowCard: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 10,
    padding: 12,
  },
  alertTopBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  alertLeftHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  alertIconBadge: {
    width: 24,
    height: 24,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  alertItemTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0F172A",
  },
  alertTime: {
    fontSize: 11,
    fontWeight: "600",
    color: "#94A3B8",
  },
  alertBody: {
    fontSize: 12,
    color: "#475569",
    lineHeight: 16,
    marginBottom: 10,
  },
  tagsRow: {
    flexDirection: "row",
    gap: 6,
  },
  pillBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  pillBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.3,
  },
  errorInlineText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#DC2626",
    marginVertical: 8,
    lineHeight: 16,
  },
  metricsGridWide: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  gridCell: {
    width: "48.8%",
  },
  oneColStack: {
    gap: 12,
  },
  twoColRow: {
    flexDirection: "row",
    gap: 12,
    alignItems: "stretch",
  },
  twoColCell: {
    flex: 1,
    minWidth: 0,
  },
  feedPanel: {
    borderWidth: 1,
    borderRadius: 12,
    overflow: "hidden",
  },
  feedRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  feedLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  feedDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  feedName: {
    fontSize: 13,
    fontWeight: "700",
  },
  feedEndpoint: {
    fontSize: 11,
    fontWeight: "500",
    marginTop: 1,
  },
  feedRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  feedCount: {
    fontSize: 12,
    fontWeight: "700",
  },
  quickOpsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  quickOpChip: {
    flex: 1,
    minWidth: 105,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 10,
  },
  quickOpText: {
    fontSize: 12,
    fontWeight: "700",
  },
  feedRowCompact: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  kitTag: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  kitTagText: {
    fontSize: 10.5,
    fontWeight: "700",
  },
});
