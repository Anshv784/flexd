/**
 * Flexd's look: the sports pages. Newsprint paper, heavy condensed headlines,
 * rules between rows, one red for action. Standings read like a league table.
 */
export const C = {
  paper: '#F3F0E8',
  card: '#FAF8F2',
  sunk: '#E7E2D6',
  line: '#D3CDBF',
  ink: '#111111',
  dim: '#55524B',
  faint: '#8C877C',
  up: '#0B8A4A',
  down: '#C8202F',
  red: '#E8361C',
  redSoft: '#F8DDD5',
  gold: '#B7860B',
  silver: '#7D8590',
  bronze: '#A9642E',
  white: '#FFFFFF',
  /** Bright green that reads on ink. */
  upOnInk: '#6CF0A6',
  downOnInk: '#FF7A7A',
}

export const F = {
  display: 'Anton_400Regular',
  sans: 'Archivo_400Regular',
  medium: 'Archivo_500Medium',
  semibold: 'Archivo_600SemiBold',
  bold: 'Archivo_700Bold',
  black: 'Archivo_800ExtraBold',
  mono: 'JetBrainsMono_500Medium',
  monoBold: 'JetBrainsMono_700Bold',
}

export const R = { sm: 4, md: 6, lg: 6, xl: 8, pill: 999 }

/** Minimum touch target, from Material guidance. */
export const TOUCH = 48

export const tone = (v: number) => (v >= 0 ? C.up : C.down)

/** Section rule: the thick line a newspaper puts above a table. */
export const RULE = { borderTopWidth: 3, borderTopColor: C.ink } as const
