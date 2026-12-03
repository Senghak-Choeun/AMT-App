import { Text, type TextProps } from 'react-native';

import { useAppStore } from '@/store/useAppStore';
import { appFont, roleWeight, typography, type TextRole } from '@/theme/typography';

type AppTextProps = Omit<TextProps, 'role'> & { role?: TextRole };

export function AppText({ role = 'body', style, ...props }: AppTextProps) {
  const locale = useAppStore((state) => state.locale);
  const darkMode = useAppStore((state) => state.darkMode);
  const lineHeight = Math.ceil(typography[role] * (locale === 'kh' ? typography.khmerLineHeight : typography.englishLineHeight));
  return (
    <Text
      {...props}
      maxFontSizeMultiplier={typography.maxFontSizeMultiplier}
      style={[{ fontFamily: appFont(locale, roleWeight(role)), fontSize: typography[role], lineHeight, color: darkMode ? (role === 'caption' ? '#9CA3AF' : '#F9FAFB') : role === 'caption' ? '#667085' : '#344054' }, style]}
    />
  );
}
