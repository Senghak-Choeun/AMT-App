import { useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import { Link } from 'expo-router';

import { login } from '@/services/api';
import { useAppStore } from '@/store/useAppStore';

const SignIn = () => {
  const setToken = useAppStore((state) => state.setToken);
  const [emailid, setEmailid] = useState('');
  const [pass, setPass] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSignIn() {
    setIsSubmitting(true);
    try {
      const response = await login({ emailid, pass, role: 'user' });
      setToken(response.token);
      Alert.alert('Signed in', `Welcome, ${response.user.name}`);
    } catch (error) {
      Alert.alert('Sign-in failed', error instanceof Error ? error.message : 'Please try again');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <View className="flex-1 gap-4 bg-background p-6 pt-16">
      <Text className="text-2xl font-bold text-slate-900">Log In</Text>
      <TextInput
        autoCapitalize="none"
        className="rounded-lg bg-white p-4 text-slate-900"
        keyboardType="email-address"
        onChangeText={setEmailid}
        placeholder="Email"
        value={emailid}
      />
      <TextInput
        className="rounded-lg bg-white p-4 text-slate-900"
        onChangeText={setPass}
        placeholder="Password"
        secureTextEntry
        value={pass}
      />
      <Pressable
        className="items-center rounded-lg bg-primary p-4"
        disabled={isSubmitting}
        onPress={() => void handleSignIn()}
      >
        <Text className="font-semibold text-white">
          {isSubmitting ? 'Signing in...' : 'Sign in'}
        </Text>
      </Pressable>
      <Link href="/(auth)/sign-up">Create Account</Link>
    </View>
  )
}

export default SignIn