import React, { useCallback, useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Pressable,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Modal,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { NdrrmcAlertModal } from '@/components/sirgrams/NdrrmcAlertModal';
import { useAppTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import {
  AlertNotificationDto,
  CreateAlertNotificationRequest,
  createAlertNotification,
  deleteNotification,
  fetchNotifications,
  formatApiError,
  markAllNotificationsRead,
  markNotificationRead,
  syncHighRiskNotifications,
} from '@/services/sirgramsApi';

type SeverityLevel = 'CRITICAL' | 'WARNING' | 'ADVISORY';
type HazardOption = 'Earthquake' | 'Volcano' | 'Typhoon' | 'Flood' | 'General';
type FilterTab = 'all' | 'unread' | 'critical';

const SEVERITY_STYLES: Record<SeverityLevel, { bg: string; text: string }> = {
  CRITICAL: { bg: '#FEE2E2', text: '#DC2626' },
  WARNING: { bg: '#FEF3C7', text: '#B45309' },
  ADVISORY: { bg: '#E0F2FE', text: '#0284C7' },
};

function formatIsoTime(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

function getIconMeta(hazardType: string, severity: string) {
  switch (hazardType) {
    case 'Typhoon':
      return { type: 'mci' as const, name: 'weather-hurricane', bg: '#EA580C' };
    case 'Flood':
      return { type: 'ion' as const, name: 'water', bg: '#0284C7' };
    case 'Volcano':
      return { type: 'ion' as const, name: 'flame', bg: '#D97706' };
    case 'Earthquake':
      return {
        type: 'ion' as const,
        name: 'pulse',
        bg: severity === 'CRITICAL' ? '#B91C1C' : '#0284C7',
      };
    default:
      return { type: 'ion' as const, name: 'warning', bg: '#DC2626' };
  }
}

export default function NotificationsScreen() {
  const router = useRouter();
  const { colors, isDark } = useAppTheme();
  const { isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState<AlertNotificationDto[]>([]);
  const [activeFilter, setActiveFilter] = useState<FilterTab>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeNdrrmcAlert, setActiveNdrrmcAlert] = useState<AlertNotificationDto | null>(null);
  const [acknowledging, setAcknowledging] = useState(false);

  // NDRRMC Broadcast Modal State
  const [showBroadcastModal, setShowBroadcastModal] = useState(false);
  const [titleInput, setTitleInput] = useState('');
  const [messageInput, setMessageInput] = useState('');
  const [regionInput, setRegionInput] = useState('NCR • METRO MANILA');
  const [hazardInput, setHazardInput] = useState<HazardOption>('Flood');
  const [severityInput, setSeverityInput] = useState<SeverityLevel>('CRITICAL');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadNotifications = useCallback(async (signal?: AbortSignal) => {
    setErrorMessage(null);
    try {
      const items = await fetchNotifications({ limit: 50 }, signal);
      if (signal?.aborted) return;
      setNotifications(items);
    } catch (err) {
      if (signal?.aborted) return;
      setNotifications([]);
      setErrorMessage(formatApiError(err));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadNotifications(controller.signal);
    return () => controller.abort();
  }, [loadNotifications]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadNotifications();
    setRefreshing(false);
  }, [loadNotifications]);

  const handleSyncHighRisk = useCallback(async () => {
    setSyncing(true);
    setErrorMessage(null);
    try {
      const res = await syncHighRiskNotifications();
      setNotifications(res.notifications);
      const latestUnreadCritical = res.notifications.find((n) => n.isNdrrmcAlert && !n.isRead);
      if (latestUnreadCritical) {
        setActiveNdrrmcAlert(latestUnreadCritical);
      }
    } catch (err) {
      setErrorMessage(formatApiError(err));
    } finally {
      setSyncing(false);
    }
  }, []);

  const handleMarkAllRead = useCallback(async () => {
    setErrorMessage(null);
    try {
      await markAllNotificationsRead();
      await loadNotifications();
    } catch (err) {
      setErrorMessage(formatApiError(err));
    }
  }, [loadNotifications]);

  const handleDismissOne = useCallback(async (id: string) => {
    setErrorMessage(null);
    try {
      await deleteNotification(id);
      setNotifications((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setErrorMessage(formatApiError(err));
    }
  }, []);

  const handleNotificationPress = useCallback(
    async (item: AlertNotificationDto) => {
      if (isAuthenticated && !item.isRead) {
        try {
          await markNotificationRead(item.id);
          setNotifications((prev) =>
            prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n))
          );
        } catch (err) {
          setErrorMessage(formatApiError(err));
        }
      }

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
    },
    [isAuthenticated, router]
  );

  const handleAcknowledgeModal = useCallback(
    async (alert: AlertNotificationDto) => {
      if (!isAuthenticated) {
        setActiveNdrrmcAlert(null);
        return;
      }
      setAcknowledging(true);
      try {
        await markNotificationRead(alert.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === alert.id ? { ...n, isRead: true } : n))
        );
        setActiveNdrrmcAlert(null);
      } catch (err) {
        setErrorMessage(formatApiError(err));
      } finally {
        setAcknowledging(false);
      }
    },
    [isAuthenticated]
  );

  const handleBroadcastSubmit = useCallback(async () => {
    if (titleInput.trim().length < 3) {
      setFormError('Title must be at least 3 characters.');
      return;
    }
    if (messageInput.trim().length < 5) {
      setFormError('Message must be at least 5 characters.');
      return;
    }

    setFormError(null);
    setSubmitting(true);
    try {
      const payload: CreateAlertNotificationRequest = {
        title: titleInput.trim(),
        message: messageInput.trim(),
        hazardType: hazardInput,
        severity: severityInput,
        region: regionInput.trim() || 'PHILIPPINES',
        isNdrrmcAlert: severityInput === 'CRITICAL',
      };
      const created = await createAlertNotification(payload);
      setShowBroadcastModal(false);
      setTitleInput('');
      setMessageInput('');
      await loadNotifications();
      if (created.isNdrrmcAlert) {
        setActiveNdrrmcAlert(created);
      }
    } catch (err) {
      setFormError(formatApiError(err));
    } finally {
      setSubmitting(false);
    }
  }, [hazardInput, loadNotifications, messageInput, regionInput, severityInput, titleInput]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const filteredNotifications = notifications.filter((item) => {
    if (activeFilter === 'unread') return !item.isRead;
    if (activeFilter === 'critical') return item.severity === 'CRITICAL';
    return true;
  });

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Top Bar */}
      <View
        style={[
          styles.header,
          { backgroundColor: colors.headerBg, borderBottomColor: colors.border },
        ]}>
        <Pressable onPress={() => router.back()} hitSlop={8} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.icon} />
        </Pressable>

        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Notifications</Text>
          {unreadCount > 0 && (
            <View style={styles.unreadCountBadge}>
              <Text style={styles.unreadCountText}>{unreadCount}</Text>
            </View>
          )}
        </View>

        {isAuthenticated && unreadCount > 0 ? (
          <Pressable onPress={handleMarkAllRead} hitSlop={8}>
            <Text style={styles.markReadText}>Mark read</Text>
          </Pressable>
        ) : (
          <View style={{ width: 56 }} />
        )}
      </View>

      {/* Action Toolbar: RBAC-Gated for Registered Users vs Guest Prompt */}
      {isAuthenticated ? (
        <View
          style={[
            styles.toolbar,
            { backgroundColor: colors.surface, borderBottomColor: colors.border },
          ]}>
          <Pressable
            disabled={syncing}
            onPress={handleSyncHighRisk}
            style={({ pressed }) => [
              styles.toolbarBtnSecondary,
              { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
              (pressed || syncing) && styles.cardPressed,
            ]}>
            <Ionicons name="sync" size={14} color={colors.text} />
            <Text style={[styles.toolbarBtnSecondaryText, { color: colors.text }]}>
              {syncing ? 'Syncing...' : 'Sync High-Risk'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setFormError(null);
              setShowBroadcastModal(true);
            }}
            style={({ pressed }) => [styles.toolbarBtnPrimary, pressed && styles.cardPressed]}>
            <Ionicons name="megaphone-outline" size={14} color="#FFFFFF" />
            <Text style={styles.toolbarBtnPrimaryText}>NDRRMC Alert</Text>
          </Pressable>
        </View>
      ) : (
        <Pressable
          onPress={() => router.push('/login')}
          style={({ pressed }) => [
            styles.toolbar,
            {
              backgroundColor: isDark ? '#172554' : '#EFF6FF',
              borderBottomColor: isDark ? '#1E3A8A' : '#BFDBFE',
              justifyContent: 'space-between',
            },
            pressed && styles.cardPressed,
          ]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
            <Ionicons name="lock-closed" size={14} color="#2563EB" />
            <Text style={{ fontSize: 12, fontWeight: '600', color: isDark ? '#BFDBFE' : '#1E40AF', flex: 1 }}>
              Guest view — Sign in to manage, sync, or broadcast alerts
            </Text>
          </View>
          <Text style={{ fontSize: 12, fontWeight: '800', color: '#2563EB' }}>Sign In →</Text>
        </Pressable>
      )}

      {/* Error Banner */}
      {errorMessage && (
        <View
          style={[
            styles.errorBanner,
            { backgroundColor: colors.warningBg, borderBottomColor: colors.warningBorder },
          ]}>
          <Text style={[styles.errorBannerText, { color: colors.warningTitle }]}>
            Backend API Error: {errorMessage}
          </Text>
        </View>
      )}

      {/* Filter Pills */}
      {notifications.length > 0 && (
        <View
          style={[
            styles.filterRow,
            { backgroundColor: colors.surface, borderBottomColor: colors.borderSubtle },
          ]}>
          {(
            [
              { key: 'all', label: `All (${notifications.length})` },
              { key: 'unread', label: `Unread (${unreadCount})` },
              { key: 'critical', label: 'Critical' },
            ] as { key: FilterTab; label: string }[]
          ).map((tab) => {
            const isSelected = activeFilter === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setActiveFilter(tab.key)}
                style={[
                  styles.filterPill,
                  isSelected
                    ? [
                        styles.filterPillActive,
                        isDark && { backgroundColor: '#2563EB', borderColor: '#2563EB' },
                      ]
                    : [
                        styles.filterPillInactive,
                        { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                      ],
                ]}>
                <Text
                  style={[
                    styles.filterPillText,
                    isSelected
                      ? styles.filterPillTextActive
                      : { color: colors.textSecondary },
                  ]}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      {/* Feed or Loading / Empty State */}
      {loading ? (
        <View style={styles.emptyContainer}>
          <ActivityIndicator size="small" color={colors.text} />
          <Text style={[styles.emptySubtitle, { color: colors.textMuted, marginTop: 10 }]}>
            Loading notifications from SirGRAMS.API...
          </Text>
        </View>
      ) : filteredNotifications.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={[styles.emptyIconCircle, { backgroundColor: colors.surfaceMuted }]}>
            <Ionicons name="notifications-off-outline" size={36} color={colors.textMuted} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No notifications</Text>
          <Text style={[styles.emptySubtitle, { color: colors.textMuted }]}>
            {errorMessage
              ? 'Could not load notifications due to a backend error.'
              : activeFilter === 'all'
                ? 'Tap "Sync High-Risk" to scan live hazards or broadcast an NDRRMC alert.'
                : `No ${activeFilter} alerts at the moment.`}
          </Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
          }>
          {filteredNotifications.map((item) => {
            const severityKey: SeverityLevel =
              item.severity === 'CRITICAL' || item.severity === 'WARNING'
                ? item.severity
                : 'ADVISORY';
            const badgeStyle = SEVERITY_STYLES[severityKey];
            const iconMeta = getIconMeta(item.hazardType, item.severity);

            return (
              <Pressable
                key={item.id}
                onPress={() => handleNotificationPress(item)}
                style={({ pressed }) => [
                  styles.notifCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                  item.isNdrrmcAlert &&
                    !item.isRead && {
                      backgroundColor: colors.warningBg,
                      borderColor: colors.warningBorder,
                    },
                  pressed && styles.cardPressed,
                ]}>
                {!item.isRead && <View style={styles.unreadDot} />}

                <View style={styles.cardRow}>
                  <View style={[styles.iconBox, { backgroundColor: iconMeta.bg }]}>
                    {iconMeta.type === 'mci' ? (
                      <MaterialCommunityIcons
                        name={iconMeta.name as any}
                        size={18}
                        color="#FFFFFF"
                      />
                    ) : (
                      <Ionicons name={iconMeta.name as any} size={18} color="#FFFFFF" />
                    )}
                  </View>

                  <View style={styles.cardBody}>
                    <View style={styles.titleRow}>
                      <Text style={[styles.notifTitle, { color: colors.text }]} numberOfLines={1}>
                        {item.title}
                      </Text>
                      {isAuthenticated && (
                        <Pressable
                          hitSlop={8}
                          onPress={(e) => {
                            e.stopPropagation();
                            handleDismissOne(item.id);
                          }}>
                          <Ionicons name="close" size={16} color={colors.textMuted} />
                        </Pressable>
                      )}
                    </View>

                    <Text style={[styles.notifMessage, { color: colors.textSecondary }]}>
                      {item.message}
                    </Text>

                    <View style={styles.metaRow}>
                      <View style={styles.badgesGroup}>
                        <View style={[styles.badge, { backgroundColor: badgeStyle.bg }]}>
                          <Text style={[styles.badgeText, { color: badgeStyle.text }]}>
                            {item.severity}
                          </Text>
                        </View>
                        {item.isNdrrmcAlert && (
                          <View style={[styles.badge, { backgroundColor: '#991B1B' }]}>
                            <Text style={[styles.badgeText, { color: '#FFFFFF' }]}>NDRRMC</Text>
                          </View>
                        )}
                        <View style={[styles.badge, { backgroundColor: colors.surfaceMuted }]}>
                          <Text style={[styles.badgeText, { color: colors.textSecondary }]}>
                            {item.region}
                          </Text>
                        </View>
                      </View>
                      <Text style={[styles.timestamp, { color: colors.textMuted }]}>
                        {formatIsoTime(item.createdAt)}
                      </Text>
                    </View>
                  </View>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      {/* NDRRMC Emergency Broadcast Composer Modal */}
      <Modal visible={showBroadcastModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
            ]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Broadcast NDRRMC Alert
              </Text>
              <Pressable onPress={() => setShowBroadcastModal(false)} hitSlop={8}>
                <Ionicons name="close" size={20} color={colors.textMuted} />
              </Pressable>
            </View>

            <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>HAZARD TYPE</Text>
            <View style={styles.chipRow}>
              {(['Flood', 'Typhoon', 'Earthquake', 'Volcano', 'General'] as HazardOption[]).map(
                (h) => (
                  <Pressable
                    key={h}
                    onPress={() => setHazardInput(h)}
                    style={[
                      styles.chip,
                      { borderColor: colors.border, backgroundColor: colors.surfaceMuted },
                      hazardInput === h &&
                        (isDark
                          ? { backgroundColor: '#2563EB', borderColor: '#2563EB' }
                          : styles.chipActive),
                    ]}>
                    <Text
                      style={[
                        styles.chipText,
                        { color: colors.textSecondary },
                        hazardInput === h && styles.chipTextActive,
                      ]}>
                      {h}
                    </Text>
                  </Pressable>
                )
              )}
            </View>

            <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>SEVERITY</Text>
            <View style={styles.chipRow}>
              {(['CRITICAL', 'WARNING', 'ADVISORY'] as SeverityLevel[]).map((s) => (
                <Pressable
                  key={s}
                  onPress={() => setSeverityInput(s)}
                  style={[
                    styles.chip,
                    { borderColor: colors.border, backgroundColor: colors.surfaceMuted },
                    severityInput === s &&
                      (isDark
                        ? { backgroundColor: '#2563EB', borderColor: '#2563EB' }
                        : styles.chipActive),
                  ]}>
                  <Text
                    style={[
                      styles.chipText,
                      { color: colors.textSecondary },
                      severityInput === s && styles.chipTextActive,
                    ]}>
                    {s}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>TITLE</Text>
            <TextInput
              value={titleInput}
              onChangeText={setTitleInput}
              placeholder="e.g., NDRRMC Red Rainfall Flood Warning"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />

            <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>AFFECTED REGION</Text>
            <TextInput
              value={regionInput}
              onChangeText={setRegionInput}
              placeholder="e.g., Pampanga River Basin / NCR"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />

            <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>MESSAGE</Text>
            <TextInput
              value={messageInput}
              onChangeText={setMessageInput}
              placeholder="Emergency instructions and expected impact..."
              placeholderTextColor={colors.textMuted}
              multiline
              style={[
                styles.input,
                {
                  height: 76,
                  textAlignVertical: 'top',
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />

            {formError && <Text style={styles.formErrorText}>{formError}</Text>}

            <Pressable
              disabled={submitting}
              onPress={handleBroadcastSubmit}
              style={[styles.submitBtn, submitting && styles.cardPressed]}>
              <Text style={styles.submitBtnText}>
                {submitting ? 'BROADCASTING...' : 'SEND NDRRMC ALERT'}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <NdrrmcAlertModal
        alert={activeNdrrmcAlert}
        acknowledging={acknowledging}
        onAcknowledge={handleAcknowledgeModal}
        onViewDetails={() => setActiveNdrrmcAlert(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backBtn: { width: 32, alignItems: 'flex-start' },
  headerCenter: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  unreadCountBadge: {
    backgroundColor: '#DC2626',
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  unreadCountText: { fontSize: 11, fontWeight: '800', color: '#FFFFFF' },
  markReadText: { fontSize: 12, fontWeight: '700', color: '#0284C7' },
  toolbar: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  toolbarBtnSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingVertical: 8,
    backgroundColor: '#F8FAFC',
  },
  toolbarBtnSecondaryText: { fontSize: 12, fontWeight: '700', color: '#0F172A' },
  toolbarBtnPrimary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 8,
    paddingVertical: 8,
    backgroundColor: '#B91C1C',
  },
  toolbarBtnPrimaryText: { fontSize: 12, fontWeight: '800', color: '#FFFFFF' },
  errorBanner: {
    backgroundColor: '#FEF2F2',
    borderBottomWidth: 1,
    borderBottomColor: '#FECACA',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  errorBannerText: { fontSize: 12, fontWeight: '700', color: '#DC2626' },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  filterPillActive: { backgroundColor: '#0F172A', borderColor: '#0F172A' },
  filterPillInactive: { backgroundColor: '#FFFFFF', borderColor: '#E2E8F0' },
  filterPillText: { fontSize: 12, fontWeight: '700' },
  filterPillTextActive: { color: '#FFFFFF' },
  filterPillTextInactive: { color: '#475569' },
  scrollView: { flex: 1 },
  listContent: { padding: 16, gap: 12 },
  notifCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    position: 'relative',
  },
  notifCardUnread: { borderColor: '#CBD5E1', backgroundColor: '#FFFFFF' },
  notifCardNdrrmc: { borderColor: '#FCA5A5', backgroundColor: '#FEF2F2' },
  cardPressed: { opacity: 0.78 },
  unreadDot: {
    position: 'absolute',
    top: 10,
    left: 10,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#DC2626',
  },
  cardRow: { flexDirection: 'row', gap: 12 },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: { flex: 1, gap: 6 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  notifTitle: { flex: 1, fontSize: 14, fontWeight: '800', color: '#0F172A' },
  notifMessage: { fontSize: 12, color: '#475569', lineHeight: 17 },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  badgesGroup: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  badge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 4 },
  badgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.3 },
  timestamp: { fontSize: 11, fontWeight: '600', color: '#94A3B8' },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  emptyIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A', marginBottom: 6 },
  emptySubtitle: { fontSize: 13, color: '#64748B', textAlign: 'center', lineHeight: 19 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 18,
    gap: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  modalTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
  fieldLabel: { fontSize: 10, fontWeight: '800', color: '#64748B', letterSpacing: 0.5, marginTop: 4 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  chipActive: { backgroundColor: '#0F172A', borderColor: '#0F172A' },
  chipText: { fontSize: 11, fontWeight: '700', color: '#334155' },
  chipTextActive: { color: '#FFFFFF' },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
  },
  formErrorText: { fontSize: 12, fontWeight: '700', color: '#DC2626', marginTop: 2 },
  submitBtn: {
    backgroundColor: '#B91C1C',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  submitBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800', letterSpacing: 0.5 },
});
