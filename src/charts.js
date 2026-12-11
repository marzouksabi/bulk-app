// Mini-graphiques dessinés en SVG : courbe remplie, sucettes, jauge, anneau, barres.
import { useId, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { colors } from './theme';

function useWidth() {
  const [w, setW] = useState(0);
  return [w, (e) => setW(Math.round(e.nativeEvent.layout.width))];
}

const useSvgId = (prefix) => `${prefix}${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

// Sur le web, le texte SVG prend sinon une police à empattements.
const FONT = Platform.OS === 'web' ? 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' : undefined;

/** Courbe lissée passant par les points (Catmull-Rom → Bézier). */
function smoothPath(pts) {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    d += ` C ${p1.x + (p2.x - p0.x) / 6} ${p1.y + (p2.y - p0.y) / 6}, ${p2.x - (p3.x - p1.x) / 6} ${p2.y - (p3.y - p1.y) / 6}, ${p2.x} ${p2.y}`;
  }
  return d;
}

const polar = (cx, cy, r, deg) => {
  const a = (deg * Math.PI) / 180;
  return { x: cx + r * Math.cos(a), y: cy - r * Math.sin(a) };
};

/** Arc de cercle de `from` à `to` degrés (sens horaire à l'écran, 0° = droite, 90° = haut). */
function arcPath(cx, cy, r, from, to) {
  const a = polar(cx, cy, r, from);
  const b = polar(cx, cy, r, to);
  const large = Math.abs(from - to) > 180 ? 1 : 0;
  return `M ${a.x} ${a.y} A ${r} ${r} 0 ${large} 1 ${b.x} ${b.y}`;
}

/** Courbe avec remplissage dégradé (« Trees shipped »). `grid` ajoute la trame de points. */
export function AreaChart({ data, height = 64, grid = false, marker = true, bleed = 0, style }) {
  const [w, onLayout] = useWidth();
  const gid = useSvgId('area');
  const vals = data.length ? data : [0, 0];
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const top = 10;
  const bottom = height - 6;
  const pts = vals.map((v, i) => ({
    x: (i / Math.max(vals.length - 1, 1)) * w,
    y: max === min ? (top + bottom) / 2 : top + (1 - (v - min) / (max - min)) * (bottom - top),
  }));
  const line = smoothPath(pts);
  const last = pts[pts.length - 1];

  return (
    <View onLayout={onLayout} style={[{ height, marginHorizontal: -bleed, marginBottom: -bleed }, style]}>
      {w > 0 && (
        <Svg width={w} height={height}>
          <Defs>
            <LinearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.accent} stopOpacity="0.38" />
              <Stop offset="1" stopColor={colors.accent} stopOpacity="0" />
            </LinearGradient>
          </Defs>
          {grid &&
            Array.from({ length: Math.floor(height / 12) }, (_, r) =>
              Array.from({ length: Math.floor(w / 14) }, (_, c) => (
                <Circle key={`${r}-${c}`} cx={7 + c * 14} cy={6 + r * 12} r={0.9} fill="rgba(255,255,255,0.16)" />
              )),
            )}
          {!grid && <Path d={`${line} L ${w} ${height} L 0 ${height} Z`} fill={`url(#${gid})`} />}
          <Path d={line} stroke={colors.accent} strokeWidth={2} fill="none" strokeLinecap="round" />
          {marker && last && (
            <Circle
              cx={Math.min(Math.max(last.x, 7), w - 7)}
              cy={last.y}
              r={5.5}
              fill={colors.bg}
              stroke={colors.text}
              strokeWidth={2}
            />
          )}
        </Svg>
      )}
    </View>
  );
}

/** Sucettes verticales avec ligne pointillée « max » (« Crews in the field »). Valeurs entre 0 et 1. */
export function Lollipops({ values, highlight, height = 64, maxLabel = '100 %' }) {
  const [w, onLayout] = useWidth();
  const n = values.length || 1;
  const step = w / n;
  const top = 22; // ligne pointillée « 100 % » ; l'étiquette est posée au-dessus
  const y = (v) => top + (1 - Math.max(0, Math.min(1, v))) * (height - top - 8);
  const xOf = (i) => step * (i + 0.5);

  return (
    <View onLayout={onLayout} style={{ height }}>
      {w > 0 && (
        <Svg width={w} height={height}>
          <Line x1={0} x2={w} y1={top} y2={top} stroke="rgba(255,255,255,0.22)" strokeDasharray="3 4" />
          <Rect x={0} y={0} width={38} height={15} rx={5} fill="#DCEBF7" />
          <SvgText x={19} y={11} fontSize={9.5} fontWeight="600" fill={colors.accentInk} textAnchor="middle" fontFamily={FONT}>
            {maxLabel}
          </SvgText>
          {values.map((v, i) => {
            const x = xOf(i);
            const on = i === highlight;
            return (
              <Line
                key={`l${i}`}
                x1={x}
                x2={x}
                y1={height}
                y2={y(v)}
                stroke={on ? colors.accent : 'rgba(238,243,248,0.85)'}
                strokeWidth={on ? 3 : 2}
                strokeLinecap="round"
              />
            );
          })}
          {values.map((v, i) => {
            const x = xOf(i);
            const on = i === highlight;
            return (
              <Circle
                key={`c${i}`}
                cx={x}
                cy={y(v)}
                r={on ? 6 : 4.5}
                fill={on ? colors.accent : colors.bg}
                stroke={on ? colors.accent : colors.text}
                strokeWidth={2}
              />
            );
          })}
        </Svg>
      )}
    </View>
  );
}

