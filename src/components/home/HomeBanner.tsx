import { Image, Text, View } from 'react-native';

type HomeBannerProps = {
  title: string;
  subtitle: string;
  logoLabel: string;
};

export function HomeBanner({ title, subtitle, logoLabel }: HomeBannerProps) {
  return (
    <View className="mx-5 min-h-[88px] w-auto flex-row items-center justify-between overflow-hidden rounded-2xl bg-[#123B61] p-4">
      <View className="mr-3 flex-1">
        <Text className="font-khmer text-lg text-white">{title}</Text>
        <Text numberOfLines={2} className="mt-1 font-khmer text-[11px] leading-5 text-white/80">
          {subtitle}
        </Text>
      </View>
      <Image
        accessibilityLabel={logoLabel}
        source={require('../../../assets/images/AMT-splash.png')}
        style={{ width: 56, height: 56, borderRadius: 28, flexShrink: 0 }}
        resizeMode="cover"
      />
    </View>
  );
}
