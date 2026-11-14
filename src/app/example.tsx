import { Pressable, Text, View } from 'react-native';

import { getTranslations } from '@/i18n';
import { useAppStore } from '@/store/useAppStore';

export default function ExamplePage() {
  const locale = useAppStore((state) => state.locale);
  const toggleLocale = useAppStore((state) => state.toggleLocale);
  const copy = getTranslations(locale);
  const isKhmer = locale === 'kh';

  return (
    <View className="flex-1 gap-5 bg-background p-6 pt-16">
      <Text className="font-inter-extrabold text-3xl text-primary">
        {copy.exampleTitle}
      </Text>
      <Text className="font-jakarta text-base text-foreground">
        {copy.exampleDescription}
      </Text>
      <View className="gap-3 rounded-2xl bg-white p-5">
        <Text className="font-inter-bold text-2xl text-primary">{copy.interExample}</Text>
        <Text className="font-jakarta text-lg text-primary">{copy.jakartaExample}</Text>
        <Text className="font-khmer text-lg leading-8 text-primary">{copy.khmerExample}</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        className="items-center rounded-xl bg-primary p-4"
        onPress={toggleLocale}
      >
        <Text className={`text-base font-jakarta-bold text-white ${isKhmer ? 'font-khmer' : ''}`}>
          {copy.language}: {isKhmer ? copy.switchToEnglish : copy.switchToKhmer}
        </Text>
      </Pressable>
    </View>
  );
}
