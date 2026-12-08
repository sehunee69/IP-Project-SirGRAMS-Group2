import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { useAppTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import {
  AlertNotificationDto,
  deleteNotification,
  fetchNotifications,
  formatApiError,
  markAllNotificationsRead,
  markNotificationRead,
  syncHighRiskNotifications,
} from '@/services/sirgramsApi';

interface NotificationDropdownModalProps {
  visible: boolean;
  onClose: () => void;
  onUnreadCountChange?: (count: number) => void;
}

const SEVERITY_BADGE: Record<string, { bg: string; text: string }> = {
  CRITICAL: { bg: '#FEE2E2', text: '#DC2626' },
  WARNING: { bg: '#FEF3C7', text: '#B45309' },
  ADVISORY: { bg: '#E0F2FE', text: '#0284C7' },
};

function formatShortTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString('en-PH', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

function getIcon(hazardType: string) {
  switch (hazardType) {
    case 'Typhoon':
      return { type: 'mci' as const, name: 'weather-hurricane', bg: '#EA580C' };
    case 'Flood':
      return { type: 'ion' as const, name: 'water', bg: '#0284C7' };
    case 'Volcano':
      return { type: 'ion' as const, name: 'flame', bg: '#D97706' };
    case 'Earthquake':
      return { type: 'ion' as const, name: 'pulse', bg: '#B91C1C' };
    default:
      return { type: 'ion' as const, name: 'warning', bg: '#DC2626' };
  }
}

export function NotificationDropdownModal({
  visible,
  onClose,
  onUnreadCountChange,
}: NotificationDropdownModalProps) {
  const router = useRouter();
  const { colors, isDark } = useAppTheme();
  const { isAuthenticated } = useAuth();
  const [items, setItems] = useState<AlertNotificationDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadLatest = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchNotifications({ limit: 4 });
      setItems(data);
      onUnreadCountChange?.(data.filter((n) => !n.isRead).length);
    } catch (err) {
      setItems([]);
      setError(formatApiError(err));
    } finally {
      setLoading(false);
    }
  }, [onUnreadCountChange]);

  useEffect(() => {
    if (visible) {
      loadLatest();
    }
  }, [visible, loadLatest]);

  const handleSync = async () => {
    setSyncing(true);
    setError(null);
    try {
      const res = await syncHighRiskNotifications();
      const latestFour = res.notifications.slice(0, 4);
      setItems(latestFour);
      onUnreadCountChange?.(res.notifications.filter((n) => !n.isRead).length);
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setSyncing(false);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      onUnreadCountChange?.(0);
    } catch (err) {
      setError(formatApiError(err));
    }
  };

  const handleDismiss = async (id: string) => {
    try {
      await deleteNotification(id);
      setItems((prev) => {
        const next = prev.filter((n) => n.id !== id);
        onUnreadCountChange?.(next.filter((n) => !n.isRead).length);
        return next;
      });
    } catch (err) {
      setError(formatApiError(err));
    }
  };

  const handlePressItem = async (item: AlertNotificationDto) => {
    if (isAuthenticated && !item.isRead) {
      try {
        await markNotificationRead(item.id);
        setItems((prev) => {
          const next = prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n));
          onUnreadCountChange?.(next.filter((n) => !n.isRead).length);
          return next;
        });
      } catch {
        // continue navigation
      }
    }
    onClose();
    if (item.hazardType === 'Earthquake') {
      router.push({ pathname: '/map', params: { hazard: 'Earthquakes' } });
    } else if (item.hazardType === 'Typhoon') {
      router.push({ pathname: '/map', params: { hazard: 'Typhoons' } });
    } else if (item.hazardType === 'Flood') {
      router.push({ pathname: '/map', params: { hazard: 'Floods' } });
    } else if (item.hazardType === 'Volcano') {
      router.push({ pathname: '/map', params: { hazard: 'Volcanoes' } });
    } else {
      router.push('/alerts');
    }
  };

  const unreadCount = items.filter((n) => !n.isRead).length;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      <View style={styles.root}>
        {/* Click-outside transparent backdrop so the underlying screen remains visible */}
        <Pressable style={styles.backdrop} onPress={onClose} />

        {/* Top-Right Drop Modal */}
        <View
          style={[
            styles.dropdown,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}>
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
            <View style={styles.headerLeft}>
              <Text style={[styles.title, { color: colors.text }]}>Notifications</Text>
              {unreadCount > 0 && (
                <View style={styles.countBadge}>
                  <Text style={styles.countText}>{unreadCount}</Text>
                </View>
              )}
            </View>

            <View style={styles.headerActions}>
              {isAuthenticated ? (
                <>
                  <Pressable
                    disabled={syncing}
                    onPress={handleSync}
                    hitSlop={6}
                    style={({ pressed }) => [
                      styles.iconAction,
                      { backgroundColor: colors.surfaceMuted },
                      (pressed || syncing) && styles.pressed,
                    ]}
                    accessibilityLabel="Sync high-risk alerts">
                    <Ionicons name="sync" size={14} color={colors.icon} />
                  </Pressable>

                  {unreadCount > 0 && (
                    <Pressable onPress={handleMarkAllRead} hitSlop={6}>
                      <Text style={styles.markReadText}>Mark read</Text>
                    </Pressable>
                  )}
                </>
              ) : (
                <Pressable
                  onPress={() => {
                    onClose();
                    router.push('/login');
                  }}
                  hitSlop={6}>
                  <Text style={styles.markReadText}>Sign in</Text>
                </Pressable>
              )}

              <Pressable onPress={onClose} hitSlop={6}>
                <Ionicons name="close" size={18} color={colors.textMuted} />
              </Pressable>
            </View>
          </View>

          {/* Body: Latest 3-4 notifications */}
          {loading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="small" color={colors.text} />
              <Text style={[styles.mutedText, { color: colors.textMuted }]}>
                Loading latest alerts...
              </Text>
            </View>
          ) : error ? (
            <View style={styles.centerBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : items.length === 0 ? (
            <View style={styles.centerBox}>
              <Ionicons name="notifications-off-outline" size={24} color={colors.textMuted} />
              <Text style={[styles.mutedText, { color: colors.textMuted }]}>
                No recent notifications. Tap sync to scan live hazards.
              </Text>
            </View>
          ) : (
            <View style={styles.list}>
              {items.slice(0, 4).map((item, idx, arr) => {
                const badge = SEVERITY_BADGE[item.severity] ?? SEVERITY_BADGE.ADVISORY;
                const icon = getIcon(item.hazardType);
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => handlePressItem(item)}
                    style={({ pressed }) => [
                      styles.row,
                      idx < arr.length - 1 && {
                        borderBottomWidth: 1,
                        borderBottomColor: colors.borderSubtle,
                      },
                      item.isNdrrmcAlert &&
                        !item.isRead && { backgroundColor: colors.warningBg },
                      pressed && styles.pressed,
                    ]}>
                    <View style={[styles.iconBox, { backgroundColor: icon.bg }]}>
                      {icon.type === 'mci' ? (
                        <MaterialCommunityIcons
                          name={icon.name as any}
                          size={15}
                          color="#FFFFFF"
                        />
                      ) : (
                        <Ionicons name={icon.name as any} size={15} color="#FFFFFF" />
                      )}
                    </View>

                    <View style={styles.rowBody}>
                      <View style={styles.rowTop}>
                        <Text
                          style={[styles.rowTitle, { color: colors.text }]}
                          numberOfLines={1}>
                          {item.title}
                        </Text>
                        {isAuthenticated && (
                          <Pressable
                            hitSlop={8}
                            onPress={(e) => {
                              e.stopPropagation();
                              handleDismiss(item.id);
                            }}>
                            <Ionicons name="close" size={14} color={colors.textMuted} />
                          </Pressable>
                        )}
                      </View>

                      <Text
                        style={[styles.rowMsg, { color: colors.textSecondary }]}
                        numberOfLines={2}>
                        {item.message}
                      </Text>

                      <View style={styles.rowMeta}>
                        <View style={styles.pills}>
                          <View style={[styles.pill, { backgroundColor: badge.bg }]}>
                            <Text style={[styles.pillText, { color: badge.text }]}>
                              {item.severity}
                            </Text>
                          </View>
                          {item.isNdrrmcAlert && (
                            <View style={[styles.pill, { backgroundColor: '#991B1B' }]}>
                              <Text style={[styles.pillText, { color: '#FFFFFF' }]}>NDRRMC</Text>
                            </View>
                          )}
                        </View>
                        <Text style={[styles.timeText, { color: colors.textMuted }]}>
                          {formatShortTime(item.createdAt)}
                        </Text>
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}

          {/* Footer link to full Notifications / NDRRMC Broadcast composer */}
          <Pressable
            onPress={() => {
              onClose();
              router.push('/notifications');
            }}
            style={({ pressed }) => [
              styles.footer,
              {
                backgroundColor: colors.surfaceMuted,
                borderTopColor: colors.borderSubtle,
              },
              pressed && styles.pressed,
            ]}>
            <Text style={[styles.footerText, { color: isDark ? '#4A9EFF' : '#0284C7' }]}>
              Manage All &amp; Broadcast NDRRMC Alert
            </Text>
            <Ionicons
              name="arrow-forward"
              size={14}
              color={isDark ? '#4A9EFF' : '#0284C7'}
            />
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    position: 'relative',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.18)',
  },
  dropdown: {
    position: 'absolute',
    top: 62,
    right: 14,
    width: '92%',
    maxWidth: 360,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 16,
    elevation: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  title: {
    fontSize: 14,
    fontWeight: '800',
  },
  countBadge: {
    backgroundColor: '#DC2626',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  countText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconAction: {
    width: 26,
    height: 26,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markReadText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0284C7',
  },
  centerBox: {
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  mutedText: {
    fontSize: 12,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#DC2626',
    textAlign: 'center',
  },
  list: {
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  iconBox: {
    width: 28,
    height: 28,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  rowBody: {
    flex: 1,
    gap: 3,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  rowTitle: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '800',
  },
  rowMsg: {
    fontSize: 11.5,
    lineHeight: 15,
  },
  rowMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 3,
  },
  pills: {
    flexDirection: 'row',
    gap: 5,
  },
  pill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  pillText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  timeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  footerText: {
    fontSize: 12,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.75,
  },
});
