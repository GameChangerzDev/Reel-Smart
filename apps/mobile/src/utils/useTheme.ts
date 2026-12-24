/**
 * useTheme
 * Returns a consistent set of color tokens based on the current light/dark mode setting.
 * Consume this in any screen to make it theme-aware without prop-drilling.
 */
import { useColorScheme } from 'react-native';
import { useSettings } from './useSettings';

export type ThemeColors = {
  /** Full-screen background */
  bg: string;
  /** Card / surface background */
  card: string;
  /** Card border */
  cardBorder: string;
  /** Primary text (on the full-screen background) */
  text: string;
  /** Text colour to use INSIDE cards (white cards in light mode need dark text) */
  cardText: string;
  /** Muted text inside cards */
  cardTextMuted: string;
  /** Sub-heading / caption text */
  textSub: string;
  /** Muted / placeholder text */
  textMuted: string;
  /** Teal accent */
  teal: string;
  /** Dark overlay on top of background image */
  overlay: string;
  /** Input field background */
  inputBg: string;
  /** Filter chip (unselected) */
  filterChip: string;
  /** Filter chip (selected) */
  filterChipActive: string;
  /** Switch track when off */
  switchTrackOff: string;
  /** Section label / tab bar background */
  headerBg: string;
  /** Shadow color */
  shadow: string;
};

const DARK: ThemeColors = {
  bg: '#040B1C',
  card: 'rgba(8,20,45,0.68)',
  cardBorder: 'rgba(45,212,191,0.28)',
  text: '#FFFFFF',
  cardText: '#FFFFFF',
  cardTextMuted: 'rgba(255,255,255,0.5)',
  textSub: 'rgba(165,243,252,0.8)',
  textMuted: 'rgba(255,255,255,0.45)',
  teal: '#2DD4BF',
  overlay: 'rgba(4,11,28,0.52)',
  inputBg: 'rgba(8,20,45,0.65)',
  filterChip: 'rgba(255,255,255,0.06)',
  filterChipActive: 'rgba(45,212,191,0.18)',
  switchTrackOff: 'rgba(255,255,255,0.15)',
  headerBg: 'rgba(4,11,28,0.9)',
  shadow: '#000',
};

// ── LIGHT ─────────────────────────────────────────────────────────────────────
// A calm, bright coastal palette with solid surfaces and high-contrast text.
const LIGHT: ThemeColors = {
  bg: '#F2F7F8',
  card: '#FFFFFF',
  cardBorder: '#C9DDE1',
  text: '#17333D',
  cardText: '#17333D',
  cardTextMuted: '#526B74',
  textSub: '#315B66',
  textMuted: '#526B74',
  teal: '#0F766E',
  overlay: 'rgba(18,48,58,0.08)',
  inputBg: '#F2F7F8',
  filterChip: '#EDF4F5',
  filterChipActive: '#D7EFEB',
  switchTrackOff: '#B9C9CE',
  headerBg: '#FFFFFF',
  shadow: 'rgba(18,48,58,0.12)',
};

export function useTheme() {
  const { getSetting } = useSettings();
  const systemScheme = useColorScheme();
  const isDark = getSetting('automaticTheme')
    ? systemScheme !== 'light'
    : !getSetting('lightMode');
  return { isDark, colors: isDark ? DARK : LIGHT };
}
