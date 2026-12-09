import React from 'react';
import { StyleSheet, View, Text, Pressable } from 'react-native';

import { PhilippineLeafletMap } from '@/components/sirgrams/PhilippineLeafletMap';
import { useAppTheme } from '@/context/ThemeContext';
import { type TyphoonDto, type TyphoonPositionDto } from '@/services/sirgramsApi';
import type { HazardLayer } from './PhilippineMapSvg';

interface RadarSatelliteViewProps {
  activeLayer?: HazardLayer;
  typhoon?: TyphoonDto | null;
  history?: TyphoonPositionDto[];
  onPress?: () => void;
}

function buildTelemetry(activeLayer: HazardLayer, typhoon?: TyphoonDto | null): {
  header: string;
  source: string;
  title: string;
  metrics: { label: string; value: string; color?: string }[];
} {
  if (typhoon) {
    return {
      header: 'LIVE TYPHOON TELEMETRY',
      source: typhoon.isSample ? 'DEMO SAMPLE • OPEN FULL MAP →' : 'PAGASA LIVE • OPEN FULL MAP →',
      title: `TYPHOON ${typhoon.name.toUpperCase()}${typhoon.isSample ? ' (DEMO)' : ''}`,
      metrics: [
        { label: 'MAX WINDS', value: `${Math.round(typhoon.maximumSustainedWindKph)} km/h` },
        { label: 'GUSTS', value: `${Math.round(typhoon.gustinessKph)} km/h` },
        { label: 'MOVEMENT', value: `${typhoon.movementDirection} ${Math.round(typhoon.movementSpeedKph)} km/h` },
      ],
    };
  }

  return {
    header: `LIVE ${activeLayer.toUpperCase()} MAP`,
    source: 'SIRGRAMS LIVE',
    title: 'NO ACTIVE TYPHOON IN PAR',
    metrics: [
      { label: 'MAX WINDS', value: '—' },
      { label: 'GUSTS', value: '—' },
      { label: 'STATUS', value: 'ALL CLEAR', color: '#38BDF8' },
    ],
  };
}

export function RadarSatelliteView({
  activeLayer = 'typhoon',
  typhoon,
  onPress,
}: RadarSatelliteViewProps) {
  const { colors } = useAppTheme();
  const data = buildTelemetry(activeLayer, typhoon);

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      {/* Top Header */}
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.headerRow,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
          pressed && onPress && { opacity: 0.75 },
        ]}>
        <View style={styles.liveIndicator}>
          <View style={styles.redDot} />
          <Text style={[styles.liveText, { color: colors.text }]}>{data.header}</Text>
        </View>
        <Text style={[styles.updateText, { color: onPress ? '#0284C7' : colors.textMuted }]}>
          {data.source}
        </Text>
      </Pressable>

      {/* Uniform Real Leaflet Map (same component as map.tsx) */}
      <View style={styles.mapFrame}>
        <PhilippineLeafletMap
          activeLayer="typhoon"
          earthquakes={[]}
          volcanoes={[]}
          typhoons={typhoon ? [typhoon] : []}
          floodRisks={[]}
          rainfallPoints={[]}
          focusTarget={
            typhoon
              ? { lat: typhoon.latitude, lng: typhoon.longitude, label: typhoon.name }
              : null
          }
          compact
        />
      </View>

      {/* Bottom Telemetry Ribbon */}
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.statsOverlay, pressed && onPress && { opacity: 0.9 }]}>
        <Text style={styles.systemName}>{data.title}</Text>
        <View style={styles.metricsRow}>
          {data.metrics.map((metric, idx) => (
            <React.Fragment key={metric.label}>
              {idx > 0 && <View style={styles.metricDivider} />}
              <View style={styles.metricItem}>
                <Text style={styles.metricLabel}>{metric.label}</Text>
                <Text
                  style={[
                    styles.metricValue,
                    metric.color ? { color: metric.color } : undefined,
                  ]}>
                  {metric.value}
                </Text>
              </View>
            </React.Fragment>
          ))}
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 14,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  redDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#DC2626',
  },
  liveText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  updateText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  mapFrame: {
    width: '100%',
    height: 260,
    position: 'relative',
    backgroundColor: '#E2E8F0',
  },
  statsOverlay: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  systemName: {
    fontSize: 12,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: 0.4,
    marginBottom: 8,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metricItem: {
    flex: 1,
    alignItems: 'center',
  },
  metricDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#334155',
  },
  metricLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  metricValue: {
    fontSize: 12,
    fontWeight: '800',
    color: '#38BDF8',
  },
});
