import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Platform, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

import { PersonalInformationSection } from '@/components/settings/PersonalInformationSection';
import { SettingsRow } from '@/components/settings/SettingsRow';
import { SettingsSection } from '@/components/settings/SettingsSection';
import { getTranslations } from '@/i18n';
import { getMyProfile, getNotificationPreference, getRegistrationProfile, updateNotificationPreference } from '@/services/api';
import {
  disableBiometricLogin,
  enableBiometricLogin,
  getBiometricAvailability,
  isBiometricLoginEnabled,
  type BiometricType,
} from '@/services/biometricAuth';
import type { MemberProfile } from '@/services/service.dto';
import { useAppStore } from '@/store/useAppStore';
import {
  registerDevicePushToken,
  requestDevicePushPermission,
  unregisterDevicePushToken,
} from '@/services/pushNotifications';

export default function SettingsScreen() {
  const locale = useAppStore((state) => state.locale);
  const toggleLocale = useAppStore((state) => state.toggleLocale);
  const token = useAppStore((state) => state.token);
  const darkMode = useAppStore((state) => state.darkMode);
  const toggleDarkMode = useAppStore((state) => state.toggleDarkMode);
  const setToken = useAppStore((state) => state.setToken);
  const storedProfile = useAppStore((state) => state.profile);
  const registrationName = useAppStore((state) => state.registrationName);
  const registrationEmail = useAppStore((state) => state.registrationEmail);
  const registrationPhone = useAppStore((state) => state.registrationPhone);
  const notificationsEnabled = useAppStore((state) => state.notificationsEnabled);
  const setNotificationsEnabled = useAppStore((state) => state.setNotificationsEnabled);
  const setRegistrationProfileInStore = useAppStore((state) => state.setRegistrationProfile);
  const t = getTranslations(locale);
  const [savingNotifications, setSavingNotifications] = useState(false);
  const [savingBiometric, setSavingBiometric] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [biometricTypes, setBiometricTypes] = useState<BiometricType[]>([]);
  const [profileResult, setProfileResult] = useState<{ token: string; profile: MemberProfile | null } | null>(null);
  const [registrationResultToken, setRegistrationResultToken] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.all([
      getBiometricAvailability(),
      isBiometricLoginEnabled(),
    ]).then(([availability, enabled]) => {
      if (!active) return;
      setBiometricTypes(availability.types);
      setBiometricEnabled(enabled);
    }).catch(() => undefined);
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    if (!token) return () => { active = false; };
    void getRegistrationProfile(token).then((result) => {
      if (active) useAppStore.getState().setRegistrationProfile(result.name, result.emailid, result.mobile);
      if (active) setRegistrationResultToken(token);
    }).catch(() => {
      if (active) setRegistrationResultToken(token);
    });
    void getMyProfile(token)
      .then((result) => {
        if (!active) return;
        setProfileResult({ token, profile: result });
        useAppStore.getState().setProfile(result);
      })
      .catch((error: unknown) => {
        if (!active) return;
        console.warn('[Settings] Failed to load member profile:', error);
        setProfileResult({ token, profile: null });
      });
    return () => { active = false; };
  }, [setRegistrationProfileInStore, token]);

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
      if (enable) allowed = await requestDevicePushPermission();
      if (allowed) await registerDevicePushToken(token);
      const result = await updateNotificationPreference(token, allowed);
      setNotificationsEnabled(result.inAppEnabled);
      if (!allowed) await unregisterDevicePushToken(token);
      if (enable && !allowed) Alert.alert(t.notificationPermissionTitle, t.notificationPermissionDenied);
    } catch {
      Alert.alert(t.notificationPermissionTitle, t.notificationPermissionSyncError);
    } finally {
      setSavingNotifications(false);
    }
  }

  async function enableSelectedBiometric(type: BiometricType) {
    if (!token || savingBiometric) return;
    setSavingBiometric(true);
    try {
      const result = await enableBiometricLogin(token, type);
      if (result.success) {
        setBiometricEnabled(true);
      } else if (result.error !== 'cancelled') {
        const message = result.error === 'not_enrolled'
          ? t.settingsBiometricNotEnrolled
          : result.error === 'storage_failed'
            ? t.settingsBiometricStorageError
            : result.error === 'authentication_failed' && Platform.OS === 'ios'
              ? t.settingsBiometricDevelopmentBuild
            : result.error === 'hardware_missing' || result.error === 'unsupported'
              ? t.settingsBiometricNotCompatible
              : t.settingsBiometricAuthFailed;
        Alert.alert(t.settingsBiometricLogin, message);
      }
    } catch {
      Alert.alert(t.settingsBiometricEnableError);
    } finally {
      setSavingBiometric(false);
    }
  }

  async function changeBiometricPreference(enable: boolean) {
    if (savingBiometric) return;
    if (!enable) {
      setSavingBiometric(true);
      try {
        await disableBiometricLogin();
        setBiometricEnabled(false);
      } finally {
        setSavingBiometric(false);
      }
      return;
    }

    if (Platform.OS === 'web' || biometricTypes.length === 0) {
      Alert.alert(t.settingsBiometricLogin, t.settingsBiometricNotCompatible);
      return;
    }
    if (biometricTypes.length === 1) {
      await enableSelectedBiometric(biometricTypes[0]);
      return;
    }

    Alert.alert(
      t.settingsBiometricChoose,
      '',
      biometricTypes.map((type) => ({
        text: type === 'face' ? t.settingsBiometricFace : t.settingsBiometricFingerprint,
        onPress: () => void enableSelectedBiometric(type),
      })),
    );
  }

  const hasLoadedProfile = Boolean(token && (storedProfile || profileResult?.token === token));
  const profile = storedProfile ?? (hasLoadedProfile ? profileResult?.profile ?? null : null);
  const isVerified = Boolean(profile?.is_verified || profile?.identity_status === 'verified');
  const hasRegistrationData = Boolean(registrationName || registrationEmail || registrationPhone);
  const displayName = isVerified
    ? (profile?.full_name || t.settingsNameUnavailable)
    : (registrationName || profile?.full_name || t.settingsNameUnavailable);
  const loading = Boolean(token && !hasLoadedProfile && !hasRegistrationData && registrationResultToken !== token);
  const background = darkMode ? '#000000' : '#F8FAFC';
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
                  {(displayName || 'A').slice(0, 1).toUpperCase()}
                </Text>
              )}
            </View>
            {loading ? (
              <ActivityIndicator className="mt-3" color="#1769AA" />
            ) : profile || hasRegistrationData ? (
              <>
                <Text className="mt-3 font-khmer text-[17px] text-slate-900">{displayName}</Text>
                <Text className="mt-1 font-jakarta text-[12px] text-slate-500">{profile?.email || registrationEmail}</Text>
              </>
            ) : !token ? (
              <Text className="mt-3 font-khmer text-[13px] text-slate-500">
                {t.settingsNoProfile}
              </Text>
            ) : null}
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

        {profile && !isVerified ? (
          <PressableStyleCard
            status={profile.identity_status}
            label={
              profile.identity_status === 'pending'
                ? t.settingsIdentityPending
                : profile.identity_status === 'rejected'
                  ? t.settingsIdentityRejected
                  : t.settingsIdentityNotVerified
            }
            onPress={() => detailHref('identity')}
          />
        ) : null}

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
            label={t.settingsBiometricLogin}
            icon="fingerprint"
            trailing={
              <View className="self-center">
                {savingBiometric ? (
                  <ActivityIndicator color="#1769AA" />
                ) : (
                  <Switch
                    value={biometricEnabled}
                    disabled={!token || biometricTypes.length === 0 || Platform.OS === 'web'}
                    onValueChange={(value) => void changeBiometricPreference(value)}
                    trackColor={{ false: '#D0D5DD', true: '#1686D9' }}
                    thumbColor="#FFFFFF"
                  />
                )}
              </View>
            }
          />
          {Platform.OS === 'web' || biometricTypes.length === 0 ? (
            <Text className="px-3 pb-3 font-khmer text-[16px] text-slate-500">
              {t.settingsBiometricNotCompatible}
            </Text>
          ) : null}
          <View className="mx-3 border-t border-slate-100" />
          <SettingsRow
            label={t.settingsLanguage}
            icon="web"
            onPress={toggleLocale}
            trailing={<View className="flex-row items-center gap-1"><Text className="font-khmer text-[16px] text-slate-500">{locale === 'kh' ? t.switchToKhmer : t.switchToEnglish}</Text><MaterialCommunityIcons name="chevron-right" size={18} color="#98A2B3" /></View>}
          />
          <View className="mx-3 border-t border-slate-100" />
          <SettingsRow label={t.settingsChangePassword} icon="lock-outline" onPress={() => detailHref('change-password')} />
          <View className="mx-3 border-t border-slate-100" />
          <SettingsRow label={t.settingsTerms} icon="file-document-outline" onPress={() => detailHref('terms')} />
          <View className="mx-3 border-t border-slate-100" />
          <SettingsRow label={t.settingsLogout} icon="logout" destructive onPress={() => {
            if (token) {
              void unregisterDevicePushToken(token).catch((error: unknown) => {
                console.warn('[Push] Device unregistration failed:', error);
              });
            }
            setToken(null);
            router.replace('/(auth)/sign-in');
          }} />
        </SettingsSection>
      </ScrollView>
    </SafeAreaView>
  );
}

