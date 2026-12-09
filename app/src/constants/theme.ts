/**
 * Flexd's look: a sky. Your PnL is your altitude, the league week runs like one day
 * (sunrise Monday, night by Sunday), and the screens are paper laid over that sky.
 */
export const C = {
  paper: '#FBF8F2',
  card: '#FFFFFF',
  sunk: '#F2EEE5',
  line: '#E6E0D4',
  ink: '#16213B',
  dim: '#5A6378',
  faint: '#8E96A8',
  up: '#0F9D6B',
  down: '#D9434E',
  sun: '#F4A62A',
  sunSoft: '#FDEBC8',
  gold: '#E9A21B',
  silver: '#8E9BB0',
  bronze: '#C7773D',
  white: '#FFFFFF',
}

export const F = {
  serif: 'InstrumentSerif_400Regular',
  serifItalic: 'InstrumentSerif_400Regular_Italic',
  sans: 'DMSans_400Regular',
  medium: 'DMSans_500Medium',
  semibold: 'DMSans_600SemiBold',
  bold: 'DMSans_700Bold',
  mono: 'JetBrainsMono_500Medium',
}

export const R = { sm: 12, md: 18, lg: 24, xl: 32, pill: 999 }

/** Minimum touch target, from Material guidance. */
export const TOUCH = 48

export const tone = (v: number) => (v >= 0 ? C.up : C.down)

export const shadow = {
  shadowColor: '#16213B',
  shadowOpacity: 0.08,
  shadowRadius: 18,
  shadowOffset: { width: 0, height: 8 },
  elevation: 3,
} as const
