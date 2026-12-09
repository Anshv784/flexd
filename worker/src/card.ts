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

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

export function money(v: number) {
  const sign = v >= 0 ? '+' : '−'
  const abs = Math.abs(v)
  const body = abs >= 1e6 ? `${(abs / 1e6).toFixed(2)}M` : abs >= 1e4 ? `${(abs / 1e3).toFixed(1)}K` : abs.toLocaleString('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 2 })
  return `${sign}$${body}`
}

/** 1200x630 receipt image for X previews and Blink cards. */
export async function receiptCard(d: CardData): Promise<Response> {
  const up = d.pnlUsd >= 0
  const accent = up ? '#B6FF3B' : '#FF4D6D'
  const roi = `${d.roiBps >= 0 ? '+' : ''}${(d.roiBps / 100).toFixed(1)}%`
  const [bold, mono] = await Promise.all([
    loadGoogleFont({ family: 'Space Grotesk', weight: 700 }),
    loadGoogleFont({ family: 'JetBrains Mono', weight: 500 }),
  ])
  const html = `
  <div style="display:flex;flex-direction:column;width:1200px;height:630px;background:#0A0A0B;color:#F4F4F0;padding:56px 64px;box-sizing:border-box;font-family:'Space Grotesk';position:relative;">
    <div style="display:flex;position:absolute;top:-180px;right:-160px;width:620px;height:620px;border-radius:310px;background:${accent};opacity:0.10;"></div>
    <div style="display:flex;flex-direction:row;align-items:center;">
      <div style="display:flex;font-size:40px;letter-spacing:-1px;">FLEXD</div>
      <div style="display:flex;flex-grow:1;"></div>
      <div style="display:flex;font-size:22px;padding:10px 20px;border-radius:999px;border:2px solid ${d.seeker ? accent : '#3A3A40'};color:${d.seeker ? accent : '#9A9AA2'};align-items:center;">${d.seeker ? `<div style="display:flex;width:12px;height:12px;border-radius:6px;background:${accent};margin-right:12px;"></div>` : ''}${d.seeker ? 'VERIFIED SEEKER OWNER' : 'WALLET'}</div>
    </div>
    <div style="display:flex;margin-top:40px;font-size:28px;color:#9A9AA2;">${esc(d.name)}  /  ${esc(d.league)}</div>
    <div style="display:flex;align-items:flex-end;margin-top:8px;">
      <div style="display:flex;font-size:150px;line-height:1;letter-spacing:-6px;color:${accent};">${money(d.pnlUsd)}</div>
      <div style="display:flex;font-size:44px;margin-left:24px;margin-bottom:18px;color:${accent};">${roi}</div>
    </div>
    <div style="display:flex;margin-top:36px;font-size:30px;">
      <div style="display:flex;flex-direction:column;margin-right:64px;"><div style="display:flex;color:#9A9AA2;font-size:20px;">RANK</div><div style="display:flex;">${d.rank ? `#${d.rank} of ${d.of}` : '—'}</div></div>
      <div style="display:flex;flex-direction:column;margin-right:64px;"><div style="display:flex;color:#9A9AA2;font-size:20px;">TRADES</div><div style="display:flex;">${d.trades}</div></div>
      <div style="display:flex;flex-direction:column;"><div style="display:flex;color:#9A9AA2;font-size:20px;">BEST</div><div style="display:flex;">${esc(d.best ?? '—')}</div></div>
    </div>
    <div style="display:flex;flex-direction:row;margin-top:auto;font-family:'JetBrains Mono';font-size:18px;color:#6A6A72;">
      <div style="display:flex;">PROOF ON-CHAIN  ${d.hash.slice(0, 16)}…</div>
      <div style="display:flex;flex-grow:1;"></div>
      <div style="display:flex;">Data by CoinGecko API</div>
    </div>
  </div>`
  return new ImageResponse(html, {
    width: 1200,
    height: 630,
    fonts: [
      { name: 'Space Grotesk', data: bold, weight: 700, style: 'normal' },
      { name: 'JetBrains Mono', data: mono, weight: 500, style: 'normal' },
    ],
    headers: { 'cache-control': 'public, max-age=300' },
  } as never)
}
