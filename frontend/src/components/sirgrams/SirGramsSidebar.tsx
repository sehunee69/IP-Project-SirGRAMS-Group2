import React, { useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Modal,
  Pressable,
  ScrollView,
  Animated,
  Switch,
  Linking,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Ionicons,
  MaterialCommunityIcons,
  Feather,
} from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { useAppTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { GoBagModal } from './GoBagModal';
import { SirgramsLogoBadge } from './SirgramsLogoBadge';
import { SURVIVAL_KIT_ITEMS } from '@/app/go-bag';
import { fetchMyGoBag } from '@/services/sirgramsApi';

const DRAWER_WIDTH = Math.min(Dimensions.get('window').width * 0.84, 330);

interface SirgramsSidebarProps {
  visible: boolean;
  onClose: () => void;
  unreadCount?: number;
}

interface RegionOption {
  id: string;
  name: string;
  sublabel: string;
  status: string;
  statusColor: string;
  statusBg: string;
  temp: string;
}

const MONITORED_REGIONS: RegionOption[] = [
  {
    id: 'ncr',
    name: 'Metro Manila (NCR)',
    sublabel: 'Marikina & Pasig Basins',
    status: 'AMBER THUNDERSTORM',
    statusColor: '#B45309',
    statusBg: '#FEF3C7',
    temp: '32°C',
  },
  {
    id: 'cebu',
    name: 'Cebu City (Region VII)',
    sublabel: 'Central Visayas',
    status: 'NORMAL • MONITOR',
    statusColor: '#0284C7',
    statusBg: '#E0F2FE',
    temp: '31°C',
  },
  {
    id: 'batanes',
    name: 'Batanes & Cagayan',
    sublabel: 'Region II • Northern Luzon',
    status: 'TCWS SIGNAL #2',
    statusColor: '#DC2626',
    statusBg: '#FEE2E2',
    temp: '29°C',
  },
  {
    id: 'davao',
    name: 'Davao Oriental',
    sublabel: 'Region XI • Mindanao',
    status: 'SEISMIC WATCH (M 6.2)',
    statusColor: '#DC2626',
    statusBg: '#FEE2E2',
    temp: '32°C',
  },
];

const EMERGENCY_HOTLINES = [
  { agency: 'National Emergency Hotline', number: '911', desc: 'Police, Fire & Medical' },
  { agency: 'NDRRMC Operations Center', number: '(02) 8911-5061', desc: 'Disaster Risk & Rescue' },
  { agency: 'Philippine Red Cross', number: '143', desc: '24/7 Humanitarian & Ambulance' },
  { agency: 'PAGASA Weather Bureau', number: '(02) 8284-0800', desc: 'Typhoon & Flood Advisories' },
  { agency: 'PHIVOLCS Seismic Desk', number: '(02) 8426-1468', desc: 'Earthquake & Volcano Bulletins' },
];

export function SirgramsSidebar({
  visible,
  onClose,
}: SirgramsSidebarProps) {
  const router = useRouter();
  const { mode, isDark, setMode, colors } = useAppTheme();
  const { user, isAuthenticated, logout } = useAuth();

  const slideAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const [selectedRegion, setSelectedRegion] = useState<RegionOption>(MONITORED_REGIONS[0]);
  const [regionPickerOpen, setRegionPickerOpen] = useState(false);
  const [hotlinesOpen, setHotlinesOpen] = useState(false);
  const [goBagModalVisible, setGoBagModalVisible] = useState(false);
  const [packedCount, setPackedCount] = useState<number>(0);

  useEffect(() => {
    if (!visible || !isAuthenticated) {
      if (!isAuthenticated) setPackedCount(0);
      return;
    }
    fetchMyGoBag()
      .then((res) => setPackedCount(res.checkedItemIds.length))
      .catch(() => {});
  }, [visible, isAuthenticated]);

  // Notification & Telemetry Preferences
  const [criticalAlerts, setCriticalAlerts] = useState(true);
  const [thunderstormAlerts, setThunderstormAlerts] = useState(true);
  const [seismicAlerts, setSeismicAlerts] = useState(true);

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 240,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      slideAnim.setValue(-DRAWER_WIDTH);
      fadeAnim.setValue(0);
    }
  }, [visible, slideAnim, fadeAnim]);

  const handleClose = () => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: -DRAWER_WIDTH,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onClose();
    });
  };

  const navigateTo = (
    route: '/' | '/map' | '/alerts' | '/notifications' | '/go-bag' | '/login' | '/register',
    hazard?: 'Typhoons' | 'Rainfall' | 'Floods' | 'Earthquakes'
  ) => {
    handleClose();
    setTimeout(() => {
      if (route === '/map' && hazard) {
        router.push({ pathname: '/map', params: { hazard } });
      } else {
        router.push(route);
      }
    }, 120);
  };

  const handleCallNumber = (rawNumber: string) => {
    const sanitized = rawNumber.replace(/[^0-9+]/g, '');
    Linking.openURL(`tel:${sanitized}`).catch(() => {});
  };

  return (
    <>
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={handleClose}>
      <View style={styles.overlayRoot}>
        {/* Backdrop */}
        <Animated.View style={[styles.backdrop, { opacity: fadeAnim }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
        </Animated.View>

        {/* Drawer Panel */}
        <Animated.View
          style={[
            styles.drawerContainer,
            {
              width: DRAWER_WIDTH,
              backgroundColor: colors.surface,
              transform: [{ translateX: slideAnim }],
            },
          ]}>
          <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
            {/* Brand Header */}
            <View
              style={[
                styles.drawerHeader,
                { borderBottomColor: colors.borderSubtle, backgroundColor: colors.surface },
              ]}>
              <View style={styles.brandRow}>
                <SirgramsLogoBadge size="md" />
                <View>
                  <Text style={[styles.brandTitle, { color: colors.text }]}>SirGRAMS</Text>
                  <Text style={[styles.brandSubtitle, { color: colors.textMuted }]}>
                    PH Hazard & Risk Monitor
                  </Text>
                </View>
              </View>
              <Pressable
                onPress={handleClose}
                hitSlop={10}
                style={[styles.closeBtn, { backgroundColor: colors.surfaceMuted }]}>
                <Ionicons name="close" size={20} color={colors.icon} />
              </Pressable>
            </View>

            {/* Live Telemetry Feed Status Strip */}
            <View style={styles.telemetryStrip}>
              <View style={styles.liveDot} />
              <Text style={styles.telemetryText}>
                PAGASA • PHIVOLCS • NDRRMC SYNCED
              </Text>
            </View>

            <ScrollView
              style={styles.scrollBody}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}>
              {/* 0. Account & Role Status (Guest vs Registered) */}
              <View style={styles.sectionBlock}>
                <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>ACCOUNT</Text>
                {isAuthenticated && user ? (
                  <View
                    style={[
                      styles.accountCard,
                      { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                    ]}>
                    <View style={styles.accountRow}>
                      <View style={styles.avatarCircle}>
                        <Text style={styles.avatarText}>
                          {user.fullName.charAt(0).toUpperCase()}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.accountName, { color: colors.text }]} numberOfLines={1}>
                          {user.fullName}
                        </Text>
                        <Text style={[styles.accountEmail, { color: colors.textMuted }]} numberOfLines={1}>
                          {user.email}
                        </Text>
                      </View>
                      <View style={styles.rolePillRegistered}>
                        <Text style={styles.rolePillRegisteredText}>
                          {user.role.toUpperCase()}
                        </Text>
                      </View>
                    </View>
                    <Pressable
                      onPress={() => {
                        logout();
                        setGoBagModalVisible(false);
                      }}
                      style={[
                        styles.logoutBtn,
                        { borderColor: colors.border, backgroundColor: colors.surface },
                      ]}>
                      <Ionicons name="log-out-outline" size={15} color="#DC2626" />
                      <Text style={styles.logoutBtnText}>Log Out</Text>
                    </Pressable>
                  </View>
                ) : (
                  <View
                    style={[
                      styles.accountCard,
                      { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                    ]}>
                    <View style={styles.guestTop}>
                      <Ionicons name="person-outline" size={16} color={colors.textMuted} />
                      <Text style={[styles.guestLabel, { color: colors.textSecondary }]}>
                        Browsing as Guest
                      </Text>
                    </View>
                    <View style={styles.authBtnRow}>
                      <Pressable
                        onPress={() => navigateTo('/login')}
                        style={styles.authBtnPrimary}>
                        <Text style={styles.authBtnPrimaryText}>Log In</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => navigateTo('/register')}
                        style={[
                          styles.authBtnSecondary,
                          { borderColor: colors.border, backgroundColor: colors.surface },
                        ]}>
                        <Text style={[styles.authBtnSecondaryText, { color: colors.text }]}>
                          Register
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                )}
              </View>

              {/* 1. Monitored Area Selector */}
              <View style={styles.sectionBlock}>
                <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>MONITORED LOCATION</Text>
                <Pressable
                  style={[
                    styles.regionCard,
                    { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                  ]}
                  onPress={() => setRegionPickerOpen((prev) => !prev)}>
                  <View style={styles.regionTopRow}>
                    <View style={styles.regionTitleGroup}>
                      <Ionicons name="location" size={16} color="#2563EB" />
                      <Text style={[styles.regionName, { color: colors.text }]}>{selectedRegion.name}</Text>
                    </View>
                    <Ionicons
                      name={regionPickerOpen ? 'chevron-up' : 'chevron-down'}
                      size={16}
                      color={colors.textMuted}
                    />
                  </View>
                  <Text style={[styles.regionSublabel, { color: colors.textMuted }]}>{selectedRegion.sublabel}</Text>
                  <View style={styles.regionFooterRow}>
                    <View
                      style={[
                        styles.regionStatusBadge,
                        { backgroundColor: selectedRegion.statusBg },
                      ]}>
                      <Text
                        style={[
                          styles.regionStatusText,
                          { color: selectedRegion.statusColor },
                        ]}>
                        {selectedRegion.status}
                      </Text>
                    </View>
                    <Text style={[styles.regionTempText, { color: colors.text }]}>{selectedRegion.temp}</Text>
                  </View>
                </Pressable>

                {regionPickerOpen && (
                  <View
                    style={[
                      styles.regionDropdown,
                      { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                    ]}>
                    {MONITORED_REGIONS.map((reg) => {
                      const active = reg.id === selectedRegion.id;
                      return (
                        <Pressable
                          key={reg.id}
                          onPress={() => {
                            setSelectedRegion(reg);
                            setRegionPickerOpen(false);
                          }}
                          style={[
                            styles.regionOptionRow,
                            { borderBottomColor: colors.borderSubtle },
                            active && (isDark ? { backgroundColor: '#1E3A5F' } : styles.regionOptionRowActive),
                          ]}>
                          <View>
                            <Text
                              style={[
                                styles.regionOptionName,
                                { color: colors.text },
                                active && { color: '#4A9EFF', fontWeight: '700' },
                              ]}>
                              {reg.name}
                            </Text>
                            <Text style={[styles.regionOptionSub, { color: colors.textMuted }]}>{reg.status}</Text>
                          </View>
                          {active && (
                            <Ionicons name="checkmark" size={16} color="#4A9EFF" />
                          )}
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>

              {/* 2. Quick Hazard Radar Layers */}
              <View style={styles.sectionBlock}>
                <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>RADAR LAYERS (QUICK JUMP)</Text>
                <View style={styles.hazardGrid}>
                  <Pressable
                    style={[
                      styles.hazardChip,
                      { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                    ]}
                    onPress={() => navigateTo('/map', 'Typhoons')}>
                    <MaterialCommunityIcons
                      name="weather-hurricane"
                      size={16}
                      color="#EA580C"
                    />
                    <Text style={[styles.hazardChipText, { color: colors.text }]}>Typhoons</Text>
                  </Pressable>

                  <Pressable
                    style={[
                      styles.hazardChip,
                      { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                    ]}
                    onPress={() => navigateTo('/map', 'Rainfall')}>
                    <Ionicons name="rainy-outline" size={16} color="#0284C7" />
                    <Text style={[styles.hazardChipText, { color: colors.text }]}>Rainfall</Text>
                  </Pressable>

                  <Pressable
                    style={[
                      styles.hazardChip,
                      { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                    ]}
                    onPress={() => navigateTo('/map', 'Floods')}>
                    <Ionicons name="water-outline" size={16} color="#D97706" />
                    <Text style={[styles.hazardChipText, { color: colors.text }]}>Floods</Text>
                  </Pressable>

                  <Pressable
                    style={[
                      styles.hazardChip,
                      { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                    ]}
                    onPress={() => navigateTo('/map', 'Earthquakes')}>
                    <Ionicons name="pulse-outline" size={16} color="#DC2626" />
                    <Text style={[styles.hazardChipText, { color: colors.text }]}>Earthquakes</Text>
                  </Pressable>
                </View>
              </View>

              {/* 4. Emergency & Preparedness Tools */}
              <View style={styles.sectionBlock}>
                <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>EMERGENCY & PREPAREDNESS</Text>

                {/* Expandable PH Hotlines */}
                <Pressable
                  style={[
                    styles.accordionHeader,
                    { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                  ]}
                  onPress={() => setHotlinesOpen((prev) => !prev)}>
                  <View style={styles.accordionLeft}>
                    <View style={[styles.toolIconBox, { backgroundColor: isDark ? '#3B181C' : '#FEE2E2' }]}>
                      <Ionicons name="call" size={15} color="#EF4444" />
                    </View>
                    <Text style={[styles.accordionTitle, { color: colors.text }]}>PH Emergency Hotlines</Text>
                  </View>
                  <Ionicons
                    name={hotlinesOpen ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color={colors.textMuted}
                  />
                </Pressable>

                {hotlinesOpen && (
                  <View
                    style={[
                      styles.accordionBody,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}>
                    {EMERGENCY_HOTLINES.map((item) => (
                      <Pressable
                        key={item.agency}
                        style={[styles.hotlineRow, { borderBottomColor: colors.borderSubtle }]}
                        onPress={() => handleCallNumber(item.number)}>
                        <View style={styles.hotlineInfo}>
                          <Text style={[styles.hotlineAgency, { color: colors.text }]}>{item.agency}</Text>
                          <Text style={[styles.hotlineDesc, { color: colors.textMuted }]}>{item.desc}</Text>
                        </View>
                        <View style={styles.callPill}>
                          <Feather name="phone-call" size={11} color="#FFFFFF" />
                          <Text style={styles.callPillText}>{item.number}</Text>
                        </View>
                      </Pressable>
                    ))}
                  </View>
                )}

                {/* Go-Health Bag Checklist (RBAC: Locked for Guests, Unlocked for Registered Users) */}
                <Pressable
                  style={[
                    styles.accordionHeader,
                    { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                  ]}
                  onPress={() => {
                    if (!isAuthenticated) {
                      navigateTo('/login');
                      return;
                    }
                    handleClose();
                    setTimeout(() => setGoBagModalVisible(true), 220);
                  }}>
                  <View style={styles.accordionLeft}>
                    <View
                      style={[
                        styles.toolIconBox,
                        {
                          backgroundColor: isAuthenticated
                            ? isDark
                              ? '#143322'
                              : '#DCFCE7'
                            : isDark
                              ? '#1E293B'
                              : '#F1F5F9',
                        },
                      ]}>
                      {isAuthenticated ? (
                        <MaterialCommunityIcons name="medical-bag" size={15} color="#22C55E" />
                      ) : (
                        <Ionicons name="lock-closed" size={14} color={colors.textMuted} />
                      )}
                    </View>
                    <Text style={[styles.accordionTitle, { color: colors.text }]}>
                      Go-Health Bag Checklist
                    </Text>
                  </View>
                  <View style={styles.accordionRight}>
                    <Text style={[styles.progressTag, { color: colors.textMuted }]}>
                      {isAuthenticated
                        ? `${packedCount}/${SURVIVAL_KIT_ITEMS.length}`
                        : 'LOGIN'}
                    </Text>
                    <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                  </View>
                </Pressable>
              </View>

              {/* 4. Appearance (Light / Dark Mode) */}
              <View style={styles.sectionBlock}>
                <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>APPEARANCE</Text>
                <View
                  style={[
                    styles.themeSegment,
                    { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                  ]}>
                  <Pressable
                    onPress={() => setMode('light')}
                    style={[
                      styles.themeOption,
                      mode === 'light' && styles.themeOptionActiveLight,
                    ]}>
                    <Ionicons
                      name="sunny-outline"
                      size={16}
                      color={mode === 'light' ? '#0F172A' : colors.textMuted}
                    />
                    <Text
                      style={[
                        styles.themeOptionText,
                        { color: mode === 'light' ? '#0F172A' : colors.textMuted },
                      ]}>
                      Light Mode
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => setMode('dark')}
                    style={[
                      styles.themeOption,
                      mode === 'dark' && styles.themeOptionActiveDark,
                    ]}>
                    <Ionicons
                      name="moon-outline"
                      size={16}
                      color={mode === 'dark' ? '#FFFFFF' : colors.textMuted}
                    />
                    <Text
                      style={[
                        styles.themeOptionText,
                        { color: mode === 'dark' ? '#FFFFFF' : colors.textMuted },
                      ]}>
                      Dark Mode
                    </Text>
                  </Pressable>
                </View>
              </View>

              {/* 6. Alert Preferences */}
              <View style={styles.sectionBlock}>
                <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>ALERT PREFERENCES</Text>

                <View style={styles.toggleRow}>
                  <View style={styles.toggleTextCol}>
                    <Text style={[styles.toggleTitle, { color: colors.text }]}>Critical Evacuation Alerts</Text>
                    <Text style={[styles.toggleSub, { color: colors.textMuted }]}>TCWS #2+ & Red Flood Warnings</Text>
                  </View>
                  <Switch
                    value={criticalAlerts}
                    onValueChange={setCriticalAlerts}
                    trackColor={{ false: colors.border, true: '#2563EB' }}
                    thumbColor={criticalAlerts ? '#FFFFFF' : colors.surfaceMuted}
                  />
                </View>

                <View style={styles.toggleRow}>
                  <View style={styles.toggleTextCol}>
                    <Text style={[styles.toggleTitle, { color: colors.text }]}>Thunderstorm Advisories</Text>
                    <Text style={[styles.toggleSub, { color: colors.textMuted }]}>PAGASA Yellow / Orange / Red</Text>
                  </View>
                  <Switch
                    value={thunderstormAlerts}
                    onValueChange={setThunderstormAlerts}
                    trackColor={{ false: colors.border, true: '#2563EB' }}
                    thumbColor={thunderstormAlerts ? '#FFFFFF' : colors.surfaceMuted}
                  />
                </View>

                <View style={styles.toggleRow}>
                  <View style={styles.toggleTextCol}>
                    <Text style={[styles.toggleTitle, { color: colors.text }]}>Seismic Bulletins (M 5.0+)</Text>
                    <Text style={[styles.toggleSub, { color: colors.textMuted }]}>PHIVOLCS Earthquake Feed</Text>
                  </View>
                  <Switch
                    value={seismicAlerts}
                    onValueChange={setSeismicAlerts}
                    trackColor={{ false: colors.border, true: '#2563EB' }}
                    thumbColor={seismicAlerts ? '#FFFFFF' : colors.surfaceMuted}
                  />
                </View>
              </View>
            </ScrollView>

            {/* Footer */}
            <View
              style={[
                styles.drawerFooter,
                { backgroundColor: colors.surfaceMuted, borderTopColor: colors.border },
              ]}>
              <Text style={[styles.footerVersion, { color: colors.textSecondary }]}>
                SirGRAMS v1.0 • Build 2026.11
              </Text>
              <Text style={[styles.footerDisclaimer, { color: colors.textMuted }]}>
                Data synced with PAGASA & PHIVOLCS
              </Text>
            </View>
          </SafeAreaView>
        </Animated.View>
      </View>
    </Modal>

    <GoBagModal
      visible={goBagModalVisible}
      onClose={() => setGoBagModalVisible(false)}
      onCountChange={setPackedCount}
    />
    </>
  );
}

const styles = StyleSheet.create({
  overlayRoot: {
    flex: 1,
    flexDirection: 'row',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
  },
  drawerContainer: {
    height: '100%',
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 16,
  },
  safeArea: {
    flex: 1,
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandIconBox: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  brandSubtitle: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  telemetryStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: '#DCFCE7',
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#16A34A',
  },
  telemetryText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#15803D',
    letterSpacing: 0.4,
  },
  scrollBody: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 24,
    gap: 18,
  },
  sectionBlock: {
    gap: 6,
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 0.7,
    marginBottom: 2,
  },
  regionCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 11,
  },
  regionTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  regionTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  regionName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  regionSublabel: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
    marginLeft: 22,
  },
  regionFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    marginLeft: 22,
  },
  regionStatusBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 4,
  },
  regionStatusText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  regionTempText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  regionDropdown: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    overflow: 'hidden',
  },
  regionOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  regionOptionRowActive: {
    backgroundColor: '#EFF6FF',
  },
  regionOptionName: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#0F172A',
  },
  regionOptionSub: {
    fontSize: 10,
    color: '#64748B',
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 9,
  },
  navItemActive: {
    backgroundColor: '#EFF6FF',
  },
  navItemText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
    color: '#334155',
  },
  navItemTextActive: {
    color: '#2563EB',
    fontWeight: '700',
  },
  countBadgeRed: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 10,
  },
  countBadgeBlue: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 10,
  },
  countBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  hazardGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  hazardChip: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingVertical: 9,
    paddingHorizontal: 10,
  },
  hazardChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  accordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 9,
    paddingVertical: 9,
    paddingHorizontal: 10,
  },
  accordionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  accordionRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  toolIconBox: {
    width: 26,
    height: 26,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accordionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  progressTag: {
    fontSize: 11,
    fontWeight: '800',
    color: '#16A34A',
  },
  accordionBody: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 9,
    padding: 10,
    gap: 9,
  },
  hotlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  hotlineInfo: {
    flex: 1,
  },
  hotlineAgency: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  hotlineDesc: {
    fontSize: 10,
    color: '#64748B',
  },
  callPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DC2626',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
  },
  callPillText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkLabel: {
    flex: 1,
    fontSize: 12,
    color: '#334155',
    fontWeight: '500',
  },
  checkLabelDone: {
    textDecorationLine: 'line-through',
    color: '#94A3B8',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  toggleTextCol: {
    flex: 1,
    paddingRight: 8,
  },
  toggleTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  toggleSub: {
    fontSize: 10.5,
    color: '#64748B',
  },
  drawerFooter: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    backgroundColor: '#F8FAFC',
  },
  footerVersion: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  footerDisclaimer: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 1,
  },
  themeSegment: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 10,
    padding: 4,
    gap: 6,
  },
  themeOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 7,
  },
  themeOptionActiveLight: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  themeOptionActiveDark: {
    backgroundColor: '#2563EB',
  },
  themeOptionText: {
    fontSize: 12,
    fontWeight: '700',
  },
  accountCard: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    gap: 10,
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatarCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  accountName: {
    fontSize: 13,
    fontWeight: '800',
  },
  accountEmail: {
    fontSize: 11,
  },
  rolePillRegistered: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
  },
  rolePillRegisteredText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#15803D',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 8,
  },
  logoutBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#DC2626',
  },
  guestTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  guestLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  authBtnRow: {
    flexDirection: 'row',
    gap: 8,
  },
  authBtnPrimary: {
    flex: 1,
    backgroundColor: '#2563EB',
    borderRadius: 8,
    paddingVertical: 9,
    alignItems: 'center',
  },
  authBtnPrimaryText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  authBtnSecondary: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 9,
    alignItems: 'center',
  },
  authBtnSecondaryText: {
    fontSize: 12,
    fontWeight: '700',
  },
});