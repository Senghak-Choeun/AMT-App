import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Platform, ScrollView, Switch, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Notifications from 'expo-notifications';

import { PersonalInformationSection } from '@/components/settings/PersonalInformationSection';
import { SettingsRow } from '@/components/settings/SettingsRow';
import { SettingsSection } from '@/components/settings/SettingsSection';
import { getTranslations } from '@/i18n';
import { getMyProfile, getNotificationPreference, updateNotificationPreference } from '@/services/api';
import type { MemberProfile } from '@/services/service.dto';
import { useAppStore } from '@/store/useAppStore';

export default function SettingsScreen() {
  const locale = useAppStore((state) => state.locale);
  const toggleLocale = useAppStore((state) => state.toggleLocale);
  const token = useAppStore((state) => state.token);
  const darkMode = useAppStore((state) => state.darkMode);
  const toggleDarkMode = useAppStore((state) => state.toggleDarkMode);
  const setToken = useAppStore((state) => state.setToken);
  const storedProfile = useAppStore((state) => state.profile);
  const notificationsEnabled = useAppStore((state) => state.notificationsEnabled);
  const setNotificationsEnabled = useAppStore((state) => state.setNotificationsEnabled);
  const t = getTranslations(locale);
  const [savingNotifications, setSavingNotifications] = useState(false);
  const [profileResult, setProfileResult] = useState<{ token: string; profile: MemberProfile | null } | null>(null);

  useEffect(() => {
    let active = true;
    if (!token) return () => { active = false; };
    void getMyProfile(token)
      .then((result) => {
        if (!active) return;
        setProfileResult({ token, profile: result });
        useAppStore.getState().setProfile(result);
      })
      .catch(() => { if (active) setProfileResult({ token, profile: null }); });
    return () => { active = false; };
  }, [token]);

  useEffect(() => {
    let active = true;
    if (!token) return () => { active = false; };
    void getNotificationPreference(token).then((preference) => {
      if (active) setNotificationsEnabled(preference.inAppEnabled);
    }).catch(() => undefined);
    return () => { active = false; };
  }, [setNotificationsEnabled, token]);

  async function changeNotificationPreference(enable: boolean) {
    if (!token || savingNotifications) return;
    setSavingNotifications(true);
    try {
      let allowed = enable;
      if (enable && Platform.OS !== 'web') {
        const current = await Notifications.getPermissionsAsync();
        const permission = current.granted ? current : await Notifications.requestPermissionsAsync();
        allowed = permission.granted;
      } else if (enable) {
        allowed = false;
      }
      const result = await updateNotificationPreference(token, allowed);
      setNotificationsEnabled(result.inAppEnabled);
      if (enable && !allowed) Alert.alert(t.notificationPermissionTitle, t.notificationPermissionDenied);
    } catch {
      Alert.alert(t.notificationPermissionTitle, t.notificationPermissionSyncError);
    } finally {
      setSavingNotifications(false);
    }
  }

  const hasLoadedProfile = Boolean(token && profileResult?.token === token);
  const profile = storedProfile ?? (hasLoadedProfile ? profileResult?.profile ?? null : null);
  const loading = Boolean(token && !hasLoadedProfile);
  const background = darkMode ? '#111827' : '#F8FAFC';
  const primaryText = darkMode ? '#F9FAFB' : '#101828';
  const detailHref = (section: string) => router.push({ pathname: '/(tabs)/settings/[section]', params: { section } });

  return (
    <SafeAreaView edges={['top']} style={{ flex:  1, backgroundColor: background }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 28 }}>
        <View className="mb-4 flex-row items-center gap-3">
          <MaterialCommunityIcons name="cog-outline" size={23} color="#1769AA" />
          <Text className="font-khmer text-[20px]" style={{ color: primaryText }}>{t.settingsTitle}</Text>
        </View>

        <View className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
          <View className="items-center">
            <View className="h-[82px] w-[82px] items-center justify-center rounded-full border-2 border-[#C5D0DC] bg-[#EAF3FC]">
              {profile?.profile_image ? (
                <Image source={{ uri: profile.profile_image }} className="h-full w-full rounded-full" resizeMode="cover" />
              ) : (
                <Text className="font-jakarta-bold text-[30px] text-primary">
                  {(profile?.full_name || profile?.email || 'A').slice(0, 1).toUpperCase()}
                </Text>
              )}
            </View>
            {loading ? (
              <ActivityIndicator className="mt-3" color="#1769AA" />
            ) : profile ? (
              <>
                <Text className="mt-3 font-khmer text-[17px] text-slate-900">{profile.full_name || profile.email}</Text>
                <Text className="mt-1 font-jakarta text-[12px] text-slate-500">{profile.email}</Text>
              </>
            ) : (
              <Text className="mt-3 font-khmer text-[13px] text-slate-500">{t.settingsNoProfile}</Text>
            )}
          </View>
          <View className="mt-2 items-end">
            <SettingsRow
              label={t.settingsEditProfile}
              icon="account-edit-outline"
              onPress={() => detailHref('edit-profile')}
              trailing={<MaterialCommunityIcons name="chevron-right" size={20} color="#98A2B3" />}
            />
          </View>
        </View>

        <PersonalInformationSection
          title={t.settingsPersonalInformation}
          personalLabel={t.settingsPersonalInformation}
          academicLabel={t.settingsAcademicInformation}
          documentsLabel={t.settingsOtherDocuments}
          onPersonalPress={() => detailHref('personal')}
          onAcademicPress={() => detailHref('academic')}
          onDocumentsPress={() => detailHref('documents')}
        />

        <SettingsSection title={t.settingsTitle}>
          <SettingsRow
            label={t.settingsNotifications}
            icon="bell-outline"
            trailing={<View className="self-center"><Switch value={notificationsEnabled ?? false} disabled={!token || savingNotifications} onValueChange={(value) => void changeNotificationPreference(value)} trackColor={{ false: '#D0D5DD', true: '#1686D9' }} thumbColor="#FFFFFF" /></View>}
          />
          <View className="mx-3 border-t border-slate-100" />
          <SettingsRow
            label={t.settingsDarkMode}
            icon="brightness-6"
            trailing={<View className="self-center"><Switch value={darkMode} onValueChange={toggleDarkMode} trackColor={{ false: '#D0D5DD', true: '#1686D9' }} thumbColor="#FFFFFF" /></View>}
          />
          <View className="mx-3 border-t border-slate-100" />
          <SettingsRow
            label={t.settingsLanguage}
            icon="web"
            onPress={toggleLocale}
            trailing={<View className="flex-row items-center gap-1"><Text className="font-khmer text-[11px] text-slate-500">{locale === 'kh' ? t.switchToKhmer : t.switchToEnglish}</Text><MaterialCommunityIcons name="chevron-right" size={18} color="#98A2B3" /></View>}
          />
          <View className="mx-3 border-t border-slate-100" />
          <SettingsRow label={t.settingsChangePassword} icon="lock-outline" onPress={() => detailHref('change-password')} />
          <View className="mx-3 border-t border-slate-100" />
          <SettingsRow label={t.settingsTerms} icon="file-document-outline" onPress={() => detailHref('terms')} />
          <View className="mx-3 border-t border-slate-100" />
          <SettingsRow label={t.settingsLogout} icon="logout" destructive onPress={() => { setToken(null); router.replace('/(auth)/sign-in'); }} />
        </SettingsSection>
      </ScrollView>
    </SafeAreaView>
  );
}
