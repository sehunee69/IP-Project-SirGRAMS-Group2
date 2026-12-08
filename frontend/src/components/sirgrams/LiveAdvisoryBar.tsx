import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface LiveAdvisoryBarProps {
  marqueeText?: string;
}

const MARQUEE_GAP = 48;
const PIXELS_PER_SECOND = 48;

export function LiveAdvisoryBar({ marqueeText }: LiveAdvisoryBarProps) {
  const [containerWidth, setContainerWidth] = useState(0);
  const [textWidth, setTextWidth] = useState(0);
  const translateX = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    translateX.stopAnimation();
    translateX.setValue(0);

    if (!marqueeText || containerWidth <= 0 || textWidth <= 0) return;

    const distance = textWidth + MARQUEE_GAP;
    const duration = Math.max(4000, Math.round((distance / PIXELS_PER_SECOND) * 1000));

    const loop = Animated.loop(
      Animated.timing(translateX, {
        toValue: -distance,
        duration,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== 'web',
      })
    );

    loop.start();
    return () => {
      loop.stop();
    };
  }, [marqueeText, containerWidth, textWidth, translateX]);

  return (
    <View style={styles.container}>
      <View style={styles.badge}>
        <Ionicons name="caret-forward" size={10} color="#FFFFFF" style={styles.playIcon} />
        <Text style={styles.badgeText}>LIVE ADVISORY</Text>
      </View>

      {marqueeText ? (
        <View
          style={styles.marqueeViewport}
          onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}>
          <ScrollView
            horizontal
            scrollEnabled={false}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}>
            <Animated.View
              style={[
                styles.marqueeTrack,
                { transform: [{ translateX }] },
              ]}>
              <Text
                style={styles.marqueeText}
                numberOfLines={1}
                onLayout={(e) => setTextWidth(e.nativeEvent.layout.width)}>
                {marqueeText}
              </Text>
              <View style={{ width: MARQUEE_GAP }} />
              <Text style={styles.marqueeText} numberOfLines={1}>
                {marqueeText}
              </Text>
            </Animated.View>
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#DC2626',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 5,
    gap: 8,
    width: '100%',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 0,
  },
  playIcon: {
    marginTop: 1,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  marqueeViewport: {
    flex: 1,
    overflow: 'hidden',
  },
  scrollContent: {
    alignItems: 'center',
  },
  marqueeTrack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  marqueeText: {
    color: '#FEE2E2',
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
});
