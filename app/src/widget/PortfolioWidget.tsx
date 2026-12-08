import { FlexWidget, TextWidget } from 'react-native-android-widget'
import { formatPct, formatUsd } from '../lib/format'
import { t } from '../lib/i18n'
import type { PortfolioSummary } from '../lib/portfolio'
import { colors } from '../ui/theme'

export const WIDGET_NAME = 'Portfolio'

/** Font files registered with the widget plugin in app.json; the family name is the file name. */
const F = { word: 'Archivo_700Bold', label: 'Archivo_500Medium', mono: 'JetBrainsMono_500Medium', monoBold: 'JetBrainsMono_700Bold' }

const changeColor = (n: number | null) =>
  n === null ? colors.textSubtle : n >= 0 ? colors.success : colors.danger

/** Home-screen widget: a Salvio slip with today's total (or the watchlist), the top 3 and a one-tap "Scan token". */
export function PortfolioWidget({ summary }: { summary: PortfolioSummary | null }) {
  const wallet = summary?.source === 'wallet'
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: 'salvio://wallet' }}
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: colors.surface,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border,
        paddingHorizontal: 16,
        paddingVertical: 12,
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <FlexWidget style={{ flexDirection: 'column', width: 'match_parent' }}>
        <FlexWidget
          style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: 'match_parent' }}
        >
          <TextWidget
            text={(wallet ? 'Salvio' : `Salvio · ${t('watchlist.title')}`).toUpperCase()}
            style={{ fontSize: 11, fontFamily: F.label, color: colors.textSubtle, letterSpacing: 0.12 }}
          />
          {summary?.totalUsd != null && (
            <TextWidget
              text={`${formatUsd(summary.totalUsd)}  ${formatPct(summary.change24hPct)}`}
              style={{ fontSize: 13, fontFamily: F.monoBold, color: changeColor(summary.change24hPct) }}
            />
          )}
        </FlexWidget>
        {/* the slip's perforation */}
        <FlexWidget style={{ height: 1, width: 'match_parent', backgroundColor: colors.border, marginTop: 8 }} />
      </FlexWidget>

      <FlexWidget style={{ flexDirection: 'column', width: 'match_parent' }}>
        {(summary?.top ?? []).map((line) => (
          <FlexWidget
            key={line.symbol}
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              width: 'match_parent',
              paddingVertical: 3,
            }}
          >
            <TextWidget text={line.symbol} style={{ fontSize: 15, fontFamily: F.word, color: colors.text }} />
            <FlexWidget style={{ flexDirection: 'row', alignItems: 'center' }}>
              {line.usd != null && (
                <TextWidget
                  text={formatUsd(line.usd)}
                  style={{ fontSize: 13, fontFamily: F.mono, color: colors.textMuted, marginRight: 12 }}
                />
              )}
              <TextWidget
                text={formatPct(line.change24hPct)}
                style={{ fontSize: 13, fontFamily: F.monoBold, color: changeColor(line.change24hPct) }}
              />
            </FlexWidget>
          </FlexWidget>
        ))}
        {!summary && (
          <TextWidget text={t('common.loading')} style={{ fontSize: 14, fontFamily: F.label, color: colors.textSubtle }} />
        )}
      </FlexWidget>

      <FlexWidget
        style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: 'match_parent' }}
      >
        <TextWidget
          text={t('attribution.coingecko')}
          style={{ fontSize: 10, fontFamily: F.label, color: colors.textSubtle }}
        />
        <FlexWidget
          clickAction="OPEN_URI"
          clickActionData={{ uri: 'salvio://scan' }}
          style={{ backgroundColor: colors.primary, borderRadius: 6, paddingHorizontal: 14, paddingVertical: 7 }}
        >
          <TextWidget text={t('widget.scan')} style={{ fontSize: 13, fontFamily: F.word, color: colors.onPrimary }} />
        </FlexWidget>
      </FlexWidget>
    </FlexWidget>
  )
}
