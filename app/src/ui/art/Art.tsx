import { createContext, type ReactNode, useContext } from 'react'
import { StyleSheet, View } from 'react-native'
import Svg, { Circle, Ellipse, G, Path, Rect, Text as SvgText } from 'react-native-svg'
import { colors, family, radius } from '../theme'
import type { ArtName } from './names'

/*
 * Lesson drawings in one style: "offset print" (risograph look).
 * Every drawing is printed twice:
 *   1. a color pass, shifted down-right, with flat fills in the print colors;
 *   2. an ink pass on top: forest-green outlines at one weight (3, round caps), no fills.
 * The misregistration between the two passes is the style. Shapes declare a `tint` once and
 * both passes read it, so a drawing can't drift into another style.
 * Labels are numbers or tickers only (no words), so drawings work in every language.
 */

type Tint = 'green' | 'violet' | 'red' | 'amber' | 'mint'
const TINT: Record<Tint, string> = {
  green: colors.printGreen,
  violet: colors.printViolet,
  red: '#FF6B5B',
  amber: '#FFC44D',
  mint: '#BFF2DA',
}
const INK = colors.primary
const W = 3
const OFFSET = { x: 5, y: 4 }

const Pass = createContext<'color' | 'ink'>('ink')

type Common = { tint?: Tint; solid?: boolean; dash?: string }

function useProps({ tint, solid, dash }: Common, open = false) {
  const pass = useContext(Pass)
  if (pass === 'color') {
    if (!tint) return null
    return open
      ? {
          fill: 'none',
          stroke: TINT[tint],
          strokeWidth: 9,
          strokeLinecap: 'round' as const,
          strokeLinejoin: 'round' as const,
        }
      : { fill: TINT[tint], stroke: 'none' }
  }
  return {
    fill: solid ? INK : 'none',
    stroke: INK,
    strokeWidth: W,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    strokeDasharray: dash,
  }
}

function R(p: Common & { x: number; y: number; w: number; h: number; r?: number }) {
  const s = useProps(p)
  return s && <Rect x={p.x} y={p.y} width={p.w} height={p.h} rx={p.r ?? 4} {...s} />
}
function C(p: Common & { x: number; y: number; r: number }) {
  const s = useProps(p)
  return s && <Circle cx={p.x} cy={p.y} r={p.r} {...s} />
}
function E(p: Common & { x: number; y: number; rx: number; ry: number }) {
  const s = useProps(p)
  return s && <Ellipse cx={p.x} cy={p.y} rx={p.rx} ry={p.ry} {...s} />
}
/** A path: closed shapes fill with their tint; `open` lines get a thick tinted stroke in the color pass. */
function P(p: Common & { d: string; open?: boolean }) {
  const s = useProps(p, p.open)
  return s && <Path d={p.d} {...s} />
}
/** Ink-only label, in the app's figures font. */
function T({
  x,
  y,
  children,
  size = 13,
  anchor = 'middle',
}: {
  x: number
  y: number
  children: string
  size?: number
  anchor?: 'start' | 'middle' | 'end'
}) {
  if (useContext(Pass) === 'color') return null
  return (
    <SvgText x={x} y={y} fontSize={size} fontFamily={family.monoBold} fill={INK} textAnchor={anchor}>
      {children}
    </SvgText>
  )
}

/* ---------- shared props ---------- */

const coin = (x: number, y: number, r: number, label = '', tint: Tint = 'green') => (
  <G>
    <C x={x} y={y} r={r} tint={tint} />
    <C x={x} y={y} r={r - 7} />
    {label ? (
      <T x={x} y={y + (r > 20 ? 5 : 4)} size={r > 20 ? 13 : 10}>
        {label}
      </T>
    ) : null}
  </G>
)

function arrow(x1: number, y1: number, x2: number, y2: number) {
  const a = Math.atan2(y2 - y1, x2 - x1)
  const h = 11
  const p = (da: number) => `${x2 - h * Math.cos(a + da)},${y2 - h * Math.sin(a + da)}`
  return <P d={`M${x1},${y1} L${x2},${y2} M${p(0.55)} L${x2},${y2} L${p(-0.55)}`} />
}

