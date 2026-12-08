import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PANAHON_TOKENS } from '@/constants/panahonTokens';
import { useAppTheme } from '@/context/ThemeContext';

interface LegendStop {
  label: string;
  detail?: string;
  color: string;
}

interface HazardLegendBarProps {
  title?: string;
  variant?: 'light' | 'hud';
  stops?: LegendStop[];
}

const DEFAULT_RISK_STOPS: LegendStop[] = [
  { label: 'LOW', detail: 'Normal', color: PANAHON_TOKENS.good },
  { label: 'MODERATE', detail: 'Yellow', color: PANAHON_TOKENS.warn },
  { label: 'HIGH', detail: 'Orange', color: PANAHON_TOKENS.high },
  { label: 'CRITICAL', detail: 'Red', color: PANAHON_TOKENS.crit },
];

/**
 * Compact PANaHON-style color scale legend for risk/rainfall telemetry.
 */
export function HazardLegendBar({
  title = 'RISK TELEMETRY SCALE',
  variant = 'light',
  stops = DEFAULT_RISK_STOPS,
}: HazardLegendBarProps) {
  const { isDark } = useAppTheme();
  const isHud = variant === 'hud' || isDark;

  return (
    <View style={[styles.container, isHud ? styles.containerHud : styles.containerLight]}>
      <Text style={[styles.title, isHud ? styles.titleHud : styles.titleLight]}>
        {title}
      </Text>
      <View style={styles.barRow}>
        {stops.map((stop) => (
          <View key={stop.label} style={styles.stopCol}>
            <View style={[styles.colorSegment, { backgroundColor: stop.color }]} />
            <Text style={[styles.stopLabel, isHud ? styles.textHud : styles.textLight]}>
              {stop.label}
            </Text>
            {stop.detail ? (
              <Text style={[styles.stopDetail, isHud ? styles.dimHud : styles.dimLight]}>
                {stop.detail}
              </Text>
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: PANAHON_TOKENS.radius,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  containerLight: {
    backgroundColor: PANAHON_TOKENS.surface,
    borderColor: PANAHON_TOKENS.border,
  },
  containerHud: {
    backgroundColor: PANAHON_TOKENS.hudSurface,
    borderColor: PANAHON_TOKENS.hudBorder,
  },
  title: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  titleLight: {
    color: PANAHON_TOKENS.inkMuted,
  },
  titleHud: {
    color: PANAHON_TOKENS.hudDim,
  },
  barRow: {
    flexDirection: 'row',
    gap: 6,
  },
  stopCol: {
    flex: 1,
    gap: 3,
  },
  colorSegment: {
    height: 6,
    borderRadius: 3,
  },
  stopLabel: {
    fontSize: 10,
    fontWeight: '800',
  },
  stopDetail: {
    fontSize: 9,
    fontWeight: '600',
  },
  textLight: {
    color: PANAHON_TOKENS.ink,
  },
  textHud: {
    color: PANAHON_TOKENS.hudText,
  },
  dimLight: {
    color: PANAHON_TOKENS.inkMuted,
  },
  dimHud: {
    color: PANAHON_TOKENS.hudDim,
  },
});
