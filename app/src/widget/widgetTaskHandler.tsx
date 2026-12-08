import type { WidgetTaskHandlerProps } from 'react-native-android-widget'
import { cachedSummary, runDailyNow } from '../background/native'
import { initCurrency } from '../lib/currency'
import { getLocale, loadLocale } from '../lib/i18n'
import { cachedGainers } from './gainers'
import { GainersWidget, GAINERS_WIDGET_NAME } from './GainersWidget'
import { PortfolioWidget } from './PortfolioWidget'
import { ScanWidget, SCAN_WIDGET_NAME } from './ScanWidget'

export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  switch (props.widgetAction) {
    case 'WIDGET_ADDED':
    case 'WIDGET_UPDATE':
    case 'WIDGET_RESIZED': {
      await loadLocale()
      await initCurrency(getLocale())
      const name = props.widgetInfo.widgetName
      if (name === SCAN_WIDGET_NAME) {
        props.renderWidget(<ScanWidget />)
        break
      }
      if (name === GAINERS_WIDGET_NAME) props.renderWidget(<GainersWidget tokens={await cachedGainers()} />)
      else props.renderWidget(<PortfolioWidget summary={await cachedSummary()} />)
      await runDailyNow() // refreshes both caches and re-renders through requestWidgetUpdate
      break
    }
    default:
      break
  }
}
