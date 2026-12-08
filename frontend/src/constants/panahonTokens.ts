/**
 * Design tokens adapted from PAGASA PANaHON (panahon.gov.ph) CSS variables
 * harmonized with SirGRAMS's light workspace and dark-glass map HUD overlays.
 */
export const PANAHON_TOKENS = {
  // Dark telemetry HUD surfaces (adapted from --pn-ground / --pn-surface-solid)
  hudGround: '#0B0F14',
  hudSurface: 'rgba(18, 24, 33, 0.90)',
  hudSurfaceSolid: '#121821',
  hudRaised: 'rgba(255, 255, 255, 0.08)',
  hudBorder: 'rgba(255, 255, 255, 0.14)',
  hudText: '#FFFFFF',
  hudDim: 'rgba(255, 255, 255, 0.68)',
  hudFaint: 'rgba(255, 255, 255, 0.42)',

  // Light workspace surfaces (harmonized with SirGRAMS)
  surface: '#FFFFFF',
  surfaceMuted: '#F8FAFC',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',
  ink: '#0F172A',
  inkSecondary: '#475569',
  inkMuted: '#64748B',

  // Telemetry accent & severity scale (exact PANaHON palette)
  accent: '#4A9EFF',
  accentText: '#0284C7',
  accentSoft: 'rgba(74, 158, 255, 0.14)',
  good: '#22C55E',
  goodSoft: '#DCFCE7',
  goodInk: '#15803D',
  warn: '#FFCA28',
  warnSoft: '#FEF9C3',
  warnInk: '#A16207',
  high: '#FD7E14',
  highSoft: '#FFEDD5',
  highInk: '#C2410C',
  crit: '#EF4444',
  critSoft: '#FEE2E2',
  critInk: '#B91C1C',

  // Geometry (adapted from --pn-radius / --pn-radius-sm / --ops-rail-w)
  radius: 10,
  radiusSm: 6,
  opsRailWidth: 344,
} as const;

export type TelemetrySeverity = 'normal' | 'advisory' | 'high' | 'critical' | 'neutral';

export function getSeverityColors(severity: TelemetrySeverity) {
  switch (severity) {
    case 'critical':
      return {
        accent: PANAHON_TOKENS.crit,
        bg: PANAHON_TOKENS.critSoft,
        ink: PANAHON_TOKENS.critInk,
      };
    case 'high':
      return {
        accent: PANAHON_TOKENS.high,
        bg: PANAHON_TOKENS.highSoft,
        ink: PANAHON_TOKENS.highInk,
      };
    case 'advisory':
      return {
        accent: PANAHON_TOKENS.warn,
        bg: PANAHON_TOKENS.warnSoft,
        ink: PANAHON_TOKENS.warnInk,
      };
    case 'normal':
      return {
        accent: PANAHON_TOKENS.good,
        bg: PANAHON_TOKENS.goodSoft,
        ink: PANAHON_TOKENS.goodInk,
      };
    default:
      return {
        accent: PANAHON_TOKENS.borderStrong,
        bg: '#F1F5F9',
        ink: PANAHON_TOKENS.inkSecondary,
      };
  }
}