const check = (x: number, y: number, tint: Tint = 'green') => (
  <P open tint={tint} d={`M${x - 10},${y} L${x - 3},${y + 7} L${x + 11},${y - 8}`} />
)
const cross = (x: number, y: number, tint: Tint = 'red') => (
  <P open tint={tint} d={`M${x - 8},${y - 8} L${x + 8},${y + 8} M${x + 8},${y - 8} L${x - 8},${y + 8}`} />
)

function phone(x: number, y: number, w: number, h: number, tint: Tint = 'violet') {
  return (
    <G>
      <R x={x} y={y} w={w} h={h} r={12} tint={tint} />
      <R x={x + 7} y={y + 12} w={w - 14} h={h - 28} r={4} />
      <P d={`M${x + w / 2 - 7},${y + h - 8} H${x + w / 2 + 7}`} />
    </G>
  )
}

/** A receipt slip with a torn bottom edge. */
function slip(x: number, y: number, w: number, h: number, tint?: Tint) {
  const teeth = Math.max(3, Math.round(w / 14))
  const step = w / teeth
  let d = `M${x},${y} H${x + w} V${y + h}`
  for (let i = teeth; i > 0; i--) d += ` L${x + (i - 0.5) * step},${y + h - 7} L${x + (i - 1) * step},${y + h}`
  return <P tint={tint} d={`${d} Z`} />
}

const lines = (x: number, y: number, w: number, n: number, gap = 13) => (
  <G>
    {Array.from({ length: n }, (_, i) => (
      <P key={i} d={`M${x},${y + i * gap} H${x + w * (i % 2 ? 0.65 : 1)}`} />
    ))}
  </G>
)

function key(x: number, y: number, tint: Tint = 'violet') {
  return (
    <G>
      <C x={x} y={y} r={17} tint={tint} />
      <C x={x} y={y} r={5} />
      <P d={`M${x + 17},${y} H${x + 74} M${x + 60},${y} V${y + 12} M${x + 70},${y} V${y + 9}`} />
    </G>
  )
}

function padlock(x: number, y: number, tint: Tint = 'violet') {
  return (
    <G>
      <P d={`M${x + 11},${y + 26} V${y + 14} a17,17 0 0 1 34,0 V${y + 26}`} />
      <R x={x} y={y + 26} w={56} h={42} r={6} tint={tint} />
      <C x={x + 28} y={y + 44} r={5} solid />
      <P d={`M${x + 28},${y + 48} V${y + 57}`} />
    </G>
  )
}

function stamp(x: number, y: number, tint: Tint, mark: ReactNode) {
  return (
    <G>
      <C x={x} y={y} r={30} tint={tint} />
      <C x={x} y={y} r={30} />
      <C x={x} y={y} r={23} dash="3 5" />
      {mark}
    </G>
  )
}

/* ---------- scenes (240 x 150) ---------- */

