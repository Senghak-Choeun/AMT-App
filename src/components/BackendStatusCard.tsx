import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { useAppStore } from '@/store/useAppStore';

const statusLabels = {
  idle: 'Not checked',
  loading: 'Checking...',
  online: 'Online',
  offline: 'Offline',
} as const;

export function BackendStatusCard() {
  const backendStatus = useAppStore((state) => state.backendStatus);
  const backendMessage = useAppStore((state) => state.backendMessage);
  const checkBackendHealth = useAppStore((state) => state.checkBackendHealth);
  const isLoading = backendStatus === 'loading';

  return (
    <View className="w-full max-w-md rounded-xl bg-white p-5 shadow-sm">
      <Text className="text-lg font-bold text-slate-900">Backend connection</Text>
      <Text className="mt-2 text-slate-600">{statusLabels[backendStatus]}</Text>
      {backendMessage ? (
        <Text className="mt-1 text-base text-slate-500">{backendMessage}</Text>
      ) : null}
      <Pressable
        accessibilityRole="button"
        className="mt-4 items-center rounded-lg bg-primary px-4 py-3"
        disabled={isLoading}
        onPress={() => void checkBackendHealth()}
      >
        {isLoading ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text className="font-semibold text-white">Check connection</Text>
        )}
      </Pressable>
    </View>
  );
}
