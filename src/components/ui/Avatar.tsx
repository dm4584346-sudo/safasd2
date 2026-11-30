import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { AppText } from './AppText';
import { colors } from '@/theme/tokens';

const PALETTE = ['#8B5CF6', '#EF4459', '#3DDC97', '#F2C14E', '#4C8DFF'];

function initialsOf(name: string) {
  const clean = name.trim();
  if (!clean) return 'DP';
  const parts = clean.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function colorFor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) % 9973;
  return PALETTE[hash % PALETTE.length];
}

export function Avatar({
  name,
  size = 52,
  progress,
}: {
  name: string;
  size?: number;
  progress?: number;
}) {
  const base = colorFor(name || 'player');
  const stroke = 3;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const ring = Math.max(0, Math.min(1, progress ?? 0));

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.surfaceHigh} strokeWidth={stroke} fill="none" />
        {ring > 0 ? (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={colors.purpleBright}
            strokeWidth={stroke}
            strokeDasharray={`${c} ${c}`}
            strokeDashoffset={c * (1 - ring)}
            strokeLinecap="round"
            fill="none"
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        ) : null}
      </Svg>
      <View
        style={{
          width: size - 12,
          height: size - 12,
          borderRadius: (size - 12) / 2,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: `${base}22`,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: `${base}66`,
        }}>
        <AppText
          style={{ fontWeight: '800', fontSize: size * 0.3, color: base, letterSpacing: 0.5 }}>
          {initialsOf(name)}
        </AppText>
      </View>
    </View>
  );
}
