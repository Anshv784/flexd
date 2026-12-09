import { FlexWidget, TextWidget } from 'react-native-android-widget'

export interface WidgetData {
  league: string
  rank: number
  of: number
  pnl: string
  up: boolean
  updated: string
}

const INK = '#0A0A0B'
const TEXT = '#F4F4F0'
const DIM = '#9A9AA2'

/** Home-screen widget: this week's rank and PnL. Tapping opens the app. */
export function RankWidget({ data }: { data: WidgetData | null }) {
  const accent = data?.up === false ? '#FF4D6D' : '#B6FF3B'
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: INK,
        borderRadius: 28,
        padding: 16,
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <FlexWidget style={{ flexDirection: 'row', width: 'match_parent', justifyContent: 'space-between' }}>
        <TextWidget text="FLEXD" style={{ fontSize: 14, fontFamily: 'SpaceGrotesk_700Bold', color: TEXT }} />
        <TextWidget text={data ? `#${data.rank}/${data.of}` : '—'} style={{ fontSize: 14, fontFamily: 'SpaceGrotesk_700Bold', color: accent }} />
      </FlexWidget>
      <TextWidget
        text={data ? data.pnl : 'Join a league'}
        maxLines={1}
        style={{ fontSize: 30, fontFamily: 'SpaceGrotesk_700Bold', color: data ? accent : TEXT }}
      />
      <TextWidget text={data ? `${data.league} · ${data.updated}` : 'Open Flexd to start'} maxLines={1} style={{ fontSize: 12, color: DIM }} />
    </FlexWidget>
  )
}
