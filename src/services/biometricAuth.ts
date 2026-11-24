import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export type BiometricType = 'fingerprint' | 'face';

const ENABLED_KEY = 'amt.biometricLoginEnabled';
const TYPE_KEY = 'amt.biometricLoginType';
const TOKEN_KEY = 'amt.biometricLoginToken';
const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

export type BiometricAvailability = {
  compatible: boolean;
  types: BiometricType[];
  reason: 'available' | 'hardware_missing' | 'not_enrolled' | 'unsupported';
};

export async function getBiometricAvailability(): Promise<BiometricAvailability> {
  if (isExpoGo) {
    if (Platform.OS === 'ios') {
      return { compatible: true, types: ['face'], reason: 'available' };
    }
  }

  if (!await LocalAuthentication.hasHardwareAsync()) {
    return { compatible: false, types: [], reason: 'hardware_missing' };
  }
  if (!await LocalAuthentication.isEnrolledAsync()) {
    return { compatible: false, types: [], reason: 'not_enrolled' };
  }

  const supported = await LocalAuthentication.supportedAuthenticationTypesAsync();
  const types: BiometricType[] = [];
  if (supported.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) types.push('fingerprint');
  if (supported.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) types.push('face');

  return {
    compatible: types.length > 0,
    types,
    reason: types.length > 0 ? 'available' : 'unsupported',
  };
}

export async function isBiometricLoginEnabled(): Promise<boolean> {
  return await AsyncStorage.getItem(ENABLED_KEY) === 'true';
}

export async function getBiometricLoginType(): Promise<BiometricType | null> {
  const type = await AsyncStorage.getItem(TYPE_KEY);
  return type === 'fingerprint' || type === 'face' ? type : null;
}

export async function getBiometricLoginToken(): Promise<string | null> {
  if (!await isBiometricLoginEnabled()) return null;
  return SecureStore.getItemAsync(TOKEN_KEY, { requireAuthentication: !isExpoGo });
}

export type BiometricEnableResult = {
  success: boolean;
  error?: 'hardware_missing' | 'not_enrolled' | 'unsupported' | 'cancelled' | 'authentication_failed' | 'storage_failed';
};

export async function enableBiometricLogin(token: string, type: BiometricType): Promise<BiometricEnableResult> {
  if (!isExpoGo) {
    const availability = await getBiometricAvailability();
    if (!availability.compatible) return { success: false, error: availability.reason === 'available' ? 'unsupported' : availability.reason };
    if (!availability.types.includes(type)) return { success: false, error: 'unsupported' };
  }

  let result: LocalAuthentication.LocalAuthenticationResult;
  try {
    result = await LocalAuthentication.authenticateAsync({
      promptMessage: type === 'face' ? 'Use Face ID to enable login' : 'Use fingerprint to enable login',
      cancelLabel: 'Cancel',
      disableDeviceFallback: isExpoGo ? false : true,
    });
  } catch {
    return { success: false, error: 'authentication_failed' };
  }
  if (!result.success) {
    return { success: false, error: result.error === 'user_cancel' || result.error === 'system_cancel' ? 'cancelled' : 'authentication_failed' };
  }

  try {
    await SecureStore.setItemAsync(TOKEN_KEY, token, { requireAuthentication: !isExpoGo });
    await AsyncStorage.setItem(ENABLED_KEY, 'true');
    await AsyncStorage.setItem(TYPE_KEY, type);
    return { success: true };
  } catch {
    await disableBiometricLogin();
    return { success: false, error: 'storage_failed' };
  }
}

export async function updateBiometricLoginToken(token: string): Promise<void> {
  if (await isBiometricLoginEnabled()) {
    await SecureStore.setItemAsync(TOKEN_KEY, token, { requireAuthentication: !isExpoGo });
  }
}

export async function disableBiometricLogin(): Promise<void> {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
  await AsyncStorage.multiRemove([ENABLED_KEY, TYPE_KEY]);
}

export async function authenticateBiometricLogin(promptMessage: string): Promise<string | null> {
  if (!await isBiometricLoginEnabled()) return null;

  const result = await LocalAuthentication.authenticateAsync({
    promptMessage,
    cancelLabel: 'Cancel',
    disableDeviceFallback: isExpoGo ? false : true,
  });
  if (!result.success) return null;

  return SecureStore.getItemAsync(TOKEN_KEY, { requireAuthentication: !isExpoGo });
}
