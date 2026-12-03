import { useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Link, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { getNotificationPreference, login, register, updateNotificationPreference } from '@/services/api';
import { registerDevicePushToken, requestDevicePushPermission } from '@/services/pushNotifications';
import { getTranslations } from '@/i18n';
import { useAppStore } from '@/store/useAppStore';

export default function SignUp() {
  const locale = useAppStore((state) => state.locale);
  const darkMode = useAppStore((state) => state.darkMode);
  const toggleLocale = useAppStore((state) => state.toggleLocale);
  const setToken = useAppStore((state) => state.setToken);
  const setRegistrationProfile = useAppStore((state) => state.setRegistrationProfile);
  const setNotificationsEnabled = useAppStore((state) => state.setNotificationsEnabled);
  const t = getTranslations(locale);
  const [name, setName] = useState('');
  const [emailid, setEmailid] = useState('');
  const [mobile, setMobile] = useState('');
  const [pass, setPass] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showNotificationPrompt, setShowNotificationPrompt] = useState(false);
  const [isSavingNotificationChoice, setIsSavingNotificationChoice] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  async function handleSignUp() {
    if (!name.trim() || !emailid.trim() || !mobile.trim()) {
      setErrorMessage(t.authRequiredFields);
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(emailid)) {
      setErrorMessage(t.authInvalidEmail);
      return;
    }
    if (pass.length < 8) {
      setErrorMessage(t.authPasswordTooShort);
      return;
    }
    if (pass !== confirm) {
      setErrorMessage(t.authPasswordMismatch);
      return;
    }
    if (!/^\d{9,10}$/.test(mobile)) {
      setErrorMessage(t.authInvalidPhone);
      return;
    }

    setErrorMessage('');
    setIsSubmitting(true);
    try {
      const registration = await register({
        name: name.trim(),
        emailid: emailid.trim(),
        pass,
        mobile: mobile.trim(),
      });
      const session = await login({ emailid: registration.user.emailid, pass, role: 'user' });
      setToken(session.token);
      setRegistrationProfile(registration.user.name, registration.user.emailid, registration.user.mobile);
      const preference = await getNotificationPreference(session.token).catch((error: unknown) => {
        console.warn('[Push] Failed to load notification preference:', error);
        return null;
      });
      if (preference) setNotificationsEnabled(preference.inAppEnabled);
      setShowNotificationPrompt(true);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : t.authSignUpFailed);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function chooseNotifications(enable: boolean) {
    if (isSavingNotificationChoice) return;
    setIsSavingNotificationChoice(true);
    try {
      let enabled = enable;
      if (enable) enabled = await requestDevicePushPermission();
      if (enable && enabled) {
        try {
          await registerDevicePushToken(useAppStore.getState().token ?? '');
        } catch (error) {
          console.warn('[Push] Device registration failed:', error);
        }
      }
      const authToken = useAppStore.getState().token;
      if (authToken) await updateNotificationPreference(authToken, enabled);
      setNotificationsEnabled(enabled);
      setShowNotificationPrompt(false);
      if (enable && !enabled) Alert.alert(t.notificationPermissionTitle, t.notificationPermissionDenied);
      router.replace('/(tabs)');
    } catch (error) {
      console.warn('[Push] Failed to save notification choice:', error);
      Alert.alert(t.notificationPermissionTitle, t.notificationPermissionSyncError);
    } finally {
      setIsSavingNotificationChoice(false);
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

        <Text className="auth-page-title">{t.authCreateAccount}</Text>

        <View className="auth-page-form">
          <Text className="auth-page-label">{t.authFullName}</Text>
          <TextInput
            className="auth-page-input"
            onChangeText={setName}
            placeholder={t.authFullName}
            placeholderTextColor="#9CA3AF"
            value={name}
          />

          <Text className="auth-page-label auth-page-label-spaced">{t.email}</Text>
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

          <Text className="auth-page-label auth-page-label-spaced">{t.authPhoneNumber}</Text>
          <TextInput
            className="auth-page-input"
            keyboardType="phone-pad"
            maxLength={10}
            onChangeText={(value) => setMobile(value.replace(/[^0-9]/g, '').slice(0, 10))}
            placeholder="012345678"
            placeholderTextColor="#9CA3AF"
            value={mobile}
          />

          <Text className="auth-page-label auth-page-label-spaced">{t.authPassword}</Text>
          <View className="auth-page-password">
            <TextInput
              autoComplete="new-password"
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

          <Text className="auth-page-label auth-page-label-spaced">{t.authConfirmPassword}</Text>
          <TextInput
            autoComplete="new-password"
            className="auth-page-input"
            onChangeText={setConfirm}
            placeholder={t.authPasswordPlaceholder}
            placeholderTextColor="#9CA3AF"
            secureTextEntry={!showPassword}
            value={confirm}
          />

          {errorMessage ? <Text className="auth-page-error">{errorMessage}</Text> : null}
          <Pressable
            className={`auth-page-button${isSubmitting ? ' auth-page-button-disabled' : ''}`}
            disabled={isSubmitting}
            onPress={() => void handleSignUp()}
          >
            <Text className="auth-page-button-text">{isSubmitting ? t.authSigningUp : t.authCreateAccount}</Text>
          </Pressable>
        </View>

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
          <Text className="auth-page-link-copy">{t.authHaveAccount} </Text>
          <Link className="auth-page-link" href="/(auth)/sign-in">{t.signIn}</Link>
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
            <Pressable accessibilityRole="button" disabled={isSavingNotificationChoice} onPress={() => void chooseNotifications(true)} style={{ marginTop: 20, height: 48, borderRadius: 14, backgroundColor: '#1769AA', alignItems: 'center', justifyContent: 'center', opacity: isSavingNotificationChoice ? 0.6 : 1 }}>
              <Text style={{ color: '#FFFFFF', fontSize: 16, fontFamily: locale === 'kh' ? 'Komtumruy-Bold' : 'JakartaSans-Bold' }}>{t.notificationAllow}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" disabled={isSavingNotificationChoice} onPress={() => void chooseNotifications(false)} style={{ marginTop: 8, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: darkMode ? '#D1D5DB' : '#475467', fontSize: 16, fontFamily: locale === 'kh' ? 'Komtumruy-SemiBold' : 'JakartaSans-SemiBold' }}>{t.notificationNotNow}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
