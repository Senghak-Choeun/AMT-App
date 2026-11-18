import { useState } from 'react';
import { Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Link, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { register } from '@/services/api';

export default function SignUp() {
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
      setErrorMessage('សូមបំពេញព័ត៌មានទាំងអស់');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(emailid)) {
      setErrorMessage('សូមបញ្ចូលអ៊ីមែលឲ្យបានត្រឹមត្រូវ');
      return;
    }
    if (pass.length < 8) {
      setErrorMessage('ពាក្យសម្ងាត់ត្រូវមានយ៉ាងតិច ៨ តួអក្សរ');
      return;
    }
    if (pass !== confirm) {
      setErrorMessage('ពាក្យសម្ងាត់មិនដូចគ្នាទេ');
      return;
    }
    if (!/^\d+$/.test(mobile)) {
      setErrorMessage('សូមបញ្ចូលលេខទូរស័ព្ទជាលេខ');
      return;
    }

    setErrorMessage('');
    setIsSubmitting(true);
    try {
      await register({ name: name.trim(), emailid: emailid.trim(), pass, mobile: mobile.trim() });
      router.replace('/(auth)/sign-in');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'មិនអាចបង្កើតគណនីបានទេ');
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

        <Text className="auth-page-title">បង្កើតគណនី</Text>

        <View className="auth-page-form">
          <Text className="auth-page-label">ឈ្មោះពេញ</Text>
          <TextInput
            className="auth-page-input"
            onChangeText={setName}
            placeholder="ឈ្មោះពេញ"
            placeholderTextColor="#9CA3AF"
            value={name}
          />

          <Text className="auth-page-label auth-page-label-spaced">អ៊ីមែល</Text>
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

          <Text className="auth-page-label auth-page-label-spaced">លេខទូរស័ព្ទ</Text>
          <TextInput
            className="auth-page-input"
            keyboardType="phone-pad"
            onChangeText={setMobile}
            placeholder="012345678"
            placeholderTextColor="#9CA3AF"
            value={mobile}
          />

          <Text className="auth-page-label auth-page-label-spaced">ពាក្យសម្ងាត់</Text>
          <View className="auth-page-password">
            <TextInput
              autoComplete="new-password"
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

          <Text className="auth-page-label auth-page-label-spaced">ផ្ទៀងផ្ទាត់ពាក្យសម្ងាត់</Text>
          <TextInput
            autoComplete="new-password"
            className="auth-page-input"
            onChangeText={setConfirm}
            placeholder="At least 8 characters"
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
            <Text className="auth-page-button-text">{isSubmitting ? 'កំពុងបង្កើតគណនី...' : 'ចុះឈ្មោះ'}</Text>
          </Pressable>
        </View>

        <View className="auth-page-divider">
          <View className="auth-page-divider-line" />
          <Text className="auth-page-divider-text">ចុះឈ្មោះតាម</Text>
          <View className="auth-page-divider-line" />
        </View>

        <Pressable className="auth-page-google" onPress={() => setErrorMessage('Google sign-up មិនទាន់បានកំណត់ទេ')}>
          <Text className="auth-page-google-g">G</Text>
          <Text className="auth-page-google-text">Google</Text>
        </Pressable>

        <View className="auth-page-link-row">
          <Text className="auth-page-link-copy">តើអ្នកមានគណនីរួចហើយមែនទេ? </Text>
          <Link className="auth-page-link" href="/(auth)/sign-in">ចូលគណនី</Link>
        </View>

        <Text className="auth-page-footer">© 2026 រក្សាសិទ្ធិគ្រប់យ៉ាង</Text>
      </ScrollView>
    </SafeAreaView>
  );
}
