import { Image, Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import type { HomeHeaderProps } from '@/components/home/home.dto';
export function HomeHeader({
  profile,
  unreadCount,
  greeting,
  languageLabel,
  searchLabel,
  notificationsLabel,
  languageValue,
  onToggleLanguage,
  onSearchPress,
  onNotificationsPress,
}: HomeHeaderProps) {
  const displayName = profile?.full_name || profile?.email?.split('@')[0] || '';
  const initials = displayName.trim().slice(0, 1).toUpperCase() || 'A';
  const profileImage = profile?.profile_image;

  return (
    <View className="flex-row items-center justify-between px-5 pb-3 pt-2">
      <View className="flex-1 flex-row items-center">
        <View className="mr-3 h-11 w-11 items-center justify-center rounded-full bg-[#E4EEF9]">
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
          <Text className="font-khmer text-[11px] text-slate-500">{greeting}</Text>
          <Text numberOfLines={1} className="font-khmer text-sm text-slate-900">
            {displayName || 'AMT'}
          </Text>
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={searchLabel}
        className="h-10 w-10 items-center justify-center rounded-full"
        onPress={onSearchPress}
      >
        <MaterialCommunityIcons name="magnify" size={21} color="#475569" />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={languageLabel}
        className="mr-2 rounded-full bg-slate-100 px-2.5 py-2"
        onPress={onToggleLanguage}
      >
        <Text className="font-khmer text-xs text-slate-700">{languageValue}</Text>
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
            <Text className="text-[9px] font-bold text-white">
              {unreadCount > 9 ? '9+' : unreadCount}
            </Text>
          </View>
        ) : null}
      </Pressable>
    </View>
  );
}
