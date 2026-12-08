import React from 'react';
import { Linking, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useAppTheme } from '@/context/ThemeContext';

export interface WindyForecastModalProps {
  visible: boolean;
  onClose: () => void;
}

export function WindyForecastModal({ visible, onClose }: WindyForecastModalProps) {
  const { colors } = useAppTheme();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
            <Text style={[styles.title, { color: colors.text }]}>Windy Rainfall Forecast</Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={20} color={colors.textMuted} />
            </Pressable>
          </View>
          <View style={styles.body}>
            <Text style={[styles.desc, { color: colors.textSecondary }]}>
              Open Windy interactive rain forecast for the Philippines in your browser.
            </Text>
            <Pressable
              onPress={() => Linking.openURL('https://www.windy.com/?rain,12.880,121.774,6')}
              style={styles.btn}>
              <Text style={styles.btnText}>Open Windy Rain Forecast</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
  },
  sheet: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderWidth: 1,
    paddingBottom: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
  },
  title: { fontSize: 15, fontWeight: '800' },
  body: { padding: 16, gap: 12 },
  desc: { fontSize: 13, lineHeight: 19 },
  btn: {
    backgroundColor: '#0284C7',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  btnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
});
