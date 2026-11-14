import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image, Text, View } from 'react-native';

type NewsCardProps = {
  title: string;
  description: string;
  dateLabel: string;
  logoLabel: string;
  organizationLabel: string;
  hasAttachments: boolean;
};

export function NewsCard({
  title,
  description,
  dateLabel,
  logoLabel,
  organizationLabel,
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
        <View className="mb-0.5 flex-row items-center justify-between gap-2">
          <Text className="font-khmer text-[11px] font-semibold text-slate-900">
            {organizationLabel}
          </Text>
          <View className="flex-row items-center gap-2">
            <Text className="font-khmer text-[9px] text-slate-400">{dateLabel}</Text>
            {hasAttachments ? (
              <MaterialCommunityIcons name="paperclip" size={14} color="#94A3B8" />
            ) : null}
          </View>
        </View>
        <Text numberOfLines={2} className="font-khmer text-[12px] font-semibold leading-5 text-slate-900">
          {title}
        </Text>
        <Text numberOfLines={3} className="mt-0.5 font-khmer text-[10px] leading-4 text-slate-500">
          {description}
        </Text>
      </View>
    </View>
  );
}
