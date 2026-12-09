/**
 * The league week drawn as one day. t = 0 is Monday 00:00 UTC (dawn),
 * t = 1 is the next Monday (deep night, the league settles).
 */
type Stop = { t: number; top: string; mid: string; low: string }

const STOPS: Stop[] = [
  { t: 0.0, top: '#7F96CF', mid: '#E9B9B4', low: '#FBDDBF' }, // dawn
  { t: 0.14, top: '#5D9BE3', mid: '#A7CDF0', low: '#E4F1FA' }, // morning
  { t: 0.45, top: '#3F8BE0', mid: '#8EC2F1', low: '#DAEDFB' }, // noon
  { t: 0.7, top: '#5F86CC', mid: '#EFB688', low: '#FBDDB2' }, // golden hour
  { t: 0.85, top: '#384A8C', mid: '#C46C86', low: '#F09B64' }, // dusk
  { t: 1.0, top: '#0D1736', mid: '#1C2A57', low: '#36477A' }, // night
]

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const mix = (a: string, b: string, k: number) => {
  const [x, y] = [hex(a), hex(b)]
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('')}`
}
const lum = (h: string) => {
  const [r, g, b] = hex(h).map((v) => v / 255)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export interface SkyLook {
  top: string
  mid: string
  low: string
  /** Text color that reads on the upper sky. */
  ink: string
  night: boolean
  /** Sun (or moon) position, 0..1 of the canvas. */
  sun: { x: number; y: number; moon: boolean }
  label: string
  /** Same, with the day shortened: "Wed afternoon". */
  short: string
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

export function skyAt(t: number): SkyLook {
  const k = Math.max(0, Math.min(1, t))
  let i = 0
  while (i < STOPS.length - 2 && k > STOPS[i + 1].t) i++
  const [a, b] = [STOPS[i], STOPS[i + 1]]
  const f = (k - a.t) / (b.t - a.t)
  const top = mix(a.top, b.top, f)
  const mid = mix(a.mid, b.mid, f)
  const low = mix(a.low, b.low, f)
  const night = lum(top) < 0.22
  // Sun arcs across the sky through the week; the moon takes over at the end.
  const moon = k > 0.9
  const arc = moon ? (k - 0.9) / 0.1 : k / 0.9
  const sun = { x: 0.12 + arc * 0.76, y: 0.55 - Math.sin(arc * Math.PI) * 0.5, moon }
  const day = DAYS[Math.min(6, Math.floor(k * 7))]
  const hour = (k * 7 - Math.floor(k * 7)) * 24
  const part = hour < 6 ? 'night' : hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : hour < 21 ? 'evening' : 'night'
  return { top, mid, low, ink: night || lum(top) < 0.42 ? '#FFFFFF' : '#16213B', night, sun, label: `${day} ${part}`, short: `${day.slice(0, 3)} ${part}` }
}

/** Where we are in a league window, 0..1. */
export function weekT(startsAt?: number, endsAt?: number, now = Date.now() / 1000) {
  if (!startsAt || !endsAt || endsAt <= startsAt) {
    const d = new Date()
    const monday = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - ((d.getUTCDay() + 6) % 7)) / 1000
    return (now - monday) / (7 * 86400)
  }
  return Math.max(0, Math.min(1, (now - startsAt) / (endsAt - startsAt)))
}
