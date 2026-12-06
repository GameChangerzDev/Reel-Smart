/**
 * useTheme
 * Returns a consistent set of color tokens based on the current light/dark mode setting.
 * Consume this in any screen to make it theme-aware without prop-drilling.
 */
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
// Underwater shallow-reef theme: looking up through bright, clear tropical water.
// Cards are frosted aqua glass; text stays white / light-cyan for legibility on
// the rich-blue background that CoralBackground renders.
const LIGHT: ThemeColors = {
  /** Ocean floor blue — mostly hidden behind the animated CoralBackground */
  bg: '#0A4A6E',
  /** Frosted aqua glass surface */
  card: 'rgba(255,255,255,0.13)',
  /** Bright cyan glass rim */
  cardBorder: 'rgba(165,243,252,0.38)',
  /** White on ocean-blue works perfectly */
  text: '#FFFFFF',
  /** Light aqua inside frosted cards */
  cardText: '#E0F7FA',
  /** Muted cyan-white for secondary card text */
  cardTextMuted: 'rgba(165,243,252,0.62)',
  /** Sky-through-water sub-heading */
  textSub: 'rgba(178,236,255,0.88)',
  /** Muted white placeholder / hint */
  textMuted: 'rgba(255,255,255,0.48)',
  /** Same bright teal accent — pops against the blue */
  teal: '#2DD4BF',
  /** Very gentle navy overlay over bg images */
  overlay: 'rgba(0,30,70,0.18)',
  /** Translucent frosted-glass input */
  inputBg: 'rgba(255,255,255,0.11)',
  /** Glassy unselected chip */
  filterChip: 'rgba(255,255,255,0.09)',
  /** Active chip: teal wash */
  filterChipActive: 'rgba(45,212,191,0.28)',
  /** Toggle track when off */
  switchTrackOff: 'rgba(255,255,255,0.22)',
  /** Deep-ocean header / tab bar background */
  headerBg: 'rgba(5,50,90,0.9)',
  /** Soft navy shadow */
  shadow: 'rgba(0,20,55,0.38)',
};

export function useTheme() {
  const { getSetting } = useSettings();
  const isDark = !getSetting('lightMode');
  return { isDark, colors: isDark ? DARK : LIGHT };
}
