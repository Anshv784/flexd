export const C = {
  bg: '#0A0A0B',
  card: '#131316',
  raised: '#1B1B20',
  line: '#26262D',
  text: '#F4F4F0',
  dim: '#9A9AA2',
  faint: '#5E5E66',
  up: '#B6FF3B',
  down: '#FF4D6D',
  gold: '#FFD23F',
  silver: '#C9CDD6',
  bronze: '#E08A4F',
  ink: '#0A0A0B',
}

export const F = {
  display: 'SpaceGrotesk_700Bold',
  bold: 'SpaceGrotesk_600SemiBold',
  body: 'SpaceGrotesk_500Medium',
  regular: 'SpaceGrotesk_400Regular',
  mono: 'JetBrainsMono_500Medium',
}

export const R = { sm: 10, md: 16, lg: 24, xl: 32, pill: 999 }

export const tone = (v: number) => (v >= 0 ? C.up : C.down)
