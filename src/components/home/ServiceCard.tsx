import { Pressable, View } from 'react-native';
import { AppText } from '@/components/AppText';

import { ServiceIcon } from '@/components/home/ServiceIcon';
import type { ServiceCardProps } from '@/components/home/home.dto';

export type { HomeService } from '@/components/home/home.dto';

export function ServiceCard({ service, onPress }: ServiceCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !service.enabled }}
      className="w-[24%] min-w-0 items-center rounded-xl py-2 active:bg-slate-50"
      disabled={!service.enabled}
      onPress={onPress}
      style={{ opacity: service.enabled ? 1 : 0.42 }}
    >
      <View
        className="mb-2 h-11 w-11 shrink-0 items-center justify-center rounded-xl"
        style={{ backgroundColor: service.color }}
      >
        <ServiceIcon name={service.icon} color="#FFFFFF" />
      </View>
      <AppText role="serviceLabel" numberOfLines={2} ellipsizeMode="tail" style={{ textAlign: 'center', minHeight: 36, color: '#344054' }}>
        {service.label}
      </AppText>
    </Pressable>
  );
}
