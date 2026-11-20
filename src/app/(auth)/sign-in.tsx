import { useState } from 'react';
import { Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Link, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { login } from '@/services/api';
import { getTranslations } from '@/i18n';
import { useAppStore } from '@/store/useAppStore';

export default function SignIn() {
  const locale = useAppStore((state) => state.locale);
  const toggleLocale = useAppStore((state) => state.toggleLocale);
  const t = getTranslations(locale);
  const setToken = useAppStore((state) => state.setToken);
  const [emailid, setEmailid] = useState('');
  const [pass, setPass] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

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
      router.replace('/(tabs)');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : t.authSignInFailed);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#FAFAFA' }}>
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
    </SafeAreaView>
  );
}
