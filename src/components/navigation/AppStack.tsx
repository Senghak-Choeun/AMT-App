import { Stack } from 'expo-router';
import type { ComponentProps } from 'react';

import { useAppStore } from '@/store/useAppStore';

type StackProps = ComponentProps<typeof Stack>;

export function AppStack(props: StackProps) {
  const darkMode = useAppStore((state) => state.darkMode);

  return (
    <Stack
      {...props}
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        gestureEnabled: true,
        contentStyle: { backgroundColor: darkMode ? '#000000' : '#F8FAFC' },
        ...props.screenOptions,
      }}
    />
  );
}
