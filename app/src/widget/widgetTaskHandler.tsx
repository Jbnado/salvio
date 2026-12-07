import type { WidgetTaskHandlerProps } from 'react-native-android-widget';
import { cachedSummary, runDailyNow } from '../background/native';
import { initCurrency } from '../lib/currency';
import { getLocale, loadLocale } from '../lib/i18n';
import { PortfolioWidget } from './PortfolioWidget';

export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  switch (props.widgetAction) {
    case 'WIDGET_ADDED':
    case 'WIDGET_UPDATE':
    case 'WIDGET_RESIZED': {
      await loadLocale();
      await initCurrency(getLocale());
      props.renderWidget(<PortfolioWidget summary={await cachedSummary()} />);
      await runDailyNow(); // refreshes the cache and re-renders through requestWidgetUpdate
      break;
    }
    default:
      break;
  }
}
