import { FlexWidget, TextWidget } from 'react-native-android-widget'
import { formatPct, formatUsd } from '../lib/format'
import { t } from '../lib/i18n'
import type { PortfolioSummary } from '../lib/portfolio'

export const WIDGET_NAME = 'Portfolio'

const C = {
  bg: '#FFFFFF',
  text: '#111827',
  muted: '#6B7280',
  up: '#1F9D55',
  down: '#D64545',
  primary: '#4F46E5',
} as const
const changeColor = (n: number | null) => ((n ?? 0) >= 0 ? C.up : C.down)

/** Home-screen widget: today's total (or watchlist), top 3 and a one-tap "Scan token". */
export function PortfolioWidget({ summary }: { summary: PortfolioSummary | null }) {
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: 'salvio://wallet' }}
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: C.bg,
        borderRadius: 20,
        padding: 12,
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <FlexWidget style={{ flexDirection: 'row', justifyContent: 'space-between', width: 'match_parent' }}>
        <TextWidget
          text={summary?.source === 'wallet' ? 'Salvio' : t('watchlist.title')}
          style={{ fontSize: 14, color: C.muted, fontWeight: '700' }}
        />
        {summary?.totalUsd != null && (
          <TextWidget
            text={`${formatUsd(summary.totalUsd)}  ${formatPct(summary.change24hPct)}`}
            style={{ fontSize: 14, color: changeColor(summary.change24hPct), fontWeight: '700' }}
          />
        )}
      </FlexWidget>

      {(summary?.top ?? []).map((line) => (
        <FlexWidget
          key={line.symbol}
          style={{ flexDirection: 'row', justifyContent: 'space-between', width: 'match_parent' }}
        >
          <TextWidget text={line.symbol} style={{ fontSize: 15, color: C.text, fontWeight: '700' }} />
          <TextWidget
            text={formatPct(line.change24hPct)}
            style={{ fontSize: 15, color: changeColor(line.change24hPct) }}
          />
        </FlexWidget>
      ))}
      {!summary && <TextWidget text={t('common.loading')} style={{ fontSize: 14, color: C.muted }} />}

      <FlexWidget
        style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: 'match_parent' }}
      >
        <TextWidget text={t('attribution.coingecko')} style={{ fontSize: 10, color: C.muted }} />
        <FlexWidget
          clickAction="OPEN_URI"
          clickActionData={{ uri: 'salvio://scan' }}
          style={{ backgroundColor: C.primary, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6 }}
        >
          <TextWidget text={t('widget.scan')} style={{ fontSize: 13, color: '#FFFFFF', fontWeight: '700' }} />
        </FlexWidget>
      </FlexWidget>
    </FlexWidget>
  )
}
