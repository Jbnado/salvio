import { FlexWidget, TextWidget } from 'react-native-android-widget'
import type { FoundToken } from '../lib/api'
import { formatPct, formatUsd } from '../lib/format'
import { t } from '../lib/i18n'
import { colors } from '../ui/theme'
import { changeColor, slip, WF } from './style'

export const GAINERS_WIDGET_NAME = 'Gainers'

/**
 * The five biggest 24h risers among Solana's busiest tokens (CoinGecko onchain data). Each row opens the token's risk
 * report: the widget shows what is moving, the app says whether it is a trap.
 */
export function GainersWidget({ tokens }: { tokens: FoundToken[] | null }) {
  return (
    <FlexWidget clickAction="OPEN_URI" clickActionData={{ uri: 'salvio://scan' }} style={slip}>
      <FlexWidget style={{ flexDirection: 'column', width: 'match_parent' }}>
        <TextWidget
          text={t('widget.gainers.title').toUpperCase()}
          style={{ fontSize: 11, fontFamily: WF.label, color: colors.textSubtle, letterSpacing: 0.12 }}
        />
        <FlexWidget style={{ height: 1, width: 'match_parent', backgroundColor: colors.border, marginTop: 8 }} />
      </FlexWidget>

      <FlexWidget style={{ flexDirection: 'column', width: 'match_parent' }}>
        {(tokens ?? []).map((tk, i) => (
          <FlexWidget
            key={tk.address}
            clickAction="OPEN_URI"
            clickActionData={{ uri: `salvio://scan?address=${tk.address}` }}
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              width: 'match_parent',
              paddingVertical: 4,
            }}
          >
            <FlexWidget style={{ flexDirection: 'row', alignItems: 'center' }}>
              <TextWidget
                text={`${i + 1}`}
                style={{ fontSize: 12, fontFamily: WF.mono, color: colors.textSubtle, marginRight: 10 }}
              />
              <TextWidget text={tk.symbol} style={{ fontSize: 15, fontFamily: WF.word, color: colors.text }} />
            </FlexWidget>
            <FlexWidget style={{ flexDirection: 'row', alignItems: 'center' }}>
              {tk.priceUsd != null && (
                <TextWidget
                  text={formatUsd(tk.priceUsd)}
                  style={{ fontSize: 13, fontFamily: WF.mono, color: colors.textMuted, marginRight: 12 }}
                />
              )}
              <TextWidget
                text={formatPct(tk.change24hPct)}
                style={{ fontSize: 13, fontFamily: WF.monoBold, color: changeColor(tk.change24hPct) }}
              />
            </FlexWidget>
          </FlexWidget>
        ))}
        {tokens === null && (
          <TextWidget
            text={t('common.loading')}
            style={{ fontSize: 14, fontFamily: WF.label, color: colors.textSubtle }}
          />
        )}
        {tokens?.length === 0 && (
          <TextWidget
            text={t('widget.gainers.empty')}
            style={{ fontSize: 14, fontFamily: WF.label, color: colors.textSubtle }}
          />
        )}
      </FlexWidget>

      <FlexWidget style={{ flexDirection: 'column', width: 'match_parent' }}>
        <TextWidget
          text={t('widget.gainers.note')}
          style={{ fontSize: 11, fontFamily: WF.label, color: colors.textMuted }}
        />
        <TextWidget
          text={t('attribution.coingecko')}
          style={{ fontSize: 10, fontFamily: WF.label, color: colors.textSubtle, marginTop: 2 }}
        />
      </FlexWidget>
    </FlexWidget>
  )
}
