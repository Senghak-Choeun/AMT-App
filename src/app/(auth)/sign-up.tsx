import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Link, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { getNotificationPreference, login, register } from '@/services/api';
import { registerDevicePushToken, requestDevicePushPermission } from '@/services/pushNotifications';
import { getTranslations } from '@/i18n';
import { useAppStore } from '@/store/useAppStore';

export default function SignUp() {
  const locale = useAppStore((state) => state.locale);
  const darkMode = useAppStore((state) => state.darkMode);
  const toggleLocale = useAppStore((state) => state.toggleLocale);
  const setToken = useAppStore((state) => state.setToken);
  const setRegistrationProfile = useAppStore((state) => state.setRegistrationProfile);
  const t = getTranslations(locale);
  const [name, setName] = useState('');
  const [emailid, setEmailid] = useState('');
  const [mobile, setMobile] = useState('');
  const [pass, setPass] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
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
    if (!/^0\d{9,10}$/.test(mobile)) {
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
      const preference = await getNotificationPreference(session.token).catch(() => null);
      if (preference?.inAppEnabled) {
        try {
          if (await requestDevicePushPermission()) {
            await registerDevicePushToken(session.token);
          }
        } catch (error) {
          console.warn('[Push] Device registration failed:', error);
        }
      }
      router.replace('/(tabs)');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : t.authSignUpFailed);
    } finally {
      setIsSubmitting(false);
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
            maxLength={11}
            onChangeText={setMobile}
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
    </SafeAreaView>
  );
}
