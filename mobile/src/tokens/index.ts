/**
 * Design Tokens — Pertamak Mobile
 * Single source of truth for typography, buttons, colors, spacing, radii, elevation.
 *
 * Principles: light surfaces matching the Pertamak web redesign: sky blue primary,
 * park green secondary accent, large-radius cards, soft shadows, sentence case.
 *
 * Usage:
 *   import { TYPOGRAPHY, BUTTON, COLORS, RADIUS, SHADOWS } from '../tokens';
 *
 *   <View style={{ backgroundColor: COLORS.darkSurface, borderColor: COLORS.darkBorder, borderWidth: 1, borderRadius: RADIUS.lg }} />
 *   <Text style={TYPOGRAPHY.title}>...</Text>
 */

export const COLORS = {
  /** Accent for icons, links and active tab on light surfaces */
  primary: '#0284C7',
  /** Brand sky blue */
  primarySolid: '#0EA5E9',
  /** Filled action backgrounds — white label on this passes WCAG AA */
  primaryDeep: '#0284C7',
  darkBg: '#F0F9FF',
  /** Cards, sheets, modals */
  darkSurface: '#FFFFFF',
  /** Alias kept for existing call sites: cards are solid, not translucent */
  darkCard: '#FFFFFF',
  /** Solid 1px hairline */
  darkBorder: '#E2E8F0',
  emerald: '#16A34A',
  /** Park green secondary accent, same as the web redesign */
  green: '#16A34A',
  greenSoft: '#DCFCE7',
  skySoft: '#E0F2FE',
  amberSoft: '#FEF3C7',
  rose: '#E11D48',
  amber: '#D97706',
  text: '#0F172A',
  /** Body and meta text on light surfaces. */
  textSecondary: '#475569',
  /** Tertiary meta and placeholder text */
  textTertiary: '#64748B',
  /** Decorative / disabled only. Never for readable text. */
  textInactive: '#94A3B8',
} as const;

/** Radius scale: 10 (chips), 14 (buttons, inputs), 20 (cards, sheets). */
export const RADIUS = {
  sm: 10,
  md: 14,
  lg: 20,
} as const;

export const TYPOGRAPHY = {
  /** Hero — 40, 800 */
  display: { fontSize: 40, lineHeight: 46, fontWeight: '800' as const },
  /** Page title — 28, 800 */
  title: { fontSize: 28, lineHeight: 34, fontWeight: '800' as const },
  /** Section heading — 22, 700 */
  heading: { fontSize: 22, lineHeight: 28, fontWeight: '700' as const },
  /** Sub heading — 18, 700 */
  subheading: { fontSize: 18, lineHeight: 24, fontWeight: '700' as const },
  /** Content body — 16, 500 */
  body: { fontSize: 16, lineHeight: 24, fontWeight: '500' as const },
  /** Secondary body — 15, 600 */
  bodySecondary: { fontSize: 15, lineHeight: 22, fontWeight: '600' as const },
  /** Caption — 13, 500 */
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '500' as const },
  /** Field / value label — 13, 600, sentence case */
  label: { fontSize: 13, lineHeight: 18, fontWeight: '600' as const },
  /** Small section label — the only place uppercase is used */
  sectionLabel: { fontSize: 11, lineHeight: 14, fontWeight: '700' as const, textTransform: 'uppercase' as const, letterSpacing: 0.8 },
  /** Badge / chip text — 12, 600, sentence case */
  badge: { fontSize: 12, lineHeight: 16, fontWeight: '600' as const },
} as const;

export const BUTTON = {
  /** Main action — 56 tall, large radius */
  primary: { height: 56, borderRadius: RADIUS.md, fontSize: 16, fontWeight: '600' as const },
  secondary: { height: 52, borderRadius: RADIUS.md, fontSize: 15, fontWeight: '600' as const },
  ghost: { height: 48, borderRadius: RADIUS.md, fontSize: 15, fontWeight: '600' as const },
  /** Compact control — 48 minimum touch target */
  pill: { height: 48, borderRadius: RADIUS.md, fontSize: 14, fontWeight: '600' as const },
} as const;

export const SPACING = {
  xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32, xxxxl: 40,
} as const;

/**
 * Elevation. Cards and buttons use a 1px border instead.
 * Only true floating elements (tab bar, primary submit/export) get `floating`.
 */
export const SHADOWS = {
  none: {},
  floating: { boxShadow: '0px 6px 16px rgba(2,132,199,0.18)', elevation: 6 },
  card: { boxShadow: '0px 2px 10px rgba(15,23,42,0.06)', elevation: 2 },
} as const;
