import React from 'react';
import { StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useAppTheme } from '@/context/ThemeContext';

interface SirgramsLogoBadgeProps {
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_MAP = {
  sm: { box: 26, radius: 7, icon: 16 },
  md: { box: 34, radius: 9, icon: 20 },
  lg: { box: 52, radius: 14, icon: 30 },
} as const;

/**
 * Default SirGRAMS brand icon badge (radar mark in dark rounded tile).
 */
export function SirgramsLogoBadge({ size = 'sm' }: SirgramsLogoBadgeProps) {
  const { isDark } = useAppTheme();
  const dims = SIZE_MAP[size];

  return (
    <View
      style={[
        styles.badge,
        {
          width: dims.box,
          height: dims.box,
          borderRadius: dims.radius,
          backgroundColor: isDark ? '#1E293B' : '#0F172A',
          borderWidth: isDark ? 1 : 0,
          borderColor: '#334155',
        },
      ]}>
      <MaterialCommunityIcons name="radar" size={dims.icon} color="#FFFFFF" />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
