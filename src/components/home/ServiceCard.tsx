import { Pressable, Text, View } from 'react-native';

import { ServiceIcon } from '@/components/home/ServiceIcon';
import type { HomeService } from '@/components/home/serviceCatalog';

export type { HomeService } from '@/components/home/serviceCatalog';

type ServiceCardProps = {
  service: HomeService;
  onPress: () => void;
};

export function ServiceCard({ service, onPress }: ServiceCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      className="w-[23%] items-center rounded-xl py-2 active:bg-slate-50"
      onPress={onPress}
    >
      <View
        className="mb-2 h-11 w-11 items-center justify-center rounded-xl"
        style={{ backgroundColor: service.color }}
      >
        <ServiceIcon name={service.icon} color="#FFFFFF" />
      </View>
      <Text numberOfLines={2} className="text-center font-khmer text-[10px] leading-4 text-slate-700">
        {service.label}
      </Text>
    </Pressable>
  );
}
