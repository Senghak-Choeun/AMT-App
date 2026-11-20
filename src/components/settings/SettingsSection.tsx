import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

export function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="mt-5">
      <Text className="mb-2 font-khmer text-[12px] font-semibold text-slate-500">{title}</Text>
      <View className="rounded-2xl border border-slate-100 bg-white px-1 shadow-sm">{children}</View>
    </View>
  );
}
