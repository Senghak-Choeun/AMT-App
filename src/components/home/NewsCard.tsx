import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image, View } from 'react-native';
import { AppText } from '@/components/AppText';

import type { NewsCardProps } from '@/components/home/home.dto';

export function NewsCard({
  title,
  description,
  dateLabel,
  logoLabel,
  hasAttachments,
}: NewsCardProps) {
  return (
    <View className="mb-2.5 flex-row items-start rounded-2xl border border-slate-100 bg-white px-3 py-3 shadow-sm">
      <Image
        accessibilityLabel={logoLabel}
        source={require('../../../assets/images/AMT-splash.png')}
        style={{ width: 40, height: 40, borderRadius: 20, marginRight: 10, flexShrink: 0 }}
        resizeMode="contain"
      />
      <View className="min-w-0 flex-1">
        <View className="mb-1 flex-row items-start justify-between gap-2">
        <AppText role="cardTitle" numberOfLines={2} style={{ flex: 1, color: '#111827' }}>
          {title}
        </AppText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <AppText role="caption" numberOfLines={1} style={{ color: '#667085' }}>{dateLabel}</AppText>
          {hasAttachments ? <MaterialCommunityIcons name="paperclip" size={14} color="#667085" /> : null}
        </View>
        </View>
        <AppText numberOfLines={2} style={{ color: '#475467' }}>
          {description}
        </AppText>
      </View>
    </View>
  );
}
