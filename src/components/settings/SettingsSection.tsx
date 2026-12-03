import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useAppStore } from '@/store/useAppStore';

export function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
  const darkMode = useAppStore((state) => state.darkMode);

  return (
    <View className="mt-5">
      <Text className="mb-2 font-khmer text-[16px] font-semibold text-slate-500">{title}</Text>
      <View className={`rounded-2xl border border-slate-100 px-1 shadow-sm ${darkMode ? 'bg-[#111827]' : 'bg-white'}`}>{children}</View>
    </View>
  );
}
