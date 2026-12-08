import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';

import {
  PANAHON_TOKENS,
  TelemetrySeverity,
  getSeverityColors,
} from '@/constants/panahonTokens';
import { useAppTheme } from '@/context/ThemeContext';

export interface TelemetryCardProps {
  title: string;
  icon: React.ReactNode;
  badgeLabel: string;
  severity?: TelemetrySeverity;
  loading?: boolean;
  error?: string | null;
  value?: string;
  unit?: string;
  subtitle: string;
  footerMeta: string;
  observedAtLabel?: string;
  onPress?: () => void;
}

/**
 * Dense PANaHON-inspired telemetry KPI card with left severity bar,
 * explicit observed/source metadata strip, and Loading/Error states.
 */
export function TelemetryCard({
  title,
  icon,
  badgeLabel,
  severity = 'neutral',
  loading = false,
  error = null,
  value,
  unit,
  subtitle,
  footerMeta,
  observedAtLabel,
  onPress,
}: TelemetryCardProps) {
  const { colors } = useAppTheme();
  const palette = getSeverityColors(error ? 'critical' : severity);

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderLeftColor: palette.accent,
        },
        pressed && onPress && styles.cardPressed,
      ]}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          {icon}
          <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: palette.bg }]}>
          <View style={[styles.badgeDot, { backgroundColor: palette.accent }]} />
          <Text style={[styles.badgeText, { color: palette.ink }]}>{badgeLabel}</Text>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator
          size="small"
          color={colors.text}
          style={styles.loader}
        />
      ) : error ? (
        <Text style={styles.errorText} numberOfLines={2}>
          {error}
        </Text>
      ) : (
        <>
          <View style={styles.metricRow}>
            <Text style={[styles.valueText, { color: colors.text }]}>{value ?? '—'}</Text>
            {unit ? <Text style={[styles.unitText, { color: colors.textMuted }]}>{unit}</Text> : null}
          </View>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]} numberOfLines={2}>
            {subtitle}
          </Text>
        </>
      )}

      <View style={[styles.footer, { borderTopColor: colors.borderSubtle }]}>
        <View style={styles.footerLeft}>
          <Text style={[styles.footerMeta, { color: colors.textSecondary }]} numberOfLines={1}>
            {footerMeta}
          </Text>
          {observedAtLabel ? (
            <Text style={[styles.observedText, { color: colors.textMuted }]} numberOfLines={1}>
              OBS: {observedAtLabel}
            </Text>
          ) : null}
        </View>
        {onPress ? (
          <Feather name="arrow-right" size={15} color={colors.textMuted} />
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: PANAHON_TOKENS.surface,
    borderWidth: 1,
    borderColor: PANAHON_TOKENS.border,
    borderLeftWidth: 4,
    borderRadius: PANAHON_TOKENS.radius,
    padding: 13,
    gap: 6,
    justifyContent: 'space-between',
  },
  cardPressed: {
    opacity: 0.85,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  title: {
    fontSize: 13,
    fontWeight: '800',
    color: PANAHON_TOKENS.ink,
    letterSpacing: 0.1,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: PANAHON_TOKENS.radiusSm,
  },
  badgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  loader: {
    alignSelf: 'flex-start',
    marginVertical: 10,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    color: PANAHON_TOKENS.critInk,
    lineHeight: 16,
    marginVertical: 4,
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginTop: 2,
  },
  valueText: {
    fontSize: 28,
    fontWeight: '900',
    color: PANAHON_TOKENS.ink,
    letterSpacing: -0.6,
  },
  unitText: {
    fontSize: 13,
    fontWeight: '700',
    color: PANAHON_TOKENS.inkMuted,
  },
  subtitle: {
    fontSize: 12,
    color: PANAHON_TOKENS.inkSecondary,
    lineHeight: 16,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 8,
    marginTop: 4,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  footerLeft: {
    flex: 1,
    gap: 2,
  },
  footerMeta: {
    fontSize: 11,
    fontWeight: '700',
    color: PANAHON_TOKENS.inkSecondary,
  },
  observedText: {
    fontSize: 10,
    fontWeight: '600',
    color: PANAHON_TOKENS.inkMuted,
  },
});
