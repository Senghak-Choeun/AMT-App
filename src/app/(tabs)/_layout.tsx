import { Tabs } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getTranslations } from '@/i18n';
import { useAppStore } from '@/store/useAppStore';
import { appFont, typography } from '@/theme/typography';

type TabName = 'index' | 'services' | 'notifications' | 'settings';
type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

const tabIcons: Record<TabName, { active: IconName; inactive: IconName }> = {
  index: { active: 'home-variant', inactive: 'home-variant-outline' },
  services: { active: 'view-grid', inactive: 'view-grid-outline' },
  notifications: { active: 'newspaper-variant', inactive: 'newspaper-variant-outline' },
  settings: { active: 'account-circle', inactive: 'account-circle-outline' },
};

function TabIcon({
  name,
  color,
  focused,
}: {
  name: TabName;
  color: string;
  focused: boolean;
}) {
  return <MaterialCommunityIcons name={tabIcons[name][focused ? 'active' : 'inactive']} size={27} color={color} />;
}

export default function TabLayout() {
  const locale = useAppStore((state) => state.locale);
  const darkMode = useAppStore((state) => state.darkMode);
  const copy = getTranslations(locale);
  const insets = useSafeAreaInsets();
  const tabBarBottomPadding = Math.min(insets.bottom, 8);
  const tabBarBottomMargin = Math.max(insets.bottom - tabBarBottomPadding, 8);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: darkMode ? '#000000' : '#FFFFFF' },
        tabBarActiveTintColor: '#0866FF',
        tabBarInactiveTintColor: darkMode ? '#A1A1AA' : '#202124',
        tabBarShowLabel: true,
        tabBarLabel: ({ children, color }) => (
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            maxFontSizeMultiplier={typography.maxFontSizeMultiplier}
            style={{ fontSize: typography.tabLabel, lineHeight: Math.ceil(typography.tabLabel * typography.khmerLineHeight), includeFontPadding: true, marginTop: 1, marginBottom: 2, fontFamily: appFont(locale), color }}
          >
            {children}
          </Text>
        ),
        tabBarIconStyle: { marginTop: 2 },
        tabBarActiveBackgroundColor: darkMode ? '#172554' : '#E1EEFF',
        tabBarItemStyle: {
          borderRadius: 28,
          overflow: 'hidden',
          marginHorizontal: 4,
          marginVertical: 3,
        },
        tabBarStyle: {
          height: 68 + tabBarBottomPadding,
          marginHorizontal: 12,
          marginBottom: tabBarBottomMargin,
          borderTopWidth: 0,
          borderWidth: 1,
          borderColor: darkMode ? '#27272A' : '#E6E8EB',
          borderRadius: 40,
          paddingTop: 4,
          paddingBottom: tabBarBottomPadding,
          backgroundColor: darkMode ? '#09090B' : '#FFFFFF',
          shadowColor: '#17212B',
          shadowOpacity: 0.12,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 3 },
          elevation: 8,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: copy.tabHome,
          tabBarIcon: ({ color, focused }) => <TabIcon name="index" color={String(color)} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="services"
        options={{
          title: copy.tabServices,
          tabBarIcon: ({ color, focused }) => <TabIcon name="services" color={String(color)} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: copy.tabNotifications,
          tabBarIcon: ({ color, focused }) => <TabIcon name="notifications" color={String(color)} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{ href: null }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: copy.tabSettings,
          tabBarIcon: ({ color, focused }) => <TabIcon name="settings" color={String(color)} focused={focused} />,
        }}
      />
    </Tabs>
  );
}
