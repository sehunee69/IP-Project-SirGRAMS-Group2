import React, { useState } from 'react';
import { StyleSheet, Text, View, Pressable } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { SirgramsSidebar } from './SirGramsSidebar';
import { NotificationDropdownModal } from './NotificationDropdownModal';
import { SirgramsLogoBadge } from './SirgramsLogoBadge';
import { useAppTheme } from '@/context/ThemeContext';

interface SirgramsHeaderProps {
  onMenuPress?: () => void;
  onNotificationPress?: () => void;
  hasUnreadNotifications?: boolean;
  unreadCount?: number;
}

export function SirgramsHeader({
  onMenuPress,
  onNotificationPress,
  hasUnreadNotifications = true,
  unreadCount = 3,
}: SirgramsHeaderProps) {
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [notifDropdownVisible, setNotifDropdownVisible] = useState(false);
  const [liveUnreadCount, setLiveUnreadCount] = useState(unreadCount);
  const { colors, isDark } = useAppTheme();

  const handleOpenMenu = () => {
    setSidebarVisible(true);
    onMenuPress?.();
  };

  const handleBellPress = () => {
    setNotifDropdownVisible((prev) => !prev);
    onNotificationPress?.();
  };

  const showDot = hasUnreadNotifications || liveUnreadCount > 0;

  return (
    <>
      <View
        style={[
          styles.header,
          { backgroundColor: colors.headerBg, borderBottomColor: colors.borderSubtle },
        ]}>
        {/* Left Hamburger Menu Button */}
        <Pressable
          onPress={handleOpenMenu}
          hitSlop={10}
          style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}>
          <Ionicons name="menu" size={24} color={colors.icon} />
        </Pressable>

        {/* Center Brand Identity */}
        <View style={styles.brandCenter}>
          <SirgramsLogoBadge size="sm" />
          <Text style={[styles.brandText, { color: colors.text }]}>SirGRAMS</Text>
        </View>

        {/* Right Notification Bell (opens floating drop modal) */}
        <Pressable
          onPress={handleBellPress}
          hitSlop={10}
          style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}>
          <Ionicons name="notifications-outline" size={22} color={colors.icon} />
          {showDot && (
            <View style={[styles.unreadDot, { borderColor: colors.headerBg }]} />
          )}
        </Pressable>
      </View>

      {/* Slide-Over Sidebar Drawer */}
      <SirgramsSidebar
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        unreadCount={showDot ? liveUnreadCount : 0}
      />

      {/* Top-Right Floating Notification Drop Modal (Latest 3-4) */}
      <NotificationDropdownModal
        visible={notifDropdownVisible}
        onClose={() => setNotifDropdownVisible(false)}
        onUnreadCountChange={setLiveUnreadCount}
      />
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  pressed: {
    opacity: 0.65,
    backgroundColor: '#F1F5F9',
  },
  brandCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logoBadge: {
    width: 26,
    height: 26,
    borderRadius: 7,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  unreadDot: {
    position: 'absolute',
    top: 7,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#DC2626',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
});