import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Polygon, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import { colors, family, radius } from '../theme';
import type { ArtName } from './names';

/*
 * Lesson drawings, one visual language for all of them:
 * - a 240x140 slip of paper with a dashed "counter" line near the bottom, like the rest of the receipt world;
 * - ink line art at one weight (3, round caps), white or soft-blue fills;
 * - at most one meaning color per drawing (success / danger / warning), gold only for coins;
 * - labels in JetBrains Mono, the app's figures font.
 */

const INK = colors.text;
const W = 3;
const line = { stroke: INK, strokeWidth: W, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
const GOLD = colors.realMoneyText;

function label(x: number, y: number, text: string, opts: { size?: number; color?: string; anchor?: 'start' | 'middle' | 'end' } = {}) {
  return (
    <SvgText x={x} y={y} fontSize={opts.size ?? 13} fontFamily={family.monoBold} fill={opts.color ?? INK} textAnchor={opts.anchor ?? 'middle'}>
      {text}
    </SvgText>
  );
}

function coin(x: number, y: number, r: number, text = '', fill: string = GOLD) {
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill={fill} {...line} />
      <Circle cx={x} cy={y} r={r - 6} fill="none" stroke={INK} strokeWidth={1.5} />
      {text ? label(x, y + 4, text, { size: r > 18 ? 12 : 9 }) : null}
    </G>
  );
}

function arrow(x1: number, y1: number, x2: number, y2: number, color: string = INK) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const h = 10;
  const p = (da: number) => `${x2 - h * Math.cos(a + da)},${y2 - h * Math.sin(a + da)}`;
  return (
    <G>
      <Line x1={x1} y1={y1} x2={x2} y2={y2} {...line} stroke={color} />
      <Polyline points={`${p(0.5)} ${x2},${y2} ${p(-0.5)}`} fill="none" {...line} stroke={color} />
    </G>
  );
}

const check = (x: number, y: number, color: string = colors.success) => <Polyline points={`${x - 8},${y} ${x - 2},${y + 6} ${x + 9},${y - 7}`} fill="none" {...line} stroke={color} />;
const cross = (x: number, y: number, color: string = colors.danger) => (
  <G>
    <Line x1={x - 7} y1={y - 7} x2={x + 7} y2={y + 7} {...line} stroke={color} />
    <Line x1={x + 7} y1={y - 7} x2={x - 7} y2={y + 7} {...line} stroke={color} />
  </G>
);

function phone(x: number, y: number, w: number, h: number, screen?: ReactNode) {
  return (
    <G>
      <Rect x={x} y={y} width={w} height={h} rx={8} fill={colors.surface} {...line} />
      <Rect x={x + 6} y={y + 10} width={w - 12} height={h - 22} rx={3} fill={colors.primarySoft} stroke={INK} strokeWidth={1.5} />
      <Line x1={x + w / 2 - 6} y1={y + h - 6} x2={x + w / 2 + 6} y2={y + h - 6} {...line} strokeWidth={2} />
      {screen}
    </G>
  );
}

/** A receipt slip with a torn bottom edge. */
function slip(x: number, y: number, w: number, h: number, fill: string = colors.surface) {
  const teeth = Math.max(3, Math.round(w / 12));
  const step = w / teeth;
  let d = `M${x},${y} H${x + w} V${y + h}`;
  for (let i = teeth; i > 0; i--) d += ` L${x + (i - 0.5) * step},${y + h - 6} L${x + (i - 1) * step},${y + h}`;
  return <Path d={`${d} Z`} fill={fill} {...line} />;
}

const rows = (x: number, y: number, w: number, n: number, gap = 12) =>
  Array.from({ length: n }, (_, i) => <Line key={i} x1={x} y1={y + i * gap} x2={x + w * (i % 2 ? 0.7 : 1)} y2={y + i * gap} {...line} strokeWidth={2} />);

function key(x: number, y: number) {
  return (
    <G>
      <Circle cx={x} cy={y} r={13} fill={GOLD} {...line} />
      <Circle cx={x} cy={y} r={4} fill={colors.surface} {...line} strokeWidth={2} />
      <Path d={`M${x + 13},${y} H${x + 62} M${x + 50},${y} V${y + 10} M${x + 58},${y} V${y + 8}`} fill="none" {...line} />
    </G>
  );
}

