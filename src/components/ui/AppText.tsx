import { Text, type TextProps } from 'react-native';

import { textStyles, type TextVariant } from '@/theme/typography';

type AppTextProps = TextProps & {
  variant?: TextVariant;
  color?: string;
};

export function AppText({ variant = 'body', color, style, ...rest }: AppTextProps) {
  return <Text {...rest} style={[textStyles[variant], color ? { color } : null, style]} />;
}
