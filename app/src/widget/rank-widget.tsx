import { FlexWidget, TextWidget } from 'react-native-android-widget'

export interface WidgetData {
  league: string
  rank: number
  of: number
  pnl: string
  up: boolean
  updated: string
}

const INK = '#16213B'
const TEXT = '#FFFFFF'
const DIM = '#B9C3DA'

/** Home-screen widget: this week's rank and PnL. Tapping opens the app. */
export function RankWidget({ data }: { data: WidgetData | null }) {
  const accent = data?.up === false ? '#FF8A8F' : '#FFD27A'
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
        <TextWidget text="flexd" style={{ fontSize: 18, fontFamily: 'InstrumentSerif_400Regular_Italic', color: TEXT }} />
        <TextWidget text={data ? `#${data.rank}/${data.of}` : '—'} style={{ fontSize: 14, fontFamily: 'DMSans_700Bold', color: accent }} />
      </FlexWidget>
      <TextWidget
        text={data ? data.pnl : 'Join a league'}
        maxLines={1}
        style={{ fontSize: 34, fontFamily: 'InstrumentSerif_400Regular', color: data ? accent : TEXT }}
      />
      <TextWidget text={data ? `${data.league} · ${data.updated}` : 'Open Flexd to start'} maxLines={1} style={{ fontSize: 12, color: DIM }} />
    </FlexWidget>
  )
}
