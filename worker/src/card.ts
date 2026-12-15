import { ImageResponse, loadGoogleFont } from 'workers-og'

export interface CardData {
  name: string
  league: string
  rank: number | null
  of: number
  pnlUsd: number
  roiBps: number
  trades: number
  best: string | null
  seeker: boolean
  hash: string
}

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export function money(v: number) {
  const sign = v >= 0 ? '+' : '−'
  const abs = Math.abs(v)
  const body = abs >= 1e6 ? `${(abs / 1e6).toFixed(2)}M` : abs >= 1e4 ? `${(abs / 1e3).toFixed(1)}K` : abs.toLocaleString('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 2 })
  return `${sign}$${body}`
}

const INK = '#111111'
const PAPER = '#F3F0E8'
const RED = '#E8361C'
const DIM = '#55524B'

/** 1200x630 result slip for X previews and Blink cards, in the app's sports-page style. */
export async function receiptCard(d: CardData): Promise<Response> {
  const tone = d.pnlUsd >= 0 ? '#0B8A4A' : '#C8202F'
  const roi = `${d.roiBps >= 0 ? '+' : '−'}${(Math.abs(d.roiBps) / 100).toFixed(1)}%`
  const scored = /[1-9a-f]/.test(d.hash)
  const [anton, sans, mono] = await Promise.all([
    loadGoogleFont({ family: 'Anton', weight: 400 }),
    loadGoogleFont({ family: 'Archivo', weight: 600 }),
    loadGoogleFont({ family: 'JetBrains Mono', weight: 700 }),
  ])
  const stat = (label: string, value: string) =>
    `<div style="display:flex;flex-direction:column;flex-grow:1;"><div style="display:flex;font-family:'JetBrains Mono';color:${DIM};font-size:20px;letter-spacing:2px;">${label}</div><div style="display:flex;font-family:Anton;font-size:56px;">${value}</div></div>`
  const html = `
  <div style="display:flex;flex-direction:column;width:1200px;height:630px;background:${PAPER};color:${INK};font-family:Archivo;">
    <div style="display:flex;flex-direction:row;align-items:center;background:${INK};color:${PAPER};padding:22px 64px;">
      <div style="display:flex;font-family:Anton;font-size:48px;color:${RED};">FLEXD</div>
      <div style="display:flex;font-family:Anton;font-size:40px;margin-left:28px;">${esc(d.league).toUpperCase()}</div>
      <div style="display:flex;flex-grow:1;"></div>
      ${d.seeker ? `<div style="display:flex;font-family:'JetBrains Mono';font-size:20px;letter-spacing:2px;padding:8px 14px;border:2px solid ${PAPER};">VERIFIED SEEKER</div>` : ''}
    </div>
    <div style="display:flex;flex-direction:column;padding:30px 64px 36px;flex-grow:1;">
      <div style="display:flex;font-family:'JetBrains Mono';font-size:22px;letter-spacing:2px;color:${RED};">${esc(d.name).toUpperCase()} · PNL THIS WEEK</div>
      <div style="display:flex;font-family:Anton;font-size:170px;line-height:1.05;color:${tone};">${money(d.pnlUsd)}</div>
      <div style="display:flex;flex-direction:row;border-top:6px solid ${INK};padding-top:14px;margin-top:8px;">
        ${stat('RETURN', `<span style="color:${tone}">${roi}</span>`)}${stat('POSITION', d.rank ? `${d.rank}/${d.of}` : '—')}${stat('TRADES', String(d.trades))}${stat('BEST', esc(d.best ?? '—'))}
      </div>
      <div style="display:flex;flex-direction:row;margin-top:auto;font-family:'JetBrains Mono';font-size:20px;color:${DIM};">
        <div style="display:flex;">${scored ? `PROOF ON SOLANA ${d.hash.slice(0, 16)}…` : 'NO TRADES SCORED YET'}</div>
        <div style="display:flex;flex-grow:1;"></div>
        <div style="display:flex;">DATA BY COINGECKO API</div>
      </div>
    </div>
  </div>`
  return new ImageResponse(html, {
    width: 1200,
    height: 630,
    fonts: [
      { name: 'Anton', data: anton, weight: 400, style: 'normal' },
      { name: 'Archivo', data: sans, weight: 600, style: 'normal' },
      { name: 'JetBrains Mono', data: mono, weight: 700, style: 'normal' },
    ],
    headers: { 'cache-control': 'public, max-age=300' },
  } as never)
}
