import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg'
import { getChart, type ChartRange } from '../lib/api'
import { chartShape } from '../lib/chart'
import { chartSinceLaunch } from '../lib/discover'
import { formatPct } from '../lib/format'
import { t } from '../lib/i18n'
import { Body, Card, Chip, Small } from '../ui/kit'
import { colors, family, space } from '../ui/theme'
import { useMoney } from '../state/currency'

const RANGES: ChartRange[] = ['1d', '7d', '30d', '1y']
const HEIGHT = 140

/** Price of the token's deepest pool over time (GeckoTerminal OHLCV via CoinGecko). */
export function PriceChart({ address }: { address: string }) {
  const { formatUsd } = useMoney()
  const [range, setRange] = useState<ChartRange>('7d')
  const [width, setWidth] = useState(0)
  const q = useQuery({
    queryKey: ['chart', address, range],
    queryFn: () => getChart(address, range),
    staleTime: 300_000,
  })
  const shape = width > 0 && q.data ? chartShape(q.data.points, width, HEIGHT) : null
  // A token younger than the range has no price before launch: the change runs from launch, so say so.
  const span = q.data && chartSinceLaunch(q.data.createdAt, range) ? t('chart.sinceLaunch') : t(`chart.range.${range}`)
  const ink = shape ? (shape.up ? colors.success : colors.danger) : colors.primary

  return (
    <Card>
      <View style={styles.head}>
        <Body style={styles.title}>{t('chart.title')}</Body>
        {shape && (
          <View style={styles.now}>
            <Text style={styles.price}>{formatUsd(shape.last)}</Text>
            <Text style={[styles.change, { color: ink }]}>
              {formatPct(shape.changePct)} · {span}
            </Text>
          </View>
        )}
      </View>
      <View style={styles.plot} onLayout={(e) => setWidth(Math.floor(e.nativeEvent.layout.width))}>
        {q.isLoading && <ActivityIndicator color={colors.primary} />}
        {!q.isLoading && !shape && <Small>{t('chart.unavailable')}</Small>}
        {shape && (
          <Svg
            width={width}
            height={HEIGHT}
            accessibilityLabel={t('chart.a11y', { change: formatPct(shape.changePct) })}
          >
            <Defs>
              <LinearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={ink} stopOpacity={0.22} />
                <Stop offset="1" stopColor={ink} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Path d={shape.area} fill="url(#fill)" />
            <Path
              d={shape.line}
              stroke={ink}
              strokeWidth={2.25}
              fill="none"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </Svg>
        )}
      </View>
      {shape && (
        <View style={styles.scale}>
          <Text style={styles.scaleText}>{t('chart.low', { usd: formatUsd(shape.min) })}</Text>
          <Text style={styles.scaleText}>{t('chart.high', { usd: formatUsd(shape.max) })}</Text>
        </View>
      )}
      <View style={styles.ranges}>
        {RANGES.map((r) => (
          <Chip key={r} label={t(`chart.range.${r}`)} selected={r === range} onPress={() => setRange(r)} />
        ))}
      </View>
    </Card>
  )
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: space.md },
  title: { fontWeight: '700' },
  now: { alignItems: 'flex-end' },
  price: { fontFamily: family.monoBold, fontSize: 18, color: colors.text },
  change: { fontFamily: family.mono, fontSize: 12 },
  plot: { height: HEIGHT, justifyContent: 'center', alignItems: 'center', marginVertical: space.sm },
  scale: { flexDirection: 'row', justifyContent: 'space-between' },
  scaleText: { fontFamily: family.mono, fontSize: 11, color: colors.textSubtle },
  ranges: { flexDirection: 'row', gap: space.sm, justifyContent: 'space-between' },
})
