import React, { useEffect, useRef } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  Vibration,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { AlertNotificationDto } from '@/services/sirgramsApi';
import { useAppTheme } from '@/context/ThemeContext';

interface NdrrmcAlertModalProps {
  alert: AlertNotificationDto | null;
  acknowledging?: boolean;
  onAcknowledge: (alert: AlertNotificationDto) => void;
  onViewDetails: (alert: AlertNotificationDto) => void;
}

export function NdrrmcAlertModal({
  alert,
  acknowledging = false,
  onAcknowledge,
  onViewDetails,
}: NdrrmcAlertModalProps) {
  const { colors } = useAppTheme();
  const notifiedIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!alert || notifiedIdRef.current === alert.id) return;
    notifiedIdRef.current = alert.id;

    if (Platform.OS !== 'web') {
      Vibration.vibrate([0, 400, 200, 400]);
      return;
    }

    if (typeof window !== 'undefined' && 'Notification' in window) {
      const triggerWebPush = () => {
        try {
          new window.Notification(alert.title, {
            body: `${alert.region} — ${alert.message}`,
            tag: alert.id,
          });
        } catch {
          // Browser blocked notification
        }
      };

      if (window.Notification.permission === 'granted') {
        triggerWebPush();
      } else if (window.Notification.permission === 'default') {
        window.Notification.requestPermission().then((perm) => {
          if (perm === 'granted') triggerWebPush();
        });
      }
    }
  }, [alert]);

  if (!alert) return null;

  const isCritical = alert.severity === 'CRITICAL';
  const headerBg = isCritical ? '#991B1B' : '#B45309';

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent>
      <View style={styles.backdrop}>
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <View style={[styles.banner, { backgroundColor: headerBg }]}>
            <View style={styles.bannerTop}>
              <Ionicons name="warning" size={22} color="#FFFFFF" />
              <Text style={styles.bannerAgency}>NDRRMC EMERGENCY ALERT</Text>
            </View>
            <View style={styles.severityPill}>
              <Text style={styles.severityPillText}>
                {alert.severity} • {alert.hazardType.toUpperCase()}
              </Text>
            </View>
          </View>

          <View style={styles.body}>
            <Text style={[styles.title, { color: colors.text }]}>{alert.title}</Text>
            <Text style={styles.region}>AFFECTED AREA: {alert.region}</Text>
            <Text style={[styles.message, { color: colors.textSecondary }]}>{alert.message}</Text>
            <Text style={[styles.timestamp, { color: colors.textMuted }]}>
              ISSUED: {new Date(alert.createdAt).toLocaleString('en-PH')}
            </Text>

            <View style={styles.actions}>
              <Pressable
                style={({ pressed }) => [
                  styles.secondaryBtn,
                  { borderColor: colors.border, backgroundColor: colors.surfaceMuted },
                  pressed && styles.btnPressed,
                ]}
                onPress={() => onViewDetails(alert)}>
                <Text style={[styles.secondaryBtnText, { color: colors.text }]}>VIEW ALERTS</Text>
              </Pressable>

              <Pressable
                disabled={acknowledging}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  { backgroundColor: headerBg },
                  (pressed || acknowledging) && styles.btnPressed,
                ]}
                onPress={() => onAcknowledge(alert)}>
                <Text style={styles.primaryBtnText}>
                  {acknowledging ? 'SAVING...' : 'ACKNOWLEDGE'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#DC2626',
  },
  banner: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 8,
  },
  bannerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bannerAgency: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  severityPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  severityPillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  body: {
    padding: 16,
    gap: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  region: {
    fontSize: 11,
    fontWeight: '800',
    color: '#B91C1C',
    letterSpacing: 0.4,
  },
  message: {
    fontSize: 13,
    color: '#334155',
    lineHeight: 19,
  },
  timestamp: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
    marginTop: 4,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  secondaryBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingVertical: 11,
    alignItems: 'center',
  },
  secondaryBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#334155',
  },
  primaryBtn: {
    flex: 1,
    borderRadius: 8,
    paddingVertical: 11,
    alignItems: 'center',
  },
  primaryBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  btnPressed: {
    opacity: 0.8,
  },
});
