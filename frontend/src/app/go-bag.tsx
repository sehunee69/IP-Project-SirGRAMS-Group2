import React, { useEffect, useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { useAppTheme } from '@/context/ThemeContext';
import { RoleGate } from '@/components/sirgrams/RoleGate';

type CalamityCategory = 'All' | 'Essential' | 'Typhoon/Flood' | 'Earthquake' | 'Volcano';

export interface SurvivalKitItem {
  id: string;
  label: string;
  detail: string;
  category: Exclude<CalamityCategory, 'All'>;
  priority: 'ESSENTIAL' | 'RECOMMENDED';
}

export const SURVIVAL_KIT_ITEMS: SurvivalKitItem[] = [
  // Essential Go-Health Bag
  {
    id: 'water',
    label: 'Potable Drinking Water',
    detail: 'At least 3–4 liters per person per day (3-day supply)',
    category: 'Essential',
    priority: 'ESSENTIAL',
  },
  {
    id: 'first-aid',
    label: 'First Aid & Maintenance Meds',
    detail: 'Bandages, antiseptic, fever/pain meds, 7-day prescription meds',
    category: 'Essential',
    priority: 'ESSENTIAL',
  },
  {
    id: 'food',
    label: 'Ready-to-Eat Non-Perishable Food',
    detail: 'Canned goods (easy-open), biscuits, energy bars, infant formula',
    category: 'Essential',
    priority: 'ESSENTIAL',
  },
  {
    id: 'power',
    label: 'Flashlight, Whistle & Power Bank',
    detail: 'Fully charged power bank, charging cables, extra batteries',
    category: 'Essential',
    priority: 'ESSENTIAL',
  },
  {
    id: 'docs',
    label: 'Waterproof Pouch (IDs, Cash & Contacts)',
    detail: 'Gov IDs, medical cards, small cash bills, emergency contact list',
    category: 'Essential',
    priority: 'ESSENTIAL',
  },
  // Typhoon / Flood
  {
    id: 'rain-gear',
    label: 'Raincoat, Poncho & Dry Change of Clothes',
    detail: 'Waterproof outerwear, thermal blanket, sealed dry bags',
    category: 'Typhoon/Flood',
    priority: 'ESSENTIAL',
  },
  {
    id: 'radio',
    label: 'Battery-Powered / Hand-Crank Radio',
    detail: 'For PAGASA & NDRRMC bulletins during power/cell outages',
    category: 'Typhoon/Flood',
    priority: 'RECOMMENDED',
  },
  {
    id: 'water-purify',
    label: 'Water Purification Tablets / Filter',
    detail: 'Safe drinking water if municipal lines are contaminated by floods',
    category: 'Typhoon/Flood',
    priority: 'RECOMMENDED',
  },
  // Earthquake
  {
    id: 'shoes',
    label: 'Sturdy Closed-Toe Shoes & Work Gloves',
    detail: 'Protects feet and hands from broken glass and debris',
    category: 'Earthquake',
    priority: 'ESSENTIAL',
  },
  {
    id: 'multitool',
    label: 'Multi-Tool, Wrench & Duct Tape',
    detail: 'For shutting off gas/water mains and emergency repairs',
    category: 'Earthquake',
    priority: 'RECOMMENDED',
  },
  // Volcano
  {
    id: 'n95',
    label: 'N95 / KN95 Respirator Masks',
    detail: 'Protects lungs from fine volcanic ashfall and sulfur fumes',
    category: 'Volcano',
    priority: 'ESSENTIAL',
  },
  {
    id: 'goggles',
    label: 'Sealed Safety Goggles & Wet Cloths',
    detail: 'Shields eyes from abrasive ash; damp towels for door gaps',
    category: 'Volcano',
    priority: 'ESSENTIAL',
  },
];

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

export const GO_BAG_STORAGE_KEY = 'sirgrams_gobag_checked_v1';

export function loadCheckedGoBagIds(): string[] {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(GO_BAG_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage error
    }
  }
  return ['water', 'first-aid'];
}

