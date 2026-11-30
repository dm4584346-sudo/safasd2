import { Platform } from 'react-native';

export const colors = {
  background: '#07070B',
  backgroundElevated: '#0C0C12',
  surface: '#12121B',
  surfaceAlt: '#181823',
  surfaceHigh: '#1F1F2C',
  border: 'rgba(255,255,255,0.07)',
  borderStrong: 'rgba(255,255,255,0.14)',
  overlay: 'rgba(4,4,8,0.72)',

  text: '#F4F4F7',
  textSecondary: '#A2A2B4',
  textMuted: '#71718A',

  purple: '#8B5CF6',
  purpleBright: '#A78BFA',
  purpleSoft: 'rgba(139,92,246,0.16)',
  purpleLine: 'rgba(139,92,246,0.42)',

  red: '#EF4459',
  redSoft: 'rgba(239,68,89,0.14)',

  green: '#3DDC97',
  greenSoft: 'rgba(61,220,151,0.14)',

  gold: '#F2C14E',
  goldSoft: 'rgba(242,193,78,0.14)',

  win: '#3DDC97',
  loss: '#EF4459',
} as const;

export const gradients = {
  hero: ['#1B1230', '#0C0C12'] as const,
  purple: ['#8B5CF6', '#6D28D9'] as const,
  mmr: ['#2A1745', '#12121B'] as const,
  fade: ['rgba(7,7,11,0)', '#07070B'] as const,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export const fonts = {
  regular: Platform.select({ ios: 'System', default: 'sans-serif' }) as string,
  medium: Platform.select({ ios: 'System', default: 'sans-serif-medium' }) as string,
  mono: Platform.select({ ios: 'Menlo', default: 'monospace' }) as string,
};

export const layout = {
  gutter: 20,
  maxContentWidth: 560,
  tabBarHeight: 64,
};
