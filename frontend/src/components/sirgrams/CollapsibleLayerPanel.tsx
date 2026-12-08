import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { PANAHON_TOKENS } from '@/constants/panahonTokens';

export interface LayerOption<T extends string> {
  id: T;
  label: string;
  count?: number;
  dotColor: string;
  iconName: keyof typeof Ionicons.glyphMap;
}

interface CollapsibleLayerPanelProps<T extends string> {
  title?: string;
  open: boolean;
  onToggleOpen: () => void;
  layers: LayerOption<T>[];
  selectedLayer: T;
  onSelectLayer: (id: T) => void;
}

/**
 * Floating PANaHON-inspired collapsible layer selector (modeled on
 * panahon.gov.ph's dark-glass js-dropdown-layers / ops-rail controls).
 */
export function CollapsibleLayerPanel<T extends string>({
  title = 'Hazard Layers',
  open,
  onToggleOpen,
  layers,
  selectedLayer,
  onSelectLayer,
}: CollapsibleLayerPanelProps<T>) {
  const activeOption = layers.find((l) => l.id === selectedLayer);

  return (
    <View style={styles.wrapper}>
      <Pressable
        onPress={onToggleOpen}
        style={({ pressed }) => [styles.trigger, pressed && styles.pressed]}>
        <Ionicons name="layers-outline" size={16} color={PANAHON_TOKENS.accent} />
        <Text style={styles.triggerText}>
          {activeOption ? activeOption.label : title}
        </Text>
        <Ionicons
          name={open ? 'chevron-up' : 'chevron-down'}
          size={15}
          color={PANAHON_TOKENS.hudDim}
        />
      </Pressable>

      {open && (
        <View style={styles.drawer}>
          <Text style={styles.drawerHeading}>{title.toUpperCase()}</Text>
          {layers.map((layer) => {
            const isSelected = layer.id === selectedLayer;
            return (
              <Pressable
                key={layer.id}
                onPress={() => {
                  onSelectLayer(layer.id);
                  onToggleOpen();
                }}
                style={({ pressed }) => [
                  styles.layerRow,
                  isSelected && styles.layerRowActive,
                  pressed && styles.pressed,
                ]}>
                <View style={styles.layerLeft}>
                  <View style={[styles.statusDot, { backgroundColor: layer.dotColor }]} />
                  <Ionicons
                    name={layer.iconName}
                    size={15}
                    color={isSelected ? PANAHON_TOKENS.accent : PANAHON_TOKENS.hudDim}
                  />
                  <Text style={[styles.layerLabel, isSelected && styles.layerLabelActive]}>
                    {layer.label}
                  </Text>
                </View>

                {layer.count !== undefined ? (
                  <View style={styles.countPill}>
                    <Text style={styles.countText}>{layer.count}</Text>
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'flex-start',
    gap: 6,
  },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: PANAHON_TOKENS.hudSurface,
    borderWidth: 1,
    borderColor: PANAHON_TOKENS.hudBorder,
    borderRadius: PANAHON_TOKENS.radius,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  triggerText: {
    color: PANAHON_TOKENS.hudText,
    fontSize: 12,
    fontWeight: '700',
  },
  drawer: {
    minWidth: 210,
    backgroundColor: PANAHON_TOKENS.hudSurface,
    borderWidth: 1,
    borderColor: PANAHON_TOKENS.hudBorder,
    borderRadius: PANAHON_TOKENS.radius,
    padding: 8,
    gap: 4,
  },
  drawerHeading: {
    color: PANAHON_TOKENS.hudFaint,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  layerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: PANAHON_TOKENS.radiusSm,
  },
  layerRowActive: {
    backgroundColor: PANAHON_TOKENS.accentSoft,
  },
  layerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  layerLabel: {
    color: PANAHON_TOKENS.hudDim,
    fontSize: 12,
    fontWeight: '600',
  },
  layerLabelActive: {
    color: PANAHON_TOKENS.hudText,
    fontWeight: '800',
  },
  countPill: {
    backgroundColor: PANAHON_TOKENS.hudRaised,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
  },
  countText: {
    color: PANAHON_TOKENS.hudText,
    fontSize: 10,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.82,
  },
});
