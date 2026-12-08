import React from 'react';
import {
  PhilippineMapSvg,
  HazardLayer,
} from '@/components/sirgrams/PhilippineMapSvg';
import {
  EarthquakeDto,
  FloodRiskDto,
  OpenWeatherRainfallPoint,
  TyphoonDto,
  VolcanoDto,
} from '@/services/sirgramsApi';

export type MapLayerKey = HazardLayer | 'volcano';

export interface MapFocusTarget {
  lat?: number;
  lng?: number;
  label?: string;
}

export interface PhilippineLeafletMapProps {
  activeLayer: MapLayerKey;
  onLayerChange?: (layer: MapLayerKey) => void;
  searchQuery?: string;
  earthquakes: EarthquakeDto[];
  volcanoes: VolcanoDto[];
  typhoons: TyphoonDto[];
  floodRisks: FloodRiskDto[];
  rainfallPoints?: OpenWeatherRainfallPoint[];
  bottomOffset?: number;
  focusTarget?: MapFocusTarget | null;
}

/**
 * Native (iOS/Android) fallback using the vector PhilippineMapSvg.
 * On web, Metro resolves PhilippineLeafletMap.web.tsx (interactive Leaflet map).
 */
export function PhilippineLeafletMap({
  activeLayer,
  searchQuery,
}: PhilippineLeafletMapProps) {
  const svgLayer: HazardLayer = activeLayer === 'volcano' ? 'earthquake' : activeLayer;
  return (
    <PhilippineMapSvg
      activeLayer={svgLayer}
      searchQuery={searchQuery}
    />
  );
}