/** Jauge en demi-cercle avec graduations (« Grade A rate 91 % »). value entre 0 et 1. */
export function Gauge({ value, label, height = 92 }) {
  const [w, onLayout] = useWidth();
  const v = Math.max(0, Math.min(1, value || 0));
  const r = Math.max(10, Math.min(w / 2 - 18, height - 22));
  const cx = w / 2;
  const cy = height - 6;
  const ticks = 31;

  return (
    <View onLayout={onLayout} style={{ height }}>
      {w > 0 && (
        <Svg width={w} height={height}>
          {Array.from({ length: ticks }, (_, i) => {
            const deg = 180 - (180 * i) / (ticks - 1);
            const a = polar(cx, cy, r + 9, deg);
            const b = polar(cx, cy, r + (i % 5 === 0 ? 15 : 12), deg);
            return <Line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="rgba(255,255,255,0.28)" strokeWidth={1} />;
          })}
          <Path d={arcPath(cx, cy, r, 180, 0)} stroke="rgba(255,255,255,0.08)" strokeWidth={9} fill="none" strokeLinecap="round" />
          {v > 0.005 && (
            <Path d={arcPath(cx, cy, r, 180, 180 - 180 * v)} stroke={colors.accent} strokeWidth={9} fill="none" strokeLinecap="round" />
          )}
        </Svg>
      )}
      <View style={styles.gaugeCenter} pointerEvents="none">
        <Text style={styles.gaugeValue}>{Math.round(v * 100)}%</Text>
        {!!label && <Text style={styles.gaugeLabel}>{label}</Text>}
      </View>
    </View>
  );
}

/** Anneau de progression (« Species mix »). */
export function Ring({ value, size = 110, stroke = 9, center, sub }) {
  const v = Math.max(0, Math.min(1, value || 0));
  const r = (size - stroke) / 2 - 6;
  const c = size / 2;
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Circle cx={c} cy={c} r={r + 7} stroke="rgba(255,255,255,0.06)" strokeWidth={1} fill="none" />
        <Circle cx={c} cy={c} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} fill="none" />
        {v >= 0.999 ? (
          <Circle cx={c} cy={c} r={r} stroke={colors.accent} strokeWidth={stroke} fill="none" />
        ) : (
          v > 0.005 && (
            <Path d={arcPath(c, c, r, 90, 90 - 360 * v)} stroke={colors.accent} strokeWidth={stroke} fill="none" strokeLinecap="round" />
          )
        )}
      </Svg>
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]} pointerEvents="none">
        <Text style={styles.ringValue}>{center}</Text>
        {!!sub && <Text style={styles.gaugeLabel}>{sub}</Text>}
      </View>
    </View>
  );
}

/** Barres fines (« Holiday orders ») : les `accentLast` dernières en couleur. */
export function Bars({ values, labels = [], height = 130, accentLast = 1, unit = '' }) {
  const [w, onLayout] = useWidth();
  const n = values.length || 1;
  const labelH = 16;
  const top = 18;
  const plotH = height - labelH - top;
  const lo = Math.min(...values) - 0.6;
  const hi = Math.max(...values) + 0.2;
  const step = w / n;
  const bw = Math.max(5, Math.min(12, step * 0.34));
  const gid = useSvgId('bars');

  return (
    <View onLayout={onLayout} style={{ height }}>
      {w > 0 && values.length > 0 && (
        <Svg width={w} height={height}>
          <Defs>
            <LinearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.accent} stopOpacity="1" />
              <Stop offset="1" stopColor={colors.accentStrong} stopOpacity="0.85" />
            </LinearGradient>
          </Defs>
          {[0, 0.5, 1].map((t) => (
            <Line
              key={t}
              x1={0}
              x2={w}
              y1={top + t * plotH}
              y2={top + t * plotH}
              stroke="rgba(255,255,255,0.07)"
              strokeDasharray="2 4"
            />
          ))}
          {values.map((v, i) => {
            const h = Math.max(6, ((v - lo) / (hi - lo)) * plotH);
            const x = step * (i + 0.5) - bw / 2;
            const on = i >= n - accentLast;
            return (
              <Rect
                key={i}
                x={x}
                y={top + plotH - h}
                width={bw}
                height={h}
                rx={bw / 2}
                fill={on ? `url(#${gid})` : 'rgba(238,243,248,0.82)'}
              />
            );
          })}
          {values.length > 0 && (
            <SvgText
              x={Math.min(Math.max(step * (n - 0.5), 18), w - 18)}
              y={top + plotH - Math.max(6, ((values[n - 1] - lo) / (hi - lo)) * plotH) - 6}
              fontSize={10}
              fontWeight="600"
              fill={colors.text}
              textAnchor="middle"
              fontFamily={FONT}
            >
              {`${values[n - 1]}${unit}`}
            </SvgText>
          )}
          {labels.map((l, i) => (
            <SvgText key={i} x={step * (i + 0.5)} y={height - 3} fontSize={9} fill={colors.muted} textAnchor="middle" fontFamily={FONT}>
              {l}
            </SvgText>
          ))}
        </Svg>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  gaugeCenter: { position: 'absolute', left: 0, right: 0, bottom: 2, alignItems: 'center' },
  gaugeValue: { color: colors.text, fontSize: 24, fontWeight: '300', letterSpacing: -0.5 },
  gaugeLabel: { color: colors.muted, fontSize: 9, letterSpacing: 1.6, textTransform: 'uppercase', marginTop: 1 },
  ringValue: { color: colors.text, fontSize: 22, fontWeight: '300', letterSpacing: -0.5 },
});
