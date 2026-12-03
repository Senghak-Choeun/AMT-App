import { useEffect, useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Link, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';

import { getMyProfile, getNotificationPreference, login, updateNotificationPreference } from '@/services/api';
import {
  authenticateBiometricLogin,
  getBiometricLoginToken,
  getBiometricLoginType,
  isBiometricLoginEnabled,
  updateBiometricLoginToken,
  type BiometricType,
} from '@/services/biometricAuth';
import { getTranslations } from '@/i18n';
import { useAppStore } from '@/store/useAppStore';
import {
  registerDevicePushToken,
  requestDevicePushPermission,
  unregisterDevicePushToken,
} from '@/services/pushNotifications';

export default function SignIn() {
  const locale = useAppStore((state) => state.locale);
  const darkMode = useAppStore((state) => state.darkMode);
  const toggleLocale = useAppStore((state) => state.toggleLocale);
  const t = getTranslations(locale);
  const token = useAppStore((state) => state.token);
  const setToken = useAppStore((state) => state.setToken);
  const setNotificationsEnabled = useAppStore((state) => state.setNotificationsEnabled);
  const [emailid, setEmailid] = useState('');
  const [pass, setPass] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showNotificationPrompt, setShowNotificationPrompt] = useState(false);
  const [isSavingNotificationChoice, setIsSavingNotificationChoice] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [biometricType, setBiometricType] = useState<BiometricType | null>(null);
  const [isBiometricSubmitting, setIsBiometricSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    void Promise.all([
      isBiometricLoginEnabled(),
      getBiometricLoginType(),
      getBiometricLoginToken(),
    ]).then(([enabled, type, storedToken]) => {
      if (active) {
        setBiometricEnabled(enabled && Boolean(storedToken));
        setBiometricType(type);
      }
    }).catch(() => undefined);
    return () => { active = false; };
  }, []);

  async function handleSignIn() {
    if (!/^\S+@\S+\.\S+$/.test(emailid)) {
      setErrorMessage(t.authInvalidEmail);
      return;
    }
    if (pass.length < 8) {
      setErrorMessage(t.authPasswordTooShort);
      return;
    }

    setErrorMessage('');
    setIsSubmitting(true);
    try {
      const response = await login({ emailid: emailid.trim(), pass, role: 'user' });
      setToken(response.token);
      await updateBiometricLoginToken(response.token).catch(() => undefined);
      const preference = await getNotificationPreference(response.token).catch(() => null);
      if (preference) setNotificationsEnabled(preference.inAppEnabled);
      const osPermission = Platform.OS === 'web'
        ? null
        : await Notifications.getPermissionsAsync();
      if (preference?.inAppEnabled && osPermission?.granted) {
        await registerDevicePushToken(response.token).catch((error: unknown) => {
          console.warn('[Push] Device registration failed:', error);
        });
      }
      if (Platform.OS !== 'web' && osPermission && !osPermission.granted && osPermission.status === 'undetermined') {
        setShowNotificationPrompt(true);
      } else {
        router.replace('/(tabs)');
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : t.authSignInFailed);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function chooseNotifications(enable: boolean) {
    if (isSavingNotificationChoice) return;
    setIsSavingNotificationChoice(true);
    try {
      let enabled = enable;
      if (enable) {
        enabled = await requestDevicePushPermission();
      }
      if (enable && enabled && token) await registerDevicePushToken(token);
      if (!enable && token) {
        await updateNotificationPreference(token, false);
        setNotificationsEnabled(false);
        await unregisterDevicePushToken(token);
        setShowNotificationPrompt(false);
        router.replace('/(tabs)');
        return;
      }
      if (token) await updateNotificationPreference(token, enabled);
      setNotificationsEnabled(enabled);
      setShowNotificationPrompt(false);
      if (enable && !enabled) Alert.alert(t.notificationPermissionTitle, t.notificationPermissionDenied);
      router.replace('/(tabs)');
    } catch {
      Alert.alert(t.notificationPermissionTitle, t.notificationPermissionSyncError);
    } finally {
      setIsSavingNotificationChoice(false);
    }
  }

  async function handleBiometricSignIn() {
    if (isBiometricSubmitting) return;
    setErrorMessage('');
    setIsBiometricSubmitting(true);
    try {
      const prompt = biometricType === 'face'
        ? 'Use Face ID to sign in'
        : 'Use fingerprint to sign in';
      const storedToken = await authenticateBiometricLogin(prompt);
      if (!storedToken) {
        setErrorMessage(t.settingsBiometricAuthFailed);
        return;
      }
      await getMyProfile(storedToken);
      setToken(storedToken);
      const preference = await getNotificationPreference(storedToken).catch(() => null);
      if (preference) setNotificationsEnabled(preference.inAppEnabled);
      const osPermission = Platform.OS === 'web'
        ? null
        : await Notifications.getPermissionsAsync();
      if (preference?.inAppEnabled && osPermission?.granted) {
        await registerDevicePushToken(storedToken).catch((error: unknown) => {
          console.warn('[Push] Device registration failed:', error);
        });
      }
      router.replace('/(tabs)');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : t.authSignInFailed);
    } finally {
      setIsBiometricSubmitting(false);
    }
  }

  return (
    <SafeAreaView
      edges={['top', 'right', 'bottom', 'left']}
      style={{ flex: 1, backgroundColor: darkMode ? '#000000' : '#FAFAFA' }}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
      >
        <ScrollView
          contentContainerClassName="auth-page-content"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
        <Pressable className="auth-page-language" onPress={toggleLocale} accessibilityRole="button">
          <Text className="auth-page-language-text">{locale === 'en' ? t.switchToKhmer : t.switchToEnglish}</Text>
        </Pressable>
        <View className="auth-page-header">
          <Image
            accessibilityLabel={t.amtLogoLabel}
            source={require('../../../assets/images/AMT-splash.png')}
            resizeMode="contain"
            className="auth-page-logo"
          />
          <Text className="auth-page-name">{t.amtShortName}</Text>
        </View>

        <Text className="auth-page-title">{t.authWelcomeTitle}</Text>

        <View className="auth-page-form">
          <Text className="auth-page-label">{t.email}</Text>
          <TextInput
            autoCapitalize="none"
            autoComplete="email"
            className="auth-page-input"
            keyboardType="email-address"
            onChangeText={setEmailid}
            placeholder="Example@email.com"
            placeholderTextColor="#9CA3AF"
            value={emailid}
          />

          <Text className="auth-page-label auth-page-label-spaced">{t.authPassword}</Text>
          <View className="auth-page-password">
            <TextInput
              autoComplete="password"
              className="auth-page-input auth-page-password-input"
              onChangeText={setPass}
              placeholder={t.authPasswordPlaceholder}
              placeholderTextColor="#9CA3AF"
              secureTextEntry={!showPassword}
              value={pass}
            />
            <Pressable className="auth-page-eye" onPress={() => setShowPassword((value) => !value)}>
              <MaterialCommunityIcons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={19} color="#667085" />
            </Pressable>
          </View>

          <Text className="auth-page-forgot">{t.authForgotPassword}</Text>
          {errorMessage ? <Text className="auth-page-error">{errorMessage}</Text> : null}

          <Pressable
            className={`auth-page-button${isSubmitting ? ' auth-page-button-disabled' : ''}`}
            disabled={isSubmitting}
            onPress={() => void handleSignIn()}
          >
            <Text className="auth-page-button-text">{isSubmitting ? t.authSigningIn : t.signIn}</Text>
          </Pressable>
        </View>

        {biometricEnabled ? (
          <Pressable
            accessibilityRole="button"
            disabled={isBiometricSubmitting}
            className={`auth-page-google mt-3${isBiometricSubmitting ? ' auth-page-button-disabled' : ''}`}
            onPress={() => void handleBiometricSignIn()}
          >
            <MaterialCommunityIcons
              name={biometricType === 'face' ? 'face-recognition' : 'fingerprint'}
              size={20}
              color="#1769AA"
            />
            <Text className="auth-page-google-text">
              {isBiometricSubmitting ? t.authSigningIn : t.authBiometricLogin}
            </Text>
          </Pressable>
        ) : null}

        <View className="auth-page-divider">
          <View className="auth-page-divider-line" />
          <Text className="auth-page-divider-text">{t.authOrContinueWith}</Text>
          <View className="auth-page-divider-line" />
        </View>

        <Pressable className="auth-page-google" onPress={() => setErrorMessage(t.authGoogleUnavailable)}>
          <Text className="auth-page-google-g">G</Text>
          <Text className="auth-page-google-text">Google</Text>
        </Pressable>

        <View className="auth-page-link-row">
          <Text className="auth-page-link-copy">{t.authNoAccount} </Text>
          <Link className="auth-page-link" href="/(auth)/sign-up">{t.authCreateAccount}</Link>
        </View>

        <Text className="auth-page-footer">{t.authCopyright}</Text>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal animationType="fade" transparent visible={showNotificationPrompt} onRequestClose={() => undefined}>
        <View style={{ flex: 1, justifyContent: 'center', backgroundColor: 'rgba(15, 23, 42, 0.45)', padding: 24 }}>
          <View style={{ borderRadius: 24, backgroundColor: darkMode ? '#111827' : '#FFFFFF', padding: 22 }}>
            <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: darkMode ? '#1E3A5F' : '#EAF3FC', alignItems: 'center', justifyContent: 'center' }}>
              <MaterialCommunityIcons name="bell-ring-outline" size={25} color="#1769AA" />
            </View>
            <Text style={{ marginTop: 16, color: darkMode ? '#F9FAFB' : '#101828', fontSize: 19, fontFamily: 'JakartaSans-Bold' }}>{t.notificationPermissionTitle}</Text>
            <Text style={{ marginTop: 9, color: darkMode ? '#9CA3AF' : '#667085', fontSize: 16, lineHeight: 21, fontFamily: locale === 'kh' ? 'Komtumruy' : 'JakartaSans' }}>{t.notificationPermissionMessage}</Text>
            <Pressable
              accessibilityRole="button"
              disabled={isSavingNotificationChoice}
              onPress={() => void chooseNotifications(true)}
              style={{ marginTop: 20, height: 48, borderRadius: 14, backgroundColor: '#1769AA', alignItems: 'center', justifyContent: 'center', opacity: isSavingNotificationChoice ? 0.6 : 1 }}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 16, fontFamily: locale === 'kh' ? 'Komtumruy-Bold' : 'JakartaSans-Bold' }}>{t.notificationAllow}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={isSavingNotificationChoice}
              onPress={() => void chooseNotifications(false)}
              style={{ marginTop: 8, height: 44, alignItems: 'center', justifyContent: 'center' }}
            >
              <Text style={{ color: darkMode ? '#D1D5DB' : '#475467', fontSize: 16, fontFamily: locale === 'kh' ? 'Komtumruy-SemiBold' : 'JakartaSans-SemiBold' }}>{t.notificationNotNow}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
