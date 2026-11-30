import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';

import { AppText } from './AppText';
import { colors } from '@/theme/tokens';

export type ChartPoint = {
  label: string;
  value: number;
};

type LineChartProps = {
  data: ChartPoint[];
  height?: number;
  color?: string;
  showArea?: boolean;
  showDots?: boolean;
  minPoints?: number;
};

const VIEW_WIDTH = 320;
const PADDING_Y = 14;

function buildPath(points: { x: number; y: number }[]) {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

export function LineChart({
  data,
  height = 148,
  color = colors.purpleBright,
  showArea = true,
  showDots = true,
  minPoints = 2,
}: LineChartProps) {
  const points = data.filter((d) => Number.isFinite(d.value));

  if (points.length < minPoints) {
    return (
      <View style={[styles.placeholder, { height }]}>
        <AppText variant="caption" style={{ textAlign: 'center' }}>
          Not enough data yet — the chart appears after {minPoints} entries.
        </AppText>
      </View>
    );
  }

  const values = points.map((p) => p.value);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const pad = Math.max(1, (rawMax - rawMin) * 0.18);
  const min = rawMin - pad;
  const max = rawMax + pad;
  const usableHeight = height - PADDING_Y * 2;

  const coords = points.map((p, i) => ({
    x: points.length === 1 ? VIEW_WIDTH / 2 : (i / (points.length - 1)) * VIEW_WIDTH,
    y: PADDING_Y + usableHeight - ((p.value - min) / (max - min)) * usableHeight,
  }));

  const linePath = buildPath(coords);
  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${height} L ${coords[0].x} ${height} Z`;
  const last = points[points.length - 1];

  return (
    <View>
      <View style={{ height }}>
        <Svg viewBox={`0 0 ${VIEW_WIDTH} ${height}`} width="100%" height={height} preserveAspectRatio="none">
          <Defs>
            <LinearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={color} stopOpacity={0.28} />
              <Stop offset="1" stopColor={color} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          {[0, 0.5, 1].map((ratio) => (
            <Line
              key={ratio}
              x1={0}
              x2={VIEW_WIDTH}
              y1={PADDING_Y + usableHeight * ratio}
              y2={PADDING_Y + usableHeight * ratio}
              stroke="rgba(255,255,255,0.06)"
              strokeWidth={1}
            />
          ))}
          {showArea ? <Path d={areaPath} fill="url(#areaGradient)" /> : null}
          <Path d={linePath} stroke={color} strokeWidth={2.5} fill="none" strokeLinecap="round" />
          {showDots
            ? coords.map((c, i) => (
                <Circle
                  key={`${c.x}-${i}`}
                  cx={c.x}
                  cy={c.y}
                  r={i === coords.length - 1 ? 4 : 2.5}
                  fill={i === coords.length - 1 ? color : colors.surfaceHigh}
                  stroke={color}
                  strokeWidth={i === coords.length - 1 ? 0 : 1.5}
                />
              ))
            : null}
        </Svg>
      </View>
      <View style={styles.axis}>
        <AppText variant="micro">{points[0].label}</AppText>
        <AppText variant="micro" color={color}>
          {last.value.toLocaleString('en-US')}
        </AppText>
        <AppText variant="micro">{last.label}</AppText>
      </View>
    </View>
  );
}

type BarChartProps = {
  data: ChartPoint[];
  height?: number;
  color?: string;
  highlightColor?: string;
  highlightLast?: boolean;
  suffix?: string;
};

export function BarChart({
  data,
  height = 120,
  color = 'rgba(139,92,246,0.45)',
  highlightColor = colors.purpleBright,
  highlightLast = true,
  suffix,
}: BarChartProps) {
  const max = Math.max(...data.map((d) => d.value), 1);

  return (
    <View>
      <View style={[styles.bars, { height }]}>
        {data.map((item, index) => {
          const ratio = item.value / max;
          const isLast = highlightLast && index === data.length - 1;
          return (
            <View key={`${item.label}-${index}`} style={styles.barColumn}>
              <View style={styles.barTrack}>
                <View
                  style={{
                    height: Math.max(item.value > 0 ? 4 : 2, ratio * (height - 20)),
                    backgroundColor: item.value > 0 ? (isLast ? highlightColor : color) : colors.surfaceHigh,
                    borderRadius: 6,
                    width: '100%',
                  }}
                />
              </View>
            </View>
          );
        })}
      </View>
      <View style={styles.axis}>
        {data.map((item, index) => (
          <AppText
            key={`${item.label}-label-${index}`}
            variant="micro"
            style={{ flex: 1, textAlign: 'center' }}>
            {item.label}
          </AppText>
        ))}
      </View>
      {suffix ? (
        <AppText variant="micro" style={{ textAlign: 'right', marginTop: 4 }}>
          {suffix}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderStyle: 'dashed',
    borderColor: colors.border,
  },
  axis: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  bars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
  },
  barColumn: {
    flex: 1,
    height: '100%',
    justifyContent: 'flex-end',
  },
  barTrack: {
    flex: 1,
    justifyContent: 'flex-end',
  },
});
