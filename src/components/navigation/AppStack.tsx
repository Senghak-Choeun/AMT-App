import { Stack } from 'expo-router';
import type { ComponentProps } from 'react';

type StackProps = ComponentProps<typeof Stack>;

export function AppStack(props: StackProps) {
  return (
    <Stack
      {...props}
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        gestureEnabled: true,
        contentStyle: { backgroundColor: '#F8FAFC' },
        ...props.screenOptions,
      }}
    />
  );
}
