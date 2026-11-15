import { ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ServiceIcon } from '@/components/home/ServiceIcon';
import { homeServiceCatalog } from '@/components/home/serviceCatalog';
import { getTranslations } from '@/i18n';
import { useAppStore } from '@/store/useAppStore';

export default function ServicesScreen() {
  const locale = useAppStore((state) => state.locale);
  const copy = getTranslations(locale);
  const { width } = useWindowDimensions();
  const horizontalPadding = 20;
  const columnGap = 12;
  const cardWidth = Math.max(0, (Math.min(width, 520) - horizontalPadding * 2 - columnGap) / 2);

  return (
    <SafeAreaView className="flex-1 bg-[#F8FAFC] px-5 pt-4" edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        <Text className="font-khmer text-xl text-slate-900">{copy.tabServices}</Text>
        <Text className="mt-1 font-khmer text-sm text-slate-500">{copy.servicesDescription}</Text>
        <View className="mt-5 flex-row flex-wrap justify-between gap-y-3">
          {homeServiceCatalog.map((service) => (
            <View key={service.key} style={{ width: cardWidth }} className="flex-row items-center rounded-2xl bg-white p-4">
              <View className="mr-3 h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF3FC]">
                <ServiceIcon name={service.icon} color="#1769AA" size={21} />
              </View>
              <Text className="flex-1 font-khmer text-xs text-slate-800">
                {copy[service.labelKey]}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
