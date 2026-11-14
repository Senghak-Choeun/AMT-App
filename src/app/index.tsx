import { useEffect, useState } from 'react';
import { Animated, Image, Text, View } from 'react-native';
import { router } from 'expo-router';

import { getTranslations } from '@/i18n';
import { useAppStore } from '@/store/useAppStore';

const SPLASH_DURATION = 2500;

export default function App() {
  const locale = useAppStore((state) => state.locale);
  const [opacity] = useState(() => new Animated.Value(0));
  const copy = getTranslations(locale);

  useEffect(() => {
    const fadeIn = Animated.timing(opacity, {
      toValue: 1,
      duration: 350,
      useNativeDriver: true,
    });
    const timer = setTimeout(() => {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
            router.replace('/example');
            // Future authentication routing:
            // router.replace(token ? '/onboarding' : '/(auth)/sign-in');
        }
      });
    }, SPLASH_DURATION - 250);

    fadeIn.start();
    return () => {
      clearTimeout(timer);
      opacity.stopAnimation();
    };
  }, [opacity]);

  return (
    <View className="flex-1 items-center justify-center bg-primary px-8">
      <Animated.View className="items-center" style={{ opacity }}>
        <Image
          accessibilityLabel="AMT-Super App"
          className="h-56 w-56"
          resizeMode="contain"
          source={require('../../assets/images/AMT-splash.png')}
        />
        <Text className="mt-8 text-center text-3xl font-inter-extrabold text-white">
          {copy.appTitle}
        </Text>
        <Text className="mt-3 text-center text-base font-khmer leading-7 text-white/90">
          {copy.splashDescription}
        </Text>
      </Animated.View>
    </View>
  );
}