export default function GoBagChecklistScreen() {
  const router = useRouter();
  const { colors, isDark } = useAppTheme();
  const [activeCategory, setActiveCategory] = useState<CalamityCategory>('All');
  const [checkedIds, setCheckedIds] = useState<string[]>(loadCheckedGoBagIds);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(GO_BAG_STORAGE_KEY, JSON.stringify(checkedIds));
      } catch {
        // ignore storage error
      }
    }
  }, [checkedIds]);

  const toggleItem = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleReset = () => {
    setCheckedIds([]);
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
    <RoleGate allowedRoles={['registered', 'admin']} featureName="Go-Health Bag Checklist">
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
        <Text style={[styles.headerTitle, { color: colors.text }]}>Go-Health Bag Checklist</Text>
        <Pressable onPress={handleReset} hitSlop={8}>
          <Text style={styles.resetText}>Reset</Text>
        </Pressable>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        {/* Readiness Progress Card */}
        <View
          style={[
            styles.progressCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <View style={styles.progressTop}>
            <View style={styles.progressTitleRow}>
              <View style={[styles.kitIcon, { backgroundColor: isDark ? '#143322' : '#DCFCE7' }]}>
                <MaterialCommunityIcons name="medical-bag" size={20} color="#22C55E" />
              </View>
              <View>
                <Text style={[styles.progressHeading, { color: colors.text }]}>
                  Survival Kit Readiness
                </Text>
                <Text style={[styles.progressSub, { color: colors.textMuted }]}>
                  {readyCount} of {totalCount} essential items packed
                </Text>
              </View>
            </View>
            <Text style={[styles.pctText, { color: readinessPct >= 75 ? '#22C55E' : '#F59E0B' }]}>
              {readinessPct}%
            </Text>
          </View>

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
                          backgroundColor: colors.surface,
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

        {/* Calamity Preparation Guide Card */}
        <View
          style={[
            styles.tipCard,
            { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
          ]}>
          <View style={styles.tipHeader}>
            <Ionicons name="shield-checkmark-outline" size={16} color="#0284C7" />
            <Text style={[styles.tipTitle, { color: colors.text }]}>{activeTip.title}</Text>
          </View>
          {activeTip.bullets.map((b, i) => (
            <Text key={i} style={[styles.tipBullet, { color: colors.textSecondary }]}>
              • {b}
            </Text>
          ))}
        </View>

        {/* Checklist Items */}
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
                  size={22}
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
                      style={[
                        styles.catBadge,
                        { backgroundColor: colors.surfaceMuted },
                      ]}>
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
    </SafeAreaView>
    </RoleGate>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  backBtn: { width: 32 },
  headerTitle: { fontSize: 17, fontWeight: '800' },
  resetText: { fontSize: 12, fontWeight: '700', color: '#DC2626' },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  progressCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    gap: 12,
  },
  progressTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  kitIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressHeading: { fontSize: 15, fontWeight: '800' },
  progressSub: { fontSize: 12, marginTop: 2 },
  pctText: { fontSize: 22, fontWeight: '900' },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  filterRow: { gap: 8 },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: 1,
  },
  filterText: { fontSize: 12, fontWeight: '700' },
  tipCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 13,
    gap: 6,
  },
  tipHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tipTitle: { fontSize: 13, fontWeight: '800' },
  tipBullet: { fontSize: 12, lineHeight: 17 },
  listCard: {
    borderWidth: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  checkRow: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  checkBody: { flex: 1, gap: 3 },
  checkTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  checkLabel: { flex: 1, fontSize: 13.5, fontWeight: '700' },
  strike: { textDecorationLine: 'line-through' },
  checkDetail: { fontSize: 11.5, lineHeight: 16 },
  catBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  catBadgeText: { fontSize: 9, fontWeight: '800', letterSpacing: 0.3 },
  pressed: { opacity: 0.78 },
});
