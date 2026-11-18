import { useState } from 'react';
import { Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Link, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { login } from '@/services/api';
import { useAppStore } from '@/store/useAppStore';

export default function SignIn() {
  const setToken = useAppStore((state) => state.setToken);
  const [emailid, setEmailid] = useState('');
  const [pass, setPass] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  async function handleSignIn() {
    if (!/^\S+@\S+\.\S+$/.test(emailid)) {
      setErrorMessage('សូមបញ្ចូលអ៊ីមែលឲ្យបានត្រឹមត្រូវ');
      return;
    }
    if (pass.length < 8) {
      setErrorMessage('ពាក្យសម្ងាត់ត្រូវមានយ៉ាងតិច ៨ តួអក្សរ');
      return;
    }

    setErrorMessage('');
    setIsSubmitting(true);
    try {
      const response = await login({ emailid: emailid.trim(), pass, role: 'user' });
      setToken(response.token);
      router.replace('/(tabs)');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'មិនអាចចូលគណនីបានទេ');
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
        <View className="auth-page-header">
          <Image
            accessibilityLabel="AMT logo"
            source={require('../../../assets/images/AMT-splash.png')}
            resizeMode="contain"
            className="auth-page-logo"
          />
          <Text className="auth-page-name">អ.ម.ត</Text>
        </View>

        <Text className="auth-page-title">ស្វាគមន៍មកកាន់ AMT Super App</Text>

        <View className="auth-page-form">
          <Text className="auth-page-label">អ៊ីមែល</Text>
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

          <Text className="auth-page-label auth-page-label-spaced">ពាក្យសម្ងាត់</Text>
          <View className="auth-page-password">
            <TextInput
              autoComplete="password"
              className="auth-page-input auth-page-password-input"
              onChangeText={setPass}
              placeholder="At least 8 characters"
              placeholderTextColor="#9CA3AF"
              secureTextEntry={!showPassword}
              value={pass}
            />
            <Pressable className="auth-page-eye" onPress={() => setShowPassword((value) => !value)}>
              <MaterialCommunityIcons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={19} color="#667085" />
            </Pressable>
          </View>

          <Text className="auth-page-forgot">ភ្លេចពាក្យសម្ងាត់?</Text>
          {errorMessage ? <Text className="auth-page-error">{errorMessage}</Text> : null}

          <Pressable
            className={`auth-page-button${isSubmitting ? ' auth-page-button-disabled' : ''}`}
            disabled={isSubmitting}
            onPress={() => void handleSignIn()}
          >
            <Text className="auth-page-button-text">{isSubmitting ? 'កំពុងចូលគណនី...' : 'ចូលគណនី'}</Text>
          </Pressable>
        </View>

        <View className="auth-page-divider">
          <View className="auth-page-divider-line" />
          <Text className="auth-page-divider-text">ចុះឈ្មោះតាម</Text>
          <View className="auth-page-divider-line" />
        </View>

        <Pressable className="auth-page-google" onPress={() => setErrorMessage('Google sign-in មិនទាន់បានកំណត់ទេ')}>
          <Text className="auth-page-google-g">G</Text>
          <Text className="auth-page-google-text">Google</Text>
        </Pressable>

        <View className="auth-page-link-row">
          <Text className="auth-page-link-copy">តើអ្នកពុំមានគណនីមែនទេ? </Text>
          <Link className="auth-page-link" href="/(auth)/sign-up">បង្កើតគណនី</Link>
        </View>

        <Text className="auth-page-footer">© 2026 រក្សាសិទ្ធិគ្រប់យ៉ាង</Text>
      </ScrollView>
    </SafeAreaView>
  );
}
