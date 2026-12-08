import React, { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useAppTheme } from '@/context/ThemeContext';
import type { WindyForecastModalProps } from './WindyForecastModal';

type WindyOverlay = 'rain' | 'wind' | 'clouds' | 'temp';

const OVERLAYS: { id: WindyOverlay; label: string }[] = [
  { id: 'rain', label: 'Rain & Thunder' },
  { id: 'wind', label: 'Wind' },
  { id: 'clouds', label: 'Clouds' },
  { id: 'temp', label: 'Temp' },
];

export function WindyForecastModal({ visible, onClose }: WindyForecastModalProps) {
  const { colors, isDark } = useAppTheme();
  const [overlay, setOverlay] = useState<WindyOverlay>('rain');
  const windyKey = process.env.EXPO_PUBLIC_WINDY_API_KEY?.trim() ?? '';

  // Isolated iframe so Windy's Leaflet 1.4.0 libBoot.js never conflicts with our main Leaflet 1.9.4 map
  const srcDoc = useMemo(() => {
    if (!windyKey) return '';
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <script src="https://unpkg.com/leaflet@1.4.0/dist/leaflet.js"></script>
  <script src="https://api.windy.com/assets/map-forecast/libBoot.js"></script>
  <style>
    html, body, #windy { width: 100%; height: 100%; margin: 0; padding: 0; overflow: hidden; background: #0b0f14; }
  </style>
</head>
<body>
  <div id="windy"></div>
  <script>
    const options = {
      key: ${JSON.stringify(windyKey)},
      lat: 12.8797,
      lon: 121.774,
      zoom: 6,
      overlay: ${JSON.stringify(overlay)},
      verbose: false
    };
    windyInit(options, function(windyAPI) {
      try {
        windyAPI.store.set('overlay', ${JSON.stringify(overlay)});
      } catch (e) {}
    });
  </script>
</body>
</html>`;
  }, [overlay, windyKey]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        <Pressable style={styles.backdrop} onPress={onClose} />

        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
            <View style={styles.headerLeft}>
              <Ionicons name="rainy" size={18} color="#0284C7" />
              <View>
                <Text style={[styles.title, { color: colors.text }]}>
                  Windy Live Rainfall Forecast
                </Text>
                <Text style={[styles.subtitle, { color: colors.textMuted }]}>
                  Philippines • Interactive Forecast Timeline
                </Text>
              </View>
            </View>
            <Pressable onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={20} color={colors.textMuted} />
            </Pressable>
          </View>

          <View
            style={[
              styles.overlayBar,
              { backgroundColor: colors.surfaceMuted, borderBottomColor: colors.borderSubtle },
            ]}>
            {OVERLAYS.map((item) => {
              const active = overlay === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setOverlay(item.id)}
                  style={[
                    styles.overlayPill,
                    active
                      ? { backgroundColor: isDark ? '#2563EB' : '#0F172A' }
                      : { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
                  ]}>
                  <Text
                    style={[
                      styles.overlayText,
                      { color: active ? '#FFFFFF' : colors.textSecondary },
                    ]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.mapFrame}>
            {!windyKey ? (
              <View style={styles.emptyBox}>
                <Text style={[styles.subtitle, { color: colors.textMuted }]}>
                  Set EXPO_PUBLIC_WINDY_API_KEY in frontend/.env to enable Windy Rainfall Forecast.
                </Text>
              </View>
            ) : (
              <iframe
                key={overlay}
                srcDoc={srcDoc}
                title="Windy Rainfall Forecast"
                style={{ width: '100%', height: '100%', border: 'none' }}
              />
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
  },
  sheet: {
    height: '86%',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderWidth: 1,
    borderBottomWidth: 0,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  title: { fontSize: 15, fontWeight: '800' },
  subtitle: { fontSize: 11.5, marginTop: 1 },
  overlayBar: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  overlayPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 16,
  },
  overlayText: { fontSize: 11.5, fontWeight: '700' },
  mapFrame: {
    flex: 1,
    width: '100%',
  },
  emptyBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
});
