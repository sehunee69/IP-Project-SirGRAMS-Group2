import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { useAuth } from '@/context/AuthContext';
import { useAppTheme } from '@/context/ThemeContext';
import { UserRole } from '@/services/sirgramsApi';

interface RoleGateProps {
  allowedRoles?: UserRole[];
  featureName?: string;
  children: React.ReactNode;
}

/**
 * Reusable RBAC guard component. Renders children only when the user's role
 * matches `allowedRoles`; otherwise shows a clean login/register prompt.
 */
export function RoleGate({
  allowedRoles = ['registered', 'admin'],
  featureName = 'this feature',
  children,
}: RoleGateProps) {
  const router = useRouter();
  const { role, authLoading } = useAuth();
  const { colors, isDark } = useAppTheme();

  if (authLoading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="small" color={colors.text} />
      </View>
    );
  }

  if (allowedRoles.includes(role)) {
    return <>{children}</>;
  }

  return (
    <View style={[styles.center, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}>
        <View style={[styles.lockCircle, { backgroundColor: isDark ? '#1E3A5F' : '#EFF6FF' }]}>
          <Ionicons name="lock-closed" size={26} color="#2563EB" />
        </View>
        <Text style={[styles.title, { color: colors.text }]}>Registered Account Required</Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          Sign in or create a free SirGRAMS account to unlock {featureName} and save your progress
          across devices.
        </Text>

        <View style={styles.actions}>
          <Pressable
            onPress={() => router.push('/login')}
            style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}>
            <Text style={styles.primaryBtnText}>Log In</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/register')}
            style={({ pressed }) => [
              styles.secondaryBtn,
              { borderColor: colors.border, backgroundColor: colors.surfaceMuted },
              pressed && styles.pressed,
            ]}>
            <Text style={[styles.secondaryBtnText, { color: colors.text }]}>Create Account</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderWidth: 1,
    borderRadius: 14,
    padding: 22,
    alignItems: 'center',
    gap: 10,
  },
  lockCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 8,
  },
  primaryBtn: {
    flex: 1,
    backgroundColor: '#2563EB',
    borderRadius: 8,
    paddingVertical: 11,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  secondaryBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 11,
    alignItems: 'center',
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.8,
  },
});
