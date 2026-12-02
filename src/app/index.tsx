import { useEffect, useState } from 'react';
import { Image, Modal, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { getTranslations } from '@/i18n';
import { hydrateCameraPermission, hydrateNotificationPreference, useAppStore } from '@/store/useAppStore';

type Lang = 'kh' | 'en';

const LANGUAGES: { code: Lang; label: string; flag: string }[] = [
  { code: 'kh', label: 'ភាសាខ្មែរ', flag: '🇰🇭' },
  { code: 'en', label: 'English', flag: '🇬🇧' },
];

export default function App() {
  const locale = useAppStore((state) => state.locale);
  const setLocale = useAppStore((state) => state.setLocale);
  const t = getTranslations(locale);
  const token = useAppStore((state) => state.token);
  const [sheetOpen, setSheetOpen] = useState(false);
  const lang: Lang = locale;

  useEffect(() => {
    void hydrateNotificationPreference();
    void hydrateCameraPermission();
  }, []);

  return (
    <SafeAreaView
      edges={['top', 'right', 'bottom', 'left']}
      style={{ flex: 1, backgroundColor: '#03406F' }}
    >
      <View className="splash-container">
        <View className="splash-main">
        <Image
          accessibilityLabel="AMT logo"
          resizeMode="contain"
          source={require('../../assets/images/AMT-splash.png')}
          className="splash-logo"
        />
          <Text className="splash-title">AMT</Text>
          <Text className="splash-subtitle">SUPER APP</Text>
          <Text className="splash-description">{t.splashDescription}</Text>
          <View className="splash-divider" />
        </View>

        <View className="splash-actions">
          <Pressable
            accessibilityRole="button"
            className="splash-primary"
            onPress={() => router.replace(token ? '/(tabs)' : '/(auth)/sign-in')}
          >
            <MaterialCommunityIcons name="arrow-right" size={18} color="#FFFFFF" />
            <Text className="splash-primary-text">{t.splashStart}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" className="splash-language" onPress={() => setSheetOpen(true)}>
            <MaterialCommunityIcons name="web" size={17} color="#FFFFFF" />
            <Text className="splash-language-text">{t.splashSelectLanguage}</Text>
          </Pressable>
        </View>
      </View>

      <Modal animationType="slide" transparent visible={sheetOpen} onRequestClose={() => setSheetOpen(false)}>
        <Pressable className="language-overlay" onPress={() => setSheetOpen(false)}>
          <Pressable className="language-sheet" onPress={() => undefined}>
            <View className="language-sheet-grip" />
            {LANGUAGES.map((item, index) => (
              <Pressable
                key={item.code}
                className={`language-option${index === 0 ? ' language-option-divider' : ''}`}
                onPress={() => {
                  setLocale(item.code);
                  setSheetOpen(false);
                }}
              >
                <Text className="language-flag">{item.flag}</Text>
                <Text className="language-label">{item.label}</Text>
                <View className={`language-radio${lang === item.code ? ' language-radio-active' : ''}`}>
                  {lang === item.code ? <View className="language-radio-dot" /> : null}
                </View>
              </Pressable>
            ))}
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}
