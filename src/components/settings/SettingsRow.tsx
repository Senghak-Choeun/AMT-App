import type { ComponentProps, ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

type SettingsRowProps = {
  label: string;
  icon: IconName;
  onPress?: () => void;
  trailing?: ReactNode;
  destructive?: boolean;
};

export function SettingsRow({ label, icon, onPress, trailing, destructive = false }: SettingsRowProps) {
  const content = (
    <>
      <MaterialCommunityIcons name={icon} size={19} color={destructive ? '#EF4444' : '#667085'} />
      <Text className={`flex-1 font-khmer text-[13px] ${destructive ? 'text-red-500' : 'text-slate-700'}`}>{label}</Text>
      {trailing ?? (onPress ? <MaterialCommunityIcons name="chevron-right" size={20} color="#98A2B3" /> : null)}
    </>
  );

  if (!onPress) {
    return <View className="min-h-11 flex-row items-center gap-3 px-3">{content}</View>;
  }

  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="min-h-11 flex-row items-center gap-3 px-3">
      {content}
    </Pressable>
  );
}
