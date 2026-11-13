import { Text, View } from 'react-native';

import { BackendStatusCard } from '@/components/BackendStatusCard';

export default function BackendStatusPage() {
  return (
    <View className="flex-1 items-center bg-background px-5 pt-16">
      <Text className="mb-2 text-2xl font-bold text-slate-900">Backend status</Text>
      <Text className="mb-8 text-center text-slate-600">
        Check the connection to the local API gateway.
      </Text>
      <BackendStatusCard />
    </View>
  );
}