function padlock(x: number, y: number, fill: string = colors.surface) {
  return (
    <G>
      <Path d={`M${x + 8},${y + 22} V${y + 12} a14,14 0 0 1 28,0 V${y + 22}`} fill="none" {...line} />
      <Rect x={x} y={y + 22} width={44} height={34} rx={4} fill={fill} {...line} />
      <Circle cx={x + 22} cy={y + 36} r={4} fill={INK} />
      <Line x1={x + 22} y1={y + 38} x2={x + 22} y2={y + 46} {...line} />
    </G>
  );
}

const SCENES: Record<ArtName, () => ReactNode> = {
  keys: () => (
    <G>
      <Path d="M55,48 H165 a6,6 0 0 1 6,6 V112 a6,6 0 0 1 -6,6 H55 a6,6 0 0 1 -6,-6 V54 a6,6 0 0 1 6,-6 Z" fill={colors.primarySoft} {...line} />
      <Path d="M49,62 H150 a8,8 0 0 1 8,8 V82 a8,8 0 0 1 -8,8 H49" fill={colors.surface} {...line} />
      <Circle cx={145} cy={76} r={4} fill={INK} />
      <Path d="M60,48 L120,28 L130,48" fill={colors.surface} {...line} />
      {key(170, 34)}
    </G>
  ),
  address: () => (
    <G>
      <Rect x={30} y={44} width={78} height={54} rx={3} fill={colors.surface} {...line} />
      <Polyline points="30,44 69,74 108,44" fill="none" {...line} />
      {label(69, 118, '7xKX…9fQa', { size: 11 })}
      {check(69, 28)}
      {padlock(152, 36, colors.primarySoft)}
      {label(174, 118, '••••••', { size: 13 })}
      {cross(174, 24)}
    </G>
  ),
  price: () => (
    <G>
      {coin(72, 74, 30, 'SOL')}
      <Path d="M118,50 H196 a4,4 0 0 1 4,4 V94 a4,4 0 0 1 -4,4 H118 L100,74 Z" fill={colors.surface} {...line} />
      <Circle cx={116} cy={74} r={4} fill="none" {...line} strokeWidth={2} />
      {label(158, 81, '$ 0.00', { size: 16 })}
      {arrow(150, 40, 166, 26, colors.success)}
      {arrow(176, 26, 192, 40, colors.danger)}
    </G>
  ),
  longtail: () => (
    <G>
      {[78, 60, 44, 32, 24, 18, 14, 11, 9, 7, 6, 5, 4, 4].map((h, i) => (
        <Rect key={i} x={30 + i * 13} y={118 - h} width={9} height={h} fill={i === 6 ? colors.primary : colors.surface} {...line} strokeWidth={2} />
      ))}
      {label(108, 92, 'BONK', { size: 11, color: colors.primary })}
      {arrow(120, 30, 210, 30)}
      {label(165, 50, '+ 1000s', { size: 11 })}
    </G>
  ),
  swing: () => (
    <G>
      <Polyline points="24,88 54,60 76,96 104,40 128,104 156,52 184,96 214,70" fill="none" {...line} />
      {arrow(104, 34, 104, 14, colors.success)}
      {label(132, 26, '+30%', { size: 12, color: colors.success })}
      {arrow(128, 110, 128, 128, colors.danger)}
      {label(160, 126, '−30%', { size: 12, color: colors.danger })}
    </G>
  ),
  timemachine: () => (
    <G>
      <Path d="M92,22 H148 M92,118 H148 M98,22 C98,58 142,58 142,70 C142,82 98,82 98,118 M142,22 C142,58 98,58 98,70 C98,82 142,82 142,118" fill="none" {...line} />
      <Path d="M108,108 L120,92 L132,108 Z" fill={GOLD} stroke={INK} strokeWidth={2} />
      {coin(52, 52, 22, '$100')}
      {arrow(176, 70, 214, 70)}
      {label(195, 92, '1y', { size: 13 })}
    </G>
  ),
  qr: () => (
    <G>
      {phone(130, 14, 70, 112)}
      {Array.from({ length: 25 }, (_, i) => {
        const on = [0, 1, 4, 5, 6, 8, 10, 12, 13, 15, 18, 19, 20, 21, 24].includes(i);
        return on ? <Rect key={i} x={143 + (i % 5) * 9} y={44 + Math.floor(i / 5) * 9} width={8} height={8} fill={INK} /> : null;
      })}
      {coin(56, 70, 22, 'SOL')}
      {arrow(84, 70, 122, 70)}
    </G>
  ),
  fee: () => (
    <G>
      {slip(60, 18, 120, 104)}
      {rows(74, 38, 92, 3)}
      <Line x1={74} y1={80} x2={166} y2={80} stroke={INK} strokeWidth={1.5} strokeDasharray="4 4" />
      {label(74, 100, 'fee', { size: 12, anchor: 'start' })}
      {label(166, 100, '0.000005', { size: 12, anchor: 'end' })}
      {coin(200, 104, 11)}
    </G>
  ),
  account: () => (
    <G>
      <Rect x={70} y={46} width={100} height={74} rx={4} fill={colors.primarySoft} {...line} />
      <Rect x={84} y={70} width={72} height={34} rx={3} fill={colors.surface} {...line} />
      <Line x1={108} y1={87} x2={132} y2={87} {...line} />
      <Line x1={100} y1={46} x2={140} y2={46} {...line} strokeWidth={5} />
      {coin(120, 24, 13)}
      {arrow(150, 26, 196, 26)}
      {label(206, 54, '≈0.002', { size: 11, anchor: 'end' })}
    </G>
  ),
  trap: () => (
    <G>
      <Rect x={44} y={92} width={152} height={22} rx={3} fill={colors.surface} {...line} />
      <Path d="M70,92 V64 H170 V92" fill="none" {...line} stroke={colors.danger} />
      <Circle cx={70} cy={92} r={5} fill={INK} />
      <Circle cx={170} cy={92} r={5} fill={INK} />
      {coin(120, 76, 14)}
      <Path d="M120,62 L114,40 M120,62 L126,40" fill="none" {...line} strokeWidth={2} />
      {label(120, 30, 'x100!', { size: 12, color: colors.danger })}
    </G>
  ),
  magnifier: () => (
    <G>
      {slip(40, 16, 110, 108)}
      {[0, 1, 2].map((i) => (
        <G key={i}>
          {i === 1 ? cross(58, 40 + i * 26) : check(58, 40 + i * 26)}
          <Line x1={76} y1={40 + i * 26} x2={132} y2={40 + i * 26} {...line} strokeWidth={2} />
        </G>
      ))}
      <Circle cx={168} cy={66} r={28} fill={colors.primarySoft} fillOpacity={0.6} {...line} />
      <Line x1={188} y1={86} x2={210} y2={110} {...line} strokeWidth={6} />
    </G>
  ),
  light: () => (
    <G>
      <Rect x={50} y={14} width={50} height={112} rx={12} fill={INK} {...line} />
      <Circle cx={75} cy={38} r={11} fill={colors.dangerSoft} />
      <Circle cx={75} cy={70} r={11} fill={colors.warningSoft} />
      <Circle cx={75} cy={102} r={11} fill={colors.success} />
      <Polyline points="130,110 156,84 176,96 206,52" fill="none" {...line} />
      {arrow(196, 60, 206, 50)}
      {cross(178, 76)}
    </G>
  ),
  quiz: () => (
    <G>
      {slip(56, 18, 128, 100, colors.surface)}
      {label(120, 82, '?', { size: 48, color: colors.primary })}
      <Circle cx={96} cy={102} r={6} fill={colors.danger} />
      <Circle cx={120} cy={102} r={6} fill={colors.warning} />
      <Circle cx={144} cy={102} r={6} fill={colors.success} />
    </G>
  ),
  send: () => (
    <G>
      {coin(46, 66, 20, 'SOL')}
      {arrow(72, 66, 140, 66)}
      {phone(150, 22, 54, 88)}
      <Path d="M88,108 a14,14 0 1 1 14,14" fill="none" {...line} />
      <Polyline points="82,102 88,110 96,104" fill="none" {...line} />
      <Line x1={80} y1={124} x2={112} y2={96} {...line} stroke={colors.danger} />
    </G>
  ),
  poison: () => (
    <G>
      <Rect x={28} y={26} width={160} height={34} rx={4} fill={colors.surface} {...line} />
      {label(108, 48, '7xKX 8d2a…9fQa', { size: 12 })}
      {check(206, 42)}
      <Rect x={28} y={78} width={160} height={34} rx={4} fill={colors.dangerSoft} {...line} />
      {label(108, 100, '7xKX f0c1…9fQa', { size: 12 })}
      {cross(206, 94)}
      <Line x1={84} y1={104} x2={136} y2={104} {...line} stroke={colors.danger} strokeWidth={2} />
    </G>
  ),
  swap: () => (
    <G>
      {coin(64, 70, 28, 'SOL')}
      {coin(176, 70, 28, 'USDC', colors.surface)}
      <Path d="M88,48 C108,26 132,26 152,48" fill="none" {...line} />
      <Polyline points="142,46 152,48 152,38" fill="none" {...line} />
      <Path d="M152,92 C132,114 108,114 88,92" fill="none" {...line} />
      <Polyline points="98,94 88,92 88,102" fill="none" {...line} />
    </G>
  ),
  dexes: () => (
    <G>
      {[30, 70, 110].map((y, i) => (
        <G key={y}>
          <Rect x={26} y={y - 12} width={50} height={24} rx={12} fill={colors.surface} {...line} />
          {label(51, y + 4, ['A', 'B', 'C'][i], { size: 12 })}
          <Path d={`M76,${y} C120,${y} 130,70 168,70`} fill="none" {...line} stroke={i === 1 ? colors.primary : INK} strokeWidth={i === 1 ? 5 : W} />
        </G>
      ))}
      {coin(196, 70, 22, 'USDC', colors.surface)}
    </G>
  ),
  slippage: () => (
    <G>
      <Path d="M50,114 A70,70 0 0 1 190,114" fill="none" {...line} />
      <Path d="M150,58 A70,70 0 0 1 190,114" fill="none" stroke={colors.warning} strokeWidth={8} />
      {[0, 1, 2, 3, 4].map((i) => {
        const a = Math.PI - (i * Math.PI) / 4;
        return <Line key={i} x1={120 + 60 * Math.cos(a)} y1={114 - 60 * Math.sin(a)} x2={120 + 70 * Math.cos(a)} y2={114 - 70 * Math.sin(a)} {...line} strokeWidth={2} />;
      })}
      <Line x1={120} y1={114} x2={158} y2={74} {...line} />
      <Circle cx={120} cy={114} r={6} fill={INK} />
      {label(120, 136, '> 1%', { size: 12, color: colors.warning })}
    </G>
  ),
  stable: () => (
    <G>
      <Polyline points="20,96 50,64 76,104 104,56 130,98 156,70 182,110 220,60" fill="none" stroke={colors.border} strokeWidth={W} strokeLinecap="round" strokeLinejoin="round" />
      <Line x1={20} y1={80} x2={220} y2={80} {...line} stroke={colors.success} />
      {coin(120, 58, 20, '$1', colors.surface)}
      {label(214, 72, '$1', { size: 12, color: colors.success, anchor: 'end' })}
    </G>
  ),
  world: () => (
    <G>
      <Circle cx={70} cy={72} r={44} fill={colors.primarySoft} {...line} />
      <Path d="M26,72 H114 M70,28 C46,50 46,94 70,116 M70,28 C94,50 94,94 70,116" fill="none" {...line} strokeWidth={2} />
      <Path d="M112,40 C150,8 186,20 196,50" fill="none" {...line} strokeDasharray="6 6" />
      {phone(176, 58, 42, 66)}
      {coin(150, 26, 12)}
    </G>
  ),
  seeker: () => (
    <G>
      {phone(84, 10, 72, 120)}
      {coin(120, 66, 24, 'SKR')}
      <Path d="M60,40 l6,6 M180,40 l-6,6 M58,92 l8,-2 M182,92 l-8,-2" fill="none" {...line} strokeWidth={2} />
    </G>
  ),
  stake: () => (
    <G>
      {[0, 1, 2].map((i) => (
        <Rect key={i} x={40} y={98 - i * 18} width={70} height={18} rx={9} fill={GOLD} {...line} />
      ))}
      {label(75, 66 - 8, 'SKR', { size: 12 })}
      <Path d="M168,22 L204,34 V68 C204,92 186,108 168,116 C150,108 132,92 132,68 V34 Z" fill={colors.primarySoft} {...line} />
      {check(168, 68, colors.primary)}
      {arrow(114, 82, 128, 76)}
    </G>
  ),
  onb_learn: () => (
    <G>
      {phone(86, 8, 68, 120)}
      <Rect x={98} y={26} width={44} height={6} rx={3} fill={colors.surface} stroke={INK} strokeWidth={1.5} />
      <Rect x={98} y={26} width={26} height={6} rx={3} fill={colors.primary} />
      {[0, 1, 2].map((i) => (
        <G key={i}>
          {check(106, 50 + i * 20, i < 2 ? colors.success : colors.border)}
          <Line x1={118} y1={50 + i * 20} x2={138} y2={50 + i * 20} {...line} strokeWidth={2} />
        </G>
      ))}
      {coin(46, 52, 18, 'SOL')}
      <Rect x={22} y={82} width={50} height={18} rx={3} fill={colors.surface} stroke={colors.practice} strokeWidth={2} strokeDasharray="4 3" />
      {label(47, 95, 'DEVNET', { size: 9, color: colors.practice })}
      {label(194, 60, '2 min', { size: 13 })}
    </G>
  ),
  onb_light: () => (
    <G>
      {[
        { x: 52, c: colors.danger, t: 'RED', r: -10 },
        { x: 120, c: colors.warning, t: 'YEL', r: 6 },
        { x: 188, c: colors.success, t: 'GRN', r: -6 },
      ].map((s) => (
        <G key={s.x} rotation={s.r} origin={`${s.x}, 66`}>
          <Circle cx={s.x} cy={66} r={30} fill={colors.surface} stroke={s.c} strokeWidth={W + 1} />
          <Circle cx={s.x} cy={66} r={23} fill="none" stroke={s.c} strokeWidth={1.5} />
          {s.t === 'RED' ? cross(s.x, 66, s.c) : s.t === 'GRN' ? check(s.x, 66, s.c) : label(s.x, 75, '!', { size: 26, color: s.c })}
        </G>
      ))}
    </G>
  ),
  onb_real: () => (
    <G>
      {slip(22, 22, 92, 96)}
      <Rect x={30} y={32} width={76} height={16} rx={2} fill={colors.surface} stroke={colors.practice} strokeWidth={2} strokeDasharray="4 3" />
      {label(68, 44, 'DEVNET', { size: 10, color: colors.practice })}
      {rows(34, 66, 68, 3)}
      {arrow(122, 70, 136, 70)}
      {slip(144, 22, 80, 96)}
      <Rect x={144} y={22} width={80} height={20} fill={colors.realMoney} {...line} />
      {padlock(162, 52, colors.realMoneySoft)}
      {key(176, 30)}
    </G>
  ),
  fake: () => (
    <G>
      {coin(72, 70, 30, 'SKR')}
      {check(72, 22)}
      {coin(168, 70, 30, 'SKR')}
      <G rotation={-14} origin="168, 70">
        <Rect x={134} y={58} width={68} height={24} rx={3} fill={colors.surface} stroke={colors.danger} strokeWidth={W} />
        {label(168, 75, 'FAKE', { size: 14, color: colors.danger })}
      </G>
    </G>
  ),
};

/** A lesson drawing on its paper slip, with the counter line every drawing stands on. */
export function Art({ name }: { name: ArtName }) {
  return (
    <View style={styles.frame} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg viewBox="0 0 240 140" width="100%" height="100%">
        <Line x1={12} y1={128} x2={228} y2={128} stroke={colors.border} strokeWidth={2} strokeDasharray="6 5" />
        {SCENES[name]()}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    aspectRatio: 240 / 140,
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 8,
  },
});
