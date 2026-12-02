import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { AndroidImportance } from 'expo-notifications';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { registerPushToken, unregisterPushToken } from '@/services/api';

const storedPushTokenKey = 'amt.expoPushToken';

async function configureAndroidNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;

  await Notifications.setNotificationChannelAsync('default', {
    name: 'default',
    importance: AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#1686D9',
  });
}

export async function requestDevicePushPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  await configureAndroidNotificationChannel();
  const permission = await Notifications.getPermissionsAsync();
  if (permission.granted) return true;
  if (!permission.canAskAgain) return false;

  const requestedPermission = await Notifications.requestPermissionsAsync();
  return requestedPermission.granted;
}

export async function registerDevicePushToken(authToken: string): Promise<void> {
  if (Platform.OS === 'web') return;

  const permission = await Notifications.getPermissionsAsync();
  if (!permission.granted) return;
  await configureAndroidNotificationChannel();

  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) throw new Error('Expo project ID is missing from app configuration');

  const pushToken = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  await registerPushToken(authToken, pushToken);
  await AsyncStorage.setItem(storedPushTokenKey, pushToken);
}

export async function unregisterDevicePushToken(authToken: string): Promise<void> {
  const pushToken = await AsyncStorage.getItem(storedPushTokenKey);
  if (!pushToken) return;

  await unregisterPushToken(authToken, pushToken);
  await AsyncStorage.removeItem(storedPushTokenKey);
}
