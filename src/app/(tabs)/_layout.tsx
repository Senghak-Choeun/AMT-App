import { Tabs } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getTranslations } from '@/i18n';
import { useAppStore } from '@/store/useAppStore';

const tabIcons: Record<'index' | 'services' | 'notifications' | 'profile', ComponentProps<typeof MaterialCommunityIcons>['name']> = {
  index: 'home-variant-outline',
  services: 'view-grid-outline',
  notifications: 'newspaper-variant-outline',
  profile: 'account-circle-outline',
};

function TabIcon({
  name,
  color,
}: {
  name: ComponentProps<typeof MaterialCommunityIcons>['name'];
  color: string;
}) {
  return <MaterialCommunityIcons name={name} size={21} color={color} />;
}

export default function TabLayout() {
  const locale = useAppStore((state) => state.locale);
  const copy = getTranslations(locale);
  const insets = useSafeAreaInsets();
  const tabBarBottomPadding = Math.max(insets.bottom, 5);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: '#FFFFFF' },
        tabBarActiveTintColor: '#1769AA',
        tabBarInactiveTintColor: '#8A96A3',
        tabBarStyle: {
          height: 57 + tabBarBottomPadding,
          borderTopColor: '#E9EDF2',
          paddingTop: 5,
          paddingBottom: tabBarBottomPadding,
          backgroundColor: '#FFFFFF',
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontFamily: locale === 'kh' ? 'Komtumruy' : 'JakartaSans-Medium',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: copy.tabHome,
          tabBarIcon: ({ color }) => <TabIcon name={tabIcons.index} color={String(color)} />,
        }}
      />
      <Tabs.Screen
        name="services"
        options={{
          title: copy.tabServices,
          tabBarIcon: ({ color }) => <TabIcon name={tabIcons.services} color={String(color)} />,
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: copy.tabNotifications,
          tabBarIcon: ({ color }) => <TabIcon name={tabIcons.notifications} color={String(color)} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: copy.tabProfile,
          tabBarIcon: ({ color }) => <TabIcon name={tabIcons.profile} color={String(color)} />,
        }}
      />
    </Tabs>
  );
}