function PressableStyleCard({
  status,
  label,
  onPress,
}: {
  status: 'unverified' | 'pending' | 'verified' | 'rejected';
  label: string;
  onPress: () => void;
}) {
  const darkMode = useAppStore((state) => state.darkMode);
  const colors = status === 'pending'
    ? darkMode ? ['#292524', '#1C1917'] as const : ['#FFF7E8', '#FFFDF7'] as const
    : status === 'rejected'
      ? darkMode ? ['#2B1717', '#1F1212'] as const : ['#FFF0F0', '#FFFDFD'] as const
      : darkMode ? ['#172033', '#111827'] as const : ['#E8F3FC', '#F8FBFF'] as const;

  return (
    <Pressable accessibilityRole="button" onPress={onPress} className={`mt-4 overflow-hidden rounded-2xl border ${darkMode ? 'border-slate-700' : 'border-[#DCEAF6]'}`}>
      <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} className="px-4 py-3">
        <View className="flex-row items-center gap-3">
          <View className="h-11 w-11 items-center justify-center rounded-full bg-white">
          <MaterialCommunityIcons
            name={status === 'pending' ? 'clock-outline' : status === 'rejected' ? 'alert-circle-outline' : 'shield-account-outline'}
            size={23}
            color={status === 'rejected' ? '#DC2626' : '#1769AA'}
          />
          </View>
          <View className="flex-1">
            <Text className="font-khmer text-[16px] font-semibold leading-5 text-slate-900">{label}</Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={20} color="#98A2B3" />
        </View>
        <View className="mt-3 h-10 flex-row items-center justify-center rounded-xl bg-[#1769AA]">
          <Text className="font-khmer text-[16px] text-white">{status === 'pending' ? 'View status' : 'Verify identity'}</Text>
        </View>
      </LinearGradient>
    </Pressable>
  );
}
