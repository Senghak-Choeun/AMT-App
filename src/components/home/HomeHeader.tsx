import { Image, Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import type { HomeHeaderProps } from '@/components/home/home.dto';
import { useAppStore } from '@/store/useAppStore';

export function HomeHeader({
  unreadCount,
  greeting,
  languageLabel,
  notificationsLabel,
  onToggleLanguage,
  onNotificationsPress,
}: HomeHeaderProps) {
  const locale = useAppStore((state) => state.locale);
  const profile = useAppStore((state) => state.profile);
  const registrationName = useAppStore((state) => state.registrationName);
  const languageValue = locale === 'kh' ? 'ខ្មែរ' : 'EN';
  const displayName = profile?.full_name || registrationName || profile?.email?.split('@')[0] || '';
  const initials = displayName.trim().slice(0, 1).toUpperCase() || 'A';
  const profileImage = profile?.profile_image;

  return (
    <View className="flex-row items-center justify-between px-5 pb-3 pt-2">
      <View className="flex-1 flex-row items-center">
        <View className="mr-3 h-11 w-11 items-center justify-center rounded-full border-2 border-[#C5D0DC] bg-[#E4EEF9]">
          {profileImage ? (
            <Image
              source={{ uri: profileImage }}
              className="h-full w-full rounded-full"
              resizeMode="cover"
            />
          ) : (
            <Text className="font-jakarta-bold text-base text-primary">{initials}</Text>
          )}
        </View>
        <View className="min-w-0 flex-1">
          <Text className="font-khmer text-[16px] text-slate-500">{greeting}</Text>
          <Text numberOfLines={1} className="font-khmer text-base text-slate-900">
            {displayName || 'AMT'}
          </Text>
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={languageLabel}
        className="mr-2 rounded-full border border-[#A9C5DF] bg-[#DCEBFA] px-2.5 py-2"
        onPress={onToggleLanguage}
      >
        <Text className="font-khmer text-base text-[#174C7A]">{languageValue}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={notificationsLabel}
        className="h-10 w-10 items-center justify-center rounded-full"
        onPress={onNotificationsPress}
      >
        <MaterialCommunityIcons name="bell-outline" size={20} color="#475569" />
        {unreadCount > 0 ? (
          <View className="absolute right-0 top-0 min-h-[17px] min-w-[17px] items-center justify-center rounded-full bg-red-500 px-1">
            <Text className="text-[16px] font-bold text-white">
              {unreadCount}
            </Text>
          </View>
        ) : null}
      </Pressable>
    </View>
  );
}
