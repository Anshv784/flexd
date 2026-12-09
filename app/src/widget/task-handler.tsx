import type { WidgetTaskHandlerProps } from 'react-native-android-widget'
import { readWidgetData, syncRanks } from '../lib/background'
import { RankWidget } from './rank-widget'

export async function widgetTaskHandler({ widgetAction, renderWidget }: WidgetTaskHandlerProps) {
  if (widgetAction === 'WIDGET_DELETED' || widgetAction === 'WIDGET_CLICK') return
  renderWidget(<RankWidget data={await readWidgetData()} />)
  if (widgetAction === 'WIDGET_UPDATE') {
    await syncRanks().catch(() => undefined)
    renderWidget(<RankWidget data={await readWidgetData()} />)
  }
}
