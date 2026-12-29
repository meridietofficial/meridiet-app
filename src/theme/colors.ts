import { Platform } from 'react-native'

// Returns the correct shadow style for the current platform.
// On web, shadow* props are deprecated — use boxShadow instead.
export function shadow(
  y = 4,
  opacity = 0.12,
  radius = 12,
  elevation = 6,
  color = '#000',
): object {
  if (Platform.OS === 'web') {
    return { boxShadow: `0px ${y}px ${radius * 2}px rgba(0,0,0,${opacity})` }
  }
  return {
    shadowColor: color,
    shadowOffset: { width: 0, height: y },
    shadowOpacity: opacity,
    shadowRadius: radius,
    elevation,
  }
}

// ─── Color Tokens ─────────────────────────────────────────────────────────────
export const Colors = {
  // Brand greens
  primary:        '#1FAF38',   // Primary Green
  primaryDark:    '#006E1B',   // Deep Green
  primaryDarkest: '#174D2B',   // Dark Green
  primaryLight:   '#EAF7ED',   // Soft Green

  // Semantic / UI
  secondary:   '#F59E0B',      // Warning / Amber
  background:  '#F7FAF7',      // App Background
  surface:     '#FFFFFF',      // Surface / Card
  border:      '#E5EAE6',      // Border
  borderLight: '#E5EAE6',

  // Text
  text:          '#202020',    // Charcoal
  textSecondary: '#667085',    // Secondary Text
  textMuted:     '#98A2B3',    // Muted Text
  textInverse:   '#FFFFFF',

  // Status
  success:      '#1FAF38',
  successLight: '#EAF7ED',
  warning:      '#F59E0B',
  warningLight: '#FEF3C7',
  error:        '#DC3545',
  errorLight:   '#FDECEA',
  info:         '#2F80ED',
  infoLight:    '#DBEAFE',

  shadow:     'rgba(0,0,0,0.08)',
  surfaceAlt: '#F7FAF7',
}

// ─── Typography Scale ──────────────────────────────────────────────────────────
// size / lineHeight / weight

export const FontSize = {
  display:        38,   // Hero headings
  pageTitle:      32,   // Screen titles
  sectionHeading: 26,   // Section headers
  cardHeading:    22,   // Card titles
  body:           18,   // Body text
  caption:        14,   // Captions
  label:          12,   // Labels
  small:          12,   // Small text

  // Legacy aliases — kept so existing screens don't break
  xs:   12,
  sm:   14,
  md:   18,
  lg:   22,
  xl:   26,
  xxl:  32,
  xxxl: 38,
}

export const LineHeight = {
  display:        42,
  pageTitle:      36,
  sectionHeading: 30,
  cardHeading:    26,
  body:           26,
  small:          26,
  caption:        24,
  label:          14,
}

export const FontWeight = {
  regular:  '400' as const,
  medium:   '500' as const,
  semibold: '600' as const,
  bold:     '700' as const,
}

// ─── Spacing & Radius ─────────────────────────────────────────────────────────
export const Spacing = {
  xs:  4,
  sm:  8,
  md:  16,
  lg:  24,
  xl:  32,
  xxl: 48,
}

export const Radius = {
  sm:   6,
  md:   12,
  lg:   16,
  xl:   24,
  full: 999,
}
