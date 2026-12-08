import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

import { useAppTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { RoleGate } from '@/components/sirgrams/RoleGate';
import { SURVIVAL_KIT_ITEMS } from '@/app/go-bag';
import {
  fetchMyGoBag,
  formatApiError,
  updateMyGoBag,
} from '@/services/sirgramsApi';

type CalamityCategory = 'All' | 'Essential' | 'Typhoon/Flood' | 'Earthquake' | 'Volcano';

const CALAMITY_TIPS: Record<
  Exclude<CalamityCategory, 'All'>,
  { title: string; bullets: string[] }
> = {
  Essential: {
    title: 'Go-Health Bag Basics',
    bullets: [
      'Store your bag near the main exit so every family member can grab it in under 60 seconds.',
      'Check expiration dates on food, water, batteries, and medicines every 6 months.',
    ],
  },
  'Typhoon/Flood': {
    title: 'Typhoon & Flood Preparation',
    bullets: [
      'Unplug appliances and move valuables to higher floors when Yellow/Orange rainfall warnings are raised.',
      'Never walk or drive through moving floodwater; evacuate early if near river basins.',
    ],
  },
  Earthquake: {
    title: 'Earthquake Readiness (Drop, Cover, Hold)',
    bullets: [
      'Identify safe spots under sturdy tables away from windows and unsecured shelves.',
      'Expect aftershocks; evacuate to an open area if near the coast and a strong quake occurs.',
    ],
  },
  Volcano: {
    title: 'Volcanic Ashfall & Unrest Prep',
    bullets: [
      'Keep windows, doors, and vents sealed; cover water containers and outdoor machinery.',
      'Follow PHIVOLCS Permanent Danger Zone (PDZ) evacuation orders immediately at Alert Level 3+.',
    ],
  },
};

interface GoBagModalProps {
  visible: boolean;
  onClose: () => void;
  onCountChange?: (packedCount: number) => void;
}

export function GoBagModal({ visible, onClose, onCountChange }: GoBagModalProps) {
  const { colors, isDark } = useAppTheme();
  const { isAuthenticated } = useAuth();
  const [activeCategory, setActiveCategory] = useState<CalamityCategory>('All');
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const loadFromBackend = useCallback(async () => {
    if (!isAuthenticated) {
      setCheckedIds([]);
      onCountChange?.(0);
      return;
    }
    setLoading(true);
    setApiError(null);
    try {
      const state = await fetchMyGoBag();
      setCheckedIds(state.checkedItemIds);
      onCountChange?.(state.checkedItemIds.length);
    } catch (err) {
      setApiError(formatApiError(err));
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, onCountChange]);

  useEffect(() => {
    if (visible && isAuthenticated) {
      loadFromBackend();
    }
  }, [visible, isAuthenticated, loadFromBackend]);

  const persistIds = useCallback(
    async (nextIds: string[]) => {
      setCheckedIds(nextIds);
      onCountChange?.(nextIds.length);
      if (!isAuthenticated) return;
      setSaving(true);
      setApiError(null);
      try {
        await updateMyGoBag(nextIds);
      } catch (err) {
        setApiError(formatApiError(err));
      } finally {
        setSaving(false);
      }
    },
    [isAuthenticated, onCountChange]
  );

  const toggleItem = (id: string) => {
    const next = checkedIds.includes(id)
      ? checkedIds.filter((item) => item !== id)
      : [...checkedIds, id];
    persistIds(next);
  };

  const filteredItems = useMemo(() => {
    if (activeCategory === 'All') return SURVIVAL_KIT_ITEMS;
    return SURVIVAL_KIT_ITEMS.filter((item) => item.category === activeCategory);
  }, [activeCategory]);

  const totalCount = SURVIVAL_KIT_ITEMS.length;
  const readyCount = checkedIds.filter((id) =>
    SURVIVAL_KIT_ITEMS.some((item) => item.id === id)
  ).length;
  const readinessPct = Math.round((readyCount / totalCount) * 100);

  const activeTip =
    activeCategory === 'All' ? CALAMITY_TIPS.Essential : CALAMITY_TIPS[activeCategory];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <View style={styles.root}>
        <Pressable style={styles.backdrop} onPress={onClose} />

        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          {/* Drag Handle */}
          <View style={styles.handleRow}>
            <View style={[styles.handleBar, { backgroundColor: colors.border }]} />
          </View>

          {/* Header */}
          <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
            <View style={styles.headerLeft}>
              <View style={[styles.kitIcon, { backgroundColor: isDark ? '#143322' : '#DCFCE7' }]}>
                <MaterialCommunityIcons name="medical-bag" size={18} color="#22C55E" />
              </View>
              <View>
                <Text style={[styles.title, { color: colors.text }]}>
                  Go-Health Bag Checklist
                </Text>
                <Text style={[styles.subtitle, { color: colors.textMuted }]}>
                  {readyCount}/{totalCount} packed ({readinessPct}% ready)
                </Text>
              </View>
            </View>

            <View style={styles.headerRight}>
              {isAuthenticated && (
                <Pressable disabled={saving} onPress={() => persistIds([])} hitSlop={8}>
                  <Text style={styles.resetText}>{saving ? 'Saving...' : 'Reset'}</Text>
                </Pressable>
              )}
              <Pressable onPress={onClose} hitSlop={8}>
                <Ionicons name="close" size={20} color={colors.textMuted} />
              </Pressable>
            </View>
          </View>

          {!isAuthenticated ? (
            <View style={{ minHeight: 280 }}>
              <RoleGate allowedRoles={['registered', 'admin']} featureName="Go-Health Bag Checklist">
                <View />
              </RoleGate>
            </View>
          ) : (
            <>
              {apiError && (
                <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#DC2626' }}>
                    {apiError}
                  </Text>
                </View>
              )}
              {loading && (
                <View style={{ padding: 14, alignItems: 'center' }}>
                  <ActivityIndicator size="small" color={colors.text} />
                </View>
              )}

          {/* Progress Bar */}
          <View style={styles.progressWrap}>
            <View style={[styles.progressTrack, { backgroundColor: colors.surfaceMuted }]}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${readinessPct}%`,
                    backgroundColor: readinessPct >= 75 ? '#22C55E' : '#F59E0B',
                  },
                ]}
              />
            </View>
          </View>

          {/* Calamity Filter Pills */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filterScroll}
            contentContainerStyle={styles.filterRow}>
            {(['All', 'Essential', 'Typhoon/Flood', 'Earthquake', 'Volcano'] as CalamityCategory[]).map(
              (cat) => {
                const selected = activeCategory === cat;
                return (
                  <Pressable
                    key={cat}
                    onPress={() => setActiveCategory(cat)}
                    style={[
                      styles.filterPill,
                      selected
                        ? {
                            backgroundColor: isDark ? '#2563EB' : '#0F172A',
                            borderColor: isDark ? '#2563EB' : '#0F172A',
                          }
                        : {
                            backgroundColor: colors.surfaceMuted,
                            borderColor: colors.border,
                          },
                    ]}>
                    <Text
                      style={[
                        styles.filterText,
                        { color: selected ? '#FFFFFF' : colors.textSecondary },
                      ]}>
                      {cat}
                    </Text>
                  </Pressable>
                );
              }
            )}
          </ScrollView>

          {/* Scrollable Body */}
          <ScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            showsVerticalScrollIndicator={false}>
            {/* Tip Card */}
            <View
              style={[
                styles.tipCard,
                { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
              ]}>
              <View style={styles.tipHeader}>
                <Ionicons name="shield-checkmark-outline" size={15} color="#0284C7" />
                <Text style={[styles.tipTitle, { color: colors.text }]}>{activeTip.title}</Text>
              </View>
              {activeTip.bullets.map((b, i) => (
                <Text key={i} style={[styles.tipBullet, { color: colors.textSecondary }]}>
                  • {b}
                </Text>
              ))}
            </View>

            {/* Checklist */}
            <View
              style={[
                styles.listCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}>
              {filteredItems.map((item, idx) => {
                const isChecked = checkedIds.includes(item.id);
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => toggleItem(item.id)}
                    style={({ pressed }) => [
                      styles.checkRow,
                      idx < filteredItems.length - 1 && {
                        borderBottomWidth: 1,
                        borderBottomColor: colors.borderSubtle,
                      },
                      pressed && styles.pressed,
                    ]}>
                    <Ionicons
                      name={isChecked ? 'checkbox' : 'square-outline'}
                      size={20}
                      color={isChecked ? '#22C55E' : colors.textMuted}
                      style={{ marginTop: 1 }}
                    />
                    <View style={styles.checkBody}>
                      <View style={styles.checkTitleRow}>
                        <Text
                          style={[
                            styles.checkLabel,
                            { color: isChecked ? colors.textMuted : colors.text },
                            isChecked && styles.strike,
                          ]}>
                          {item.label}
                        </Text>
                        <View
                          style={[styles.catBadge, { backgroundColor: colors.surfaceMuted }]}>
                          <Text style={[styles.catBadgeText, { color: colors.textSecondary }]}>
                            {item.category.toUpperCase()}
                          </Text>
                        </View>
                      </View>
                      <Text style={[styles.checkDetail, { color: colors.textMuted }]}>
                        {item.detail}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
            </>
          )}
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
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  sheet: {
    maxHeight: '84%',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderWidth: 1,
    borderBottomWidth: 0,
    overflow: 'hidden',
  },
  handleRow: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  kitIcon: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 15, fontWeight: '800' },
  subtitle: { fontSize: 11.5, marginTop: 1 },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  resetText: { fontSize: 12, fontWeight: '700', color: '#DC2626' },
  progressWrap: {
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  filterScroll: {
    flexGrow: 0,
    marginTop: 10,
  },
  filterRow: {
    paddingHorizontal: 16,
    gap: 7,
    paddingBottom: 8,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  filterText: { fontSize: 11.5, fontWeight: '700' },
  body: { flexGrow: 1 },
  bodyContent: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 24,
    gap: 12,
  },
  tipCard: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    gap: 5,
  },
  tipHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tipTitle: { fontSize: 12.5, fontWeight: '800' },
  tipBullet: { fontSize: 11.5, lineHeight: 16 },
  listCard: {
    borderWidth: 1,
    borderRadius: 10,
    overflow: 'hidden',
  },
  checkRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  checkBody: { flex: 1, gap: 2 },
  checkTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  checkLabel: { flex: 1, fontSize: 13, fontWeight: '700' },
  strike: { textDecorationLine: 'line-through' },
  checkDetail: { fontSize: 11, lineHeight: 15 },
  catBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  catBadgeText: { fontSize: 9, fontWeight: '800' },
  pressed: { opacity: 0.78 },
});
