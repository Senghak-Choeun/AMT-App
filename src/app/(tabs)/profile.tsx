import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getTranslations } from '@/i18n';
import { getMyProfile, getRegistrationProfile, type MemberProfile } from '@/services/api';
import { useAppStore } from '@/store/useAppStore';

export default function ProfileScreen() {
  const darkMode = useAppStore((state) => state.darkMode);
  const locale = useAppStore((state) => state.locale);
  const token = useAppStore((state) => state.token);
  const storedProfile = useAppStore((state) => state.profile);
  const registrationName = useAppStore((state) => state.registrationName);
  const registrationEmail = useAppStore((state) => state.registrationEmail);
  const setRegistrationProfile = useAppStore((state) => state.setRegistrationProfile);
  const copy = getTranslations(locale);
  const [profileResult, setProfileResult] = useState<{ token: string; profile: MemberProfile | null } | null>(null);

  useEffect(() => {
    let active = true;
    if (!token) return () => { active = false; };
    void getRegistrationProfile(token).then((registration) => {
      if (active) setRegistrationProfile(registration.name, registration.emailid, registration.mobile);
    }).catch(() => undefined);
    void getMyProfile(token)
      .then((profile) => {
        if (!active) return;
        setProfileResult({ token, profile });
        useAppStore.getState().setProfile(profile);
      })
      .catch((error: unknown) => {
        if (!active) return;
        console.warn('[Profile] Failed to load member profile:', error);
        setProfileResult({ token, profile: null });
      });
    return () => { active = false; };
  }, [setRegistrationProfile, token]);

  const hasLoaded = Boolean(token && profileResult?.token === token);
  const profile = storedProfile ?? (hasLoaded ? profileResult?.profile ?? null : null);
  const loading = Boolean(token && !hasLoaded);
  const isVerified = Boolean(profile?.is_verified || profile?.identity_status === 'verified');
  const displayName = isVerified ? (profile?.full_name || profile?.email || '') : (registrationName || profile?.full_name || profile?.email || '');

  return (
    <SafeAreaView className={`flex-1 px-5 pt-4 ${darkMode ? 'bg-black' : 'bg-[#F8FAFC]'}`} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        <Text className="font-khmer text-xl text-slate-900">{copy.tabProfile}</Text>
        <Text className="mt-1 font-khmer text-base text-slate-500">{copy.profileDescription}</Text>
        {loading ? (
          <View className="mt-8 items-center"><ActivityIndicator color="#1769AA" /></View>
        ) : profile ? (
          <View className="mt-5 rounded-2xl bg-white p-5">
            <View className="mb-5 h-16 w-16 items-center justify-center rounded-full border-2 border-[#C5D0DC] bg-[#EAF3FC]">
              {profile.profile_image ? (
                <Image source={{ uri: profile.profile_image }} className="h-full w-full rounded-full" resizeMode="cover" />
              ) : (
                <Text className="font-jakarta-bold text-xl text-primary">
                  {(displayName || 'A').slice(0, 1).toUpperCase()}
                </Text>
              )}
            </View>
            <Text className="font-khmer text-lg text-slate-900">{displayName}</Text>
            <ProfileField label={copy.email} value={profile.email || registrationEmail} />
          </View>
        ) : token && (registrationName || registrationEmail) ? (
          <View className="mt-5 rounded-2xl bg-white p-5">
            <Text className="font-khmer text-lg text-slate-900">{registrationName}</Text>
            <ProfileField label={copy.email} value={registrationEmail} />
          </View>
        ) : token ? (
          <Text className="mt-6 rounded-2xl bg-white p-4 font-khmer text-sm text-slate-600">
            {copy.homeErrorTitle}
          </Text>
        ) : (
          <Text className="mt-6 rounded-2xl bg-white p-4 font-khmer text-sm text-slate-600">
            {copy.signInRequired}
          </Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function ProfileField({ label, value }: { label: string; value: string }) {
  return (
    <View className="mt-4 border-t border-slate-100 pt-3">
      <Text className="font-khmer text-[16px] text-slate-500">{label}</Text>
      <Text className="mt-1 font-jakarta text-base text-slate-800">{value}</Text>
    </View>
  );
}