const SCENES: Record<ArtName, () => ReactNode> = {
  keys: () => (
    <G>
      <R x={40} y={52} w={130} h={80} r={14} tint="green" />
      <P d="M40,74 H150 a10,10 0 0 1 10,10 V98 a10,10 0 0 1 -10,10 H40" />
      <C x={146} y={91} r={5} solid />
      {key(150, 34)}
    </G>
  ),
  address: () => (
    <G>
      <R x={22} y={46} w={92} h={62} tint="green" />
      <P d="M22,46 L68,80 L114,46" />
      <T x={68} y={132} size={12}>
        7xKX…9fQa
      </T>
      {check(68, 26)}
      {padlock(150, 30)}
      <T x={178} y={132} size={14}>
        ••••••
      </T>
      {cross(178, 14)}
    </G>
  ),
  price: () => (
    <G>
      {coin(60, 76, 34, 'SOL')}
      <P tint="violet" d="M126,46 H214 a6,6 0 0 1 6,6 V100 a6,6 0 0 1 -6,6 H126 L104,76 Z" />
      <C x={124} y={76} r={5} />
      <T x={172} y={84} size={22}>
        $
      </T>
    </G>
  ),
  longtail: () => (
    <G>
      {[86, 64, 46, 34, 26, 20, 16, 12, 10, 8, 7, 6].map((h, i) => (
        <R
          key={i}
          x={22 + i * 17}
          y={132 - h}
          w={11}
          h={h}
          r={2}
          tint={i === 0 ? 'violet' : i === 6 ? 'green' : undefined}
        />
      ))}
      <T x={130} y={104} size={11}>
        BONK
      </T>
      {arrow(110, 28, 220, 28)}
      <T x={166} y={52} size={12}>
        1000+
      </T>
    </G>
  ),
  swing: () => (
    <G>
      <P open tint="green" d="M18,96 L50,58 L76,104 L108,36 L134,110 L162,50 L190,98 L222,66" />
      <P open tint="red" d="M108,36 L134,110" />
      <T x={108} y={24} size={13}>
        +30%
      </T>
      <T x={150} y={136} size={13}>
        −30%
      </T>
    </G>
  ),
  timemachine: () => (
    <G>
      <P d="M96,20 H156 M96,130 H156" />
      <P
        tint="green"
        d="M104,20 C104,62 148,62 148,75 C148,88 104,88 104,130 H148 C148,88 104,88 104,75 C104,62 148,62 148,20 Z"
      />
      <P tint="violet" d="M112,124 L126,104 L140,124 Z" />
      {coin(50, 50, 28, '$100', 'violet')}
      {arrow(176, 75, 222, 75)}
      <T x={199} y={100} size={14}>
        ?
      </T>
    </G>
  ),
  sources: () => (
    <G>
      <R x={16} y={16} w={58} h={28} tint="violet" />
      <T x={45} y={35} size={11}>
        1.02
      </T>
      <R x={16} y={61} w={58} h={28} tint="mint" />
      <T x={45} y={80} size={11}>
        0.99
      </T>
      <R x={16} y={106} w={58} h={28} tint="amber" />
      <T x={45} y={125} size={11}>
        1.00
      </T>
      {arrow(80, 30, 148, 66)}
      {arrow(80, 75, 148, 75)}
      {arrow(80, 120, 148, 84)}
      {coin(190, 75, 34, '$1.00')}
    </G>
  ),
  onchain: () => (
    <G>
      <R x={14} y={92} w={36} h={36} r={6} tint="green" />
      <R x={68} y={92} w={36} h={36} r={6} tint="green" />
      <R x={122} y={92} w={36} h={36} r={6} tint="green" />
      <P d="M50,110 H68 M104,110 H122" />
      <C x={176} y={58} r={34} tint="violet" />
      <P d="M200,82 L226,110" />
      <P d="M160,70 V58 M170,70 V46 M180,70 V52 M190,70 V40" />
      {check(86, 70)}
    </G>
  ),
  everywhere: () => (
    <G>
      {phone(84, 8, 72, 134, 'green')}
      <C x={104} y={38} r={6} tint="red" />
      <C x={120} y={38} r={6} tint="amber" />
      <C x={136} y={38} r={6} tint="green" />
      <P open tint="violet" d="M98,96 L108,82 L118,90 L130,66 L142,76" />
      <P d="M98,112 H142 M98,122 H128" />
      {coin(38, 46, 18, '', 'violet')}
      {arrow(58, 54, 84, 64)}
      {coin(204, 104, 18, '', 'mint')}
      {arrow(184, 100, 158, 92)}
    </G>
  ),
  qr: () => (
    <G>
      {phone(136, 12, 76, 126)}
      {[0, 1, 4, 5, 6, 8, 10, 12, 13, 15, 18, 19, 20, 21, 24].map((i) => (
        <R key={i} x={150 + (i % 5) * 10} y={46 + Math.floor(i / 5) * 10} w={9} h={9} r={1} solid />
      ))}
      {coin(52, 75, 26, 'SOL')}
      {arrow(86, 75, 126, 75)}
    </G>
  ),
  fee: () => (
    <G>
      {slip(54, 14, 132, 118, 'mint')}
      {lines(70, 36, 100, 3)}
      <P d="M70,80 H170" dash="5 6" />
      <T x={170} y={104} size={13} anchor="end">
        0.000005
      </T>
      {coin(206, 112, 14, '', 'violet')}
    </G>
  ),
  account: () => (
    <G>
      <R x={64} y={52} w={112} h={84} r={8} tint="green" />
      <R x={80} y={76} w={80} h={40} r={6} />
      <P d="M106,96 H134" />
      <P d="M98,52 H142" />
      {coin(120, 22, 15, '', 'violet')}
      <T x={216} y={74} size={12} anchor="end">
        ≈0.002
      </T>
    </G>
  ),
  trap: () => (
    <G>
      <R x={34} y={96} w={172} h={28} r={4} tint="mint" />
      <P open tint="red" d="M64,96 V62 H176 V96" />
      <C x={64} y={96} r={6} solid />
      <C x={176} y={96} r={6} solid />
      {coin(120, 78, 16, '', 'green')}
      <T x={120} y={42} size={15}>
        x100!
      </T>
    </G>
  ),
  magnifier: () => (
    <G>
      {slip(28, 14, 120, 120, 'mint')}
      {check(54, 40)}
      <P d="M74,40 H128" />
      {cross(54, 70)}
      <P d="M74,70 H120" />
      {check(54, 100)}
      <P d="M74,100 H128" />
      <C x={170} y={68} r={32} tint="violet" />
      <P d="M193,91 L218,118" />
    </G>
  ),
  light: () => (
    <G>
      <R x={40} y={14} w={56} h={124} r={16} />
      <C x={68} y={40} r={13} />
      <C x={68} y={76} r={13} />
      <C x={68} y={112} r={13} tint="green" />
      <P open tint="violet" d="M124,118 L152,88 L174,100 L210,52" />
      {arrow(196, 64, 210, 52)}
      {cross(178, 76)}
    </G>
  ),
  quiz: () => (
    <G>
      {slip(54, 14, 132, 118, 'mint')}
      <T x={120} y={80} size={52}>
        ?
      </T>
      <C x={94} y={108} r={8} tint="red" />
      <C x={120} y={108} r={8} tint="amber" />
      <C x={146} y={108} r={8} tint="green" />
    </G>
  ),
  send: () => (
    <G>
      {coin(44, 60, 24, 'SOL')}
      {arrow(76, 60, 140, 60)}
      {phone(152, 16, 62, 104)}
      <P d="M92,118 a15,15 0 1 1 15,15" />
      <P d="M86,111 L92,120 L101,113" />
      <P open tint="red" d="M80,138 L118,100" />
    </G>
  ),
  poison: () => (
    <G>
      <R x={20} y={22} w={170} h={40} r={6} tint="green" />
      <T x={105} y={47} size={13}>
        7xKX 8d2a…9fQa
      </T>
      {check(212, 40)}
      <R x={20} y={86} w={170} h={40} r={6} tint="red" />
      <T x={105} y={111} size={13}>
        7xKX f0c1…9fQa
      </T>
      {cross(212, 104)}
    </G>
  ),
  swap: () => (
    <G>
      {coin(60, 78, 32, 'SOL')}
      {coin(180, 78, 32, 'USDC', 'violet')}
      <P d="M86,48 C106,22 134,22 154,48" />
      <P d="M142,46 L154,48 L156,36" />
      <P d="M154,108 C134,134 106,134 86,108" />
      <P d="M98,110 L86,108 L84,120" />
    </G>
  ),
  dexes: () => (
    <G>
      {[32, 75, 118].map((y, i) => (
        <G key={y}>
          <R x={18} y={y - 14} w={56} h={28} r={14} tint={i === 1 ? 'green' : undefined} />
          <T x={46} y={y + 5} size={12}>
            {['A', 'B', 'C'][i]}
          </T>
          <P open={i === 1} tint={i === 1 ? 'green' : undefined} d={`M74,${y} C118,${y} 130,75 170,75`} />
        </G>
      ))}
      {coin(196, 75, 26, 'USDC', 'violet')}
    </G>
  ),
  slippage: () => (
    <G>
      <P d="M44,126 A76,76 0 0 1 196,126" />
      <P open tint="amber" d="M160,66 A76,76 0 0 1 196,126" />
      {[0, 1, 2, 3, 4].map((i) => {
        const a = Math.PI - (i * Math.PI) / 4
        return (
          <P
            key={i}
            d={`M${120 + 64 * Math.cos(a)},${126 - 64 * Math.sin(a)} L${120 + 76 * Math.cos(a)},${126 - 76 * Math.sin(a)}`}
          />
        )
      })}
      <P d="M120,126 L162,82" />
      <C x={120} y={126} r={7} solid />
      <T x={206} y={146} size={13} anchor="end">
        &gt;1%
      </T>
    </G>
  ),
  stable: () => (
    <G>
      <P open tint="violet" d="M14,104 L44,62 L72,112 L102,54 L130,106 L158,70 L186,116 L226,58" />
      <P open tint="green" d="M14,86 H226" />
      {coin(120, 62, 22, '$1', 'mint')}
    </G>
  ),
  world: () => (
    <G>
      <C x={66} y={78} r={50} tint="green" />
      <P d="M16,78 H116 M66,28 C40,52 40,104 66,128 M66,28 C92,52 92,104 66,128" />
      <P d="M110,42 C150,8 190,20 200,52" dash="6 7" />
      {phone(178, 62, 46, 74)}
      {coin(150, 24, 12, '', 'violet')}
    </G>
  ),
  seeker: () => (
    <G>
      {phone(80, 8, 80, 136, 'green')}
      {coin(120, 74, 28, 'SKR', 'violet')}
      <P d="M54,44 L64,52 M186,44 L176,52 M50,96 L62,94 M190,96 L178,94" />
    </G>
  ),
  stake: () => (
    <G>
      {[0, 1, 2].map((i) => (
        <E key={i} x={72} y={118 - i * 20} rx={40} ry={12} tint="violet" />
      ))}
      <T x={72} y={83} size={12}>
        SKR
      </T>
      <P tint="green" d="M170,18 L210,32 V70 C210,98 190,116 170,126 C150,116 130,98 130,70 V32 Z" />
      {check(170, 72)}
      {arrow(116, 92, 128, 84)}
    </G>
  ),
  fake: () => (
    <G>
      {coin(66, 80, 34, 'SKR', 'green')}
      {check(66, 26)}
      {coin(174, 80, 34, 'SKR', 'red')}
      {cross(174, 26)}
    </G>
  ),
  onb_learn: () => (
    <G>
      {phone(82, 8, 76, 136)}
      <R x={96} y={30} w={48} h={9} r={4} />
      <R x={96} y={30} w={30} h={9} r={4} tint="green" />
      {check(110, 62)}
      <P d="M124,62 H144" />
      {check(110, 88)}
      <P d="M124,88 H144" />
      <P d="M104,114 H144" dash="4 5" />
      {coin(42, 56, 22, 'SOL')}
      <R x={14} y={92} w={58} h={22} r={4} dash="5 4" />
      <T x={43} y={108} size={10}>
        $0
      </T>
      <T x={200} y={74} size={15}>
        2 min
      </T>
    </G>
  ),
  onb_light: () => (
    <G>
      <G rotation={-10} origin="48, 76">
        {stamp(48, 76, 'red', <P d="M40,68 L56,84 M56,68 L40,84" />)}
      </G>
      <G rotation={6} origin="120, 76">
        {stamp(120, 76, 'amber', <P d="M120,62 V80 M120,90 V91" />)}
      </G>
      <G rotation={-6} origin="192, 76">
        {stamp(192, 76, 'green', <P d="M181,76 L188,83 L203,68" />)}
      </G>
    </G>
  ),
  onb_real: () => (
    <G>
      {slip(14, 18, 96, 112, 'mint')}
      <R x={24} y={30} w={76} h={20} r={3} dash="5 4" />
      <T x={62} y={45} size={10}>
        $0
      </T>
      {lines(30, 70, 62, 3)}
      {arrow(118, 74, 134, 74)}
      {slip(142, 18, 84, 112, 'violet')}
      <R x={142} y={18} w={84} h={20} r={0} solid />
      {padlock(156, 50, 'green')}
    </G>
  ),
}

/** A lesson drawing printed on its paper slip: the color pass first, then the ink pass on top. */
export function Art({ name }: { name: ArtName }) {
  const scene = SCENES[name]
  return (
    <View style={styles.frame} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg viewBox="0 0 240 150" width="100%" height="100%">
        <Pass.Provider value="color">
          <G transform={`translate(${OFFSET.x}, ${OFFSET.y})`}>{scene()}</G>
        </Pass.Provider>
        <Pass.Provider value="ink">{scene()}</Pass.Provider>
      </Svg>
    </View>
  )
}

const styles = StyleSheet.create({
  frame: {
    aspectRatio: 240 / 150,
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 10,
  },
})
