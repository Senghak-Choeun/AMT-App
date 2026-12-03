import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Linking, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Sharing from 'expo-sharing';

import { SettingsRow } from '@/components/settings/SettingsRow';
import { getTranslations, type TranslationKey } from '@/i18n';
import { changePassword, downloadMyDocument, getMyDocuments, getMyProfile, getRegistrationProfile, submitMyIdentity, updateMyProfile, uploadMyDocument } from '@/services/api';
import type { MemberDocument, MemberProfile } from '@/services/service.dto';
import { useAppStore } from '@/store/useAppStore';
import { DatePickerField } from '@/components/DatePickerField';

const sectionCopy: Record<string, { title: TranslationKey; description: TranslationKey }> = {
  personal: { title: 'settingsPersonalInformation', description: 'settingsProfileDetails' },
  identity: { title: 'settingsIdentityVerification', description: 'settingsIdentityDescription' },
  academic: { title: 'settingsAcademicInformation', description: 'settingsAcademicDetails' },
  documents: { title: 'settingsOtherDocuments', description: 'settingsDocumentDetails' },
  'edit-profile': { title: 'settingsEditProfile', description: 'settingsProfileDetails' },
  'change-password': { title: 'settingsChangePassword', description: 'settingsChangePasswordDetails' },
  terms: { title: 'settingsTerms', description: 'settingsTermsDetails' },
};

type IdentityDocumentAsset = {
  uri: string;
  name: string;
  mimeType: string;
  size?: number;
};

export default function SettingsDetailScreen() {
  const { section } = useLocalSearchParams<{ section: string }>();
  const locale = useAppStore((state) => state.locale);
  const darkMode = useAppStore((state) => state.darkMode);
  const token = useAppStore((state) => state.token);
  const storedProfile = useAppStore((state) => state.profile);
  const registrationName = useAppStore((state) => state.registrationName);
  const registrationEmail = useAppStore((state) => state.registrationEmail);
  const registrationPhone = useAppStore((state) => state.registrationPhone);
  const setProfile = useAppStore((state) => state.setProfile);
  const setRegistrationProfileInStore = useAppStore((state) => state.setRegistrationProfile);
  const setCameraPermissionStatus = useAppStore((state) => state.setCameraPermissionStatus);
  const t = getTranslations(locale);
  const activeSection = typeof section === 'string' ? section : '';
  const content = sectionCopy[activeSection] ?? sectionCopy.personal;
  const [profileResult, setProfileResult] = useState<{ token: string; profile: MemberProfile | null } | null>(null);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [identityName, setIdentityName] = useState('');
  const [identityPhone, setIdentityPhone] = useState('');
  const [identityDateOfBirth, setIdentityDateOfBirth] = useState('');
  const [identityDateOfBirthAddress, setIdentityDateOfBirthAddress] = useState('');
  const [identityCurrentAddress, setIdentityCurrentAddress] = useState('');
  const [identityAssets, setIdentityAssets] = useState<IdentityDocumentAsset[]>([]);
  const [nameError, setNameError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [addressError, setAddressError] = useState('');
  const [dobError, setDobError] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [documents, setDocuments] = useState<MemberDocument[]>([]);
  const [documentsResultToken, setDocumentsResultToken] = useState<string | null>(null);
  const [documentError, setDocumentError] = useState('');
  const [downloadingDocumentId, setDownloadingDocumentId] = useState<string | null>(null);
  const [downloadedDocumentIds, setDownloadedDocumentIds] = useState<Set<string>>(() => new Set());
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let active = true;
    if (!token) return () => { active = false; };
    if (['personal', 'edit-profile', 'identity'].includes(activeSection)) {
      void getRegistrationProfile(token).then((result) => {
        if (active) setRegistrationProfileInStore(result.name, result.emailid, result.mobile);
        if (active) {
          setIdentityName((current) => current || result.name);
          setIdentityPhone((current) => current || result.mobile);
          setFullName((current) => current || result.name);
          setPhone((current) => current || result.mobile);
        }
      }).catch(() => undefined);
      void getMyProfile(token)
        .then((result) => {
          if (!active) return;
          setProfileResult({ token, profile: result });
          setProfile(result);
          if (result.full_name) setFullName(result.full_name);
          if (result.phone) setPhone(result.phone);
          setAddress(result.address ?? '');
          setDateOfBirth(normalizeDobForInput(result.date_of_birth));
          setProfileImage(result.profile_image);
          if (result.full_name) setIdentityName(result.full_name);
          if (result.phone) setIdentityPhone(result.phone);
          setIdentityDateOfBirth(normalizeDobForInput(result.date_of_birth));
          setIdentityDateOfBirthAddress(result.date_of_birth_address ?? '');
          setIdentityCurrentAddress(result.current_address ?? result.address ?? '');
        })
        .catch((error: unknown) => {
          if (!active) return;
          console.warn('[Settings] Failed to load member profile:', error);
          setProfileResult({ token, profile: null });
        });
    }
    if (activeSection === 'documents') {
      void getMyDocuments(token)
        .then((result) => {
          if (!active) return;
          setDocuments(result);
          setDocumentsResultToken(token);
          setDocumentError('');
        })
        .catch((error) => {
          if (!active) return;
          setDocumentsResultToken(token);
          setDocumentError(error instanceof Error ? error.message : t.settingsDocumentsLoadError);
        })
    }
    return () => { active = false; };
  }, [activeSection, setProfile, setRegistrationProfileInStore, t.settingsDocumentsLoadError, token]);

  function validateName(value: string) {
    if (!value) return t.settingsRequiredName;
    if (value.trim().length < 2) return t.settingsRequiredName;
    if (!/^[\p{L}\p{M} ]+$/u.test(value)) return t.settingsNameLettersOnly;
    return '';
  }

  function validatePhone(value: string) {
    if (!value) return '';
    if (!/^0[0-9]*$/.test(value)) return t.settingsPhoneStartZero;
    if (value.length !== 10 && value.length !== 11) return t.settingsPhoneExactLength;
    return '';
  }

  function validateAddress(value: string) {
    if (value.trim() && value.trim().length < 2) return t.settingsAddressRequired;
    if (value.length > 300) return t.settingsAddressMaxLength;
    return '';
  }

  function validateDob(value: string) {
    if (!value) return '';
    if (!/^(0[1-9]|[12][0-9]|3[01])-(0[1-9]|1[0-2])-[0-9]{4}$/.test(value)) {
      return t.settingsDobFormat;
    }
    const [day, month, year] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
      return t.settingsDobFormat;
    }
    const today = new Date();
    if (date > today) return t.settingsDobFuture;
    return '';
  }

  function updateName(value: string) {
    setFullName(value);
    setNameError(validateName(value));
  }

  function updatePhone(value: string) {
    if (/[^0-9]/.test(value)) {
      setPhone(value.replace(/[^0-9]/g, '').slice(0, 11));
      setPhoneError(t.settingsPhoneDigitsOnly);
      return;
    }
    const digits = value.replace(/[^0-9]/g, '').slice(0, 11);
    setPhone(digits);
    setPhoneError(validatePhone(digits));
  }

  function updateAddress(value: string) {
    setAddress(value);
    setAddressError(validateAddress(value));
  }

  function updateDob(value: string) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    const formatted = match ? `${match[3]}-${match[2]}-${match[1]}` : '';
    setDateOfBirth(formatted);
    setDobError(validateDob(formatted));
  }

  async function confirmPermission(source: 'camera' | 'library'): Promise<boolean> {
    return new Promise((resolve) => {
      Alert.alert(
        source === 'camera' ? t.settingsCameraPermissionTitle : t.settingsPhotoPermissionTitle,
        source === 'camera' ? t.settingsCameraPermissionMessage : t.settingsPhotoPermissionMessage,
        [
          { text: t.notificationNotNow, style: 'cancel', onPress: () => resolve(false) },
          { text: t.allow, onPress: () => resolve(true) },
        ],
      );
    });
  }

  async function requestMediaPermission(source: 'camera' | 'library') {
    if (source === 'camera') {
      const current = await ImagePicker.getCameraPermissionsAsync();
      if (current.granted) {
        setCameraPermissionStatus('granted');
        return current;
      }
      if (!current.canAskAgain) {
        Alert.alert(t.settingsPermissionDeniedTitle, t.settingsPermissionDeniedMessage, [
          { text: t.close, style: 'cancel' },
          { text: t.settingsOpenSettings, onPress: () => void Linking.openSettings() },
        ]);
        setCameraPermissionStatus('denied');
        return current;
      }
      if (!(await confirmPermission(source))) return null;
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      setCameraPermissionStatus(permission.granted ? 'granted' : 'denied');
      if (!permission.granted) {
        Alert.alert(t.settingsPermissionDeniedTitle, t.settingsPermissionDeniedMessage, [
          { text: t.close, style: 'cancel' },
          { text: t.settingsOpenSettings, onPress: () => void Linking.openSettings() },
        ]);
      }
      return permission;
    }

    const current = await ImagePicker.getMediaLibraryPermissionsAsync();
    if (current.granted) return current;
    if (!current.canAskAgain) {
      Alert.alert(t.settingsPermissionDeniedTitle, t.settingsPhotoPermissionDenied, [
        { text: t.close, style: 'cancel' },
        { text: t.settingsOpenSettings, onPress: () => void Linking.openSettings() },
      ]);
      return current;
    }
    if (!(await confirmPermission(source))) return null;
    const permission = current.granted ? current : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(t.settingsPermissionDeniedTitle, t.settingsPhotoPermissionDenied, [
        { text: t.close, style: 'cancel' },
        { text: t.settingsOpenSettings, onPress: () => void Linking.openSettings() },
      ]);
    }
    return permission;
  }

  async function pickProfileImage(selectedSource?: 'camera' | 'library') {
    const source = selectedSource ?? await new Promise<'camera' | 'library' | null>((resolve) => Alert.alert(
      t.settingsUploadProfile,
      undefined,
      [
        { text: locale === 'en' ? 'Take photo' : 'ថតរូប', onPress: () => resolve('camera') },
        { text: locale === 'en' ? 'Choose existing photo' : 'ជ្រើសរើសរូបថត', onPress: () => resolve('library') },
        { text: locale === 'en' ? 'Cancel' : 'បោះបង់', style: 'cancel', onPress: () => resolve(null) },
      ],
    ));
    if (!source) return;
    const permission = await requestMediaPermission(source);
    if (!permission?.granted) {
      setErrorMessage(t.settingsProfileImagePermission);
      return;
    }
    const options: ImagePicker.ImagePickerOptions = {
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
      base64: true,
    } as const;
    const result = source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      if (asset.base64) {
        setProfileImage(`data:${asset.mimeType ?? 'image/jpeg'};base64,${asset.base64}`);
      } else {
        setProfileImage(asset.uri);
      }
    }
  }

  async function pickIdentityDocument(selectedSource?: 'camera' | 'library') {
    const source = selectedSource ?? await new Promise<'camera' | 'library' | null>((resolve) => Alert.alert(
      t.settingsIdentityUpload,
      undefined,
      [
        { text: locale === 'en' ? 'Take photo' : 'ថតរូប', onPress: () => resolve('camera') },
        { text: locale === 'en' ? 'Choose existing photo' : 'ជ្រើសរើសរូបថត', onPress: () => resolve('library') },
        { text: locale === 'en' ? 'Cancel' : 'បោះបង់', style: 'cancel', onPress: () => resolve(null) },
      ],
    ));
    if (!source) return;
    if (source === 'camera') {
      const permission = await requestMediaPermission('camera');
      if (!permission?.granted) {
        setErrorMessage(t.settingsProfileImagePermission);
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.85,
      });
      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        if ((asset.fileSize ?? 0) > 5 * 1024 * 1024) {
          setErrorMessage(locale === 'en'
            ? 'Each document must be 5 MB or smaller.'
            : 'ឯកសារនីមួយៗត្រូវតូចជាង ឬស្មើ 5 MB។');
          return;
        }
        setIdentityAssets((current) => current.length >= 5 ? current : [...current, {
          uri: asset.uri,
          name: asset.fileName ?? `identity-document.${asset.mimeType?.split('/')[1] ?? 'jpg'}`,
          mimeType: asset.mimeType ?? 'image/jpeg',
          size: asset.fileSize,
        }]);
      }
      return;
    }

    const result = await DocumentPicker.getDocumentAsync({
      type: ['image/png', 'image/jpeg', 'application/pdf'],
      copyToCacheDirectory: true,
      multiple: true,
    });
    if (result.canceled || !result.assets.length) return;
    const availableSlots = 5 - identityAssets.length;
    if (availableSlots <= 0) {
      setErrorMessage(locale === 'en' ? 'You can submit up to 5 files.' : 'អ្នកអាចដាក់ស្នើបានដល់ទៅ 5 ឯកសារ។');
      return;
    }
    const accepted = result.assets.slice(0, availableSlots).filter((asset) => {
      if ((asset.size ?? 0) > 5 * 1024 * 1024) {
        setErrorMessage(locale === 'en'
          ? 'Each document must be 5 MB or smaller.'
          : 'ឯកសារនីមួយៗត្រូវតូចជាង ឬស្មើ 5 MB។');
        return false;
      }
      const lowerName = asset.name.toLowerCase();
      return ['image/png', 'image/jpeg', 'application/pdf'].includes(asset.mimeType ?? '')
        || lowerName.endsWith('.png') || lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg') || lowerName.endsWith('.pdf');
    });
    setIdentityAssets((current) => [
      ...current,
      ...accepted.map((asset) => {
        const lowerName = asset.name.toLowerCase();
        const mimeType = asset.mimeType
          ?? (lowerName.endsWith('.pdf')
            ? 'application/pdf'
            : lowerName.endsWith('.png')
              ? 'image/png'
              : 'image/jpeg');
        return { uri: asset.uri, name: asset.name, mimeType, size: asset.size };
      }),
    ]);
  }

  async function submitIdentity() {
    if (!token || !profile) return;
    if (!identityAssets.length) {
      setErrorMessage(t.settingsIdentityNeedDocument);
      return;
    }
    const effectiveName = identityName.trim() || registrationName || profile.full_name?.trim() || '';
    const effectivePhone = identityPhone.trim() || registrationPhone || profile.phone?.trim() || '';
    const nameError = validateName(effectiveName);
    const phoneError = validatePhone(effectivePhone);
    const dobError = validateDob(identityDateOfBirth);
    const birthAddressError = validateAddress(identityDateOfBirthAddress);
    const currentAddressError = validateAddress(identityCurrentAddress);
    if (nameError || phoneError || !identityDateOfBirth || dobError || !identityDateOfBirthAddress || birthAddressError || !identityCurrentAddress || currentAddressError) {
      setErrorMessage(t.settingsRequiredName);
      return;
    }
    setSaving(true);
    setErrorMessage('');
    try {
      const documents = [];
      for (const asset of identityAssets) {
        documents.push(await uploadMyDocument(token, {
          uri: asset.uri,
          name: asset.name,
          mimeType: asset.mimeType,
        }, 'Passport or National ID', 'id_document'));
      }
      const updated = await submitMyIdentity(token, {
        full_name: effectiveName,
        phone: effectivePhone,
        date_of_birth: identityDateOfBirth,
        date_of_birth_address: identityDateOfBirthAddress.trim(),
        current_address: identityCurrentAddress.trim(),
        member_document_id: documents[0].id,
        member_document_ids: documents.map((document) => document.id),
      });
      setProfile(updated);
      setProfileResult({ token, profile: updated });
      setIdentityAssets([]);
      setDocuments(await getMyDocuments(token));
      setDocumentsResultToken(token);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : t.settingsSaveError);
    } finally {
      setSaving(false);
    }
  }

  async function saveProfile() {
    if (!token) return;
    const nextFullName = fullName.trim() || (profile?.identity_status === 'verified' ? profile.full_name ?? '' : registrationName || profile?.full_name || '');
    const nextPhone = phone.trim() || (profile?.identity_status === 'verified' ? profile.phone ?? '' : registrationPhone || profile?.phone || '');
    const nextNameError = validateName(nextFullName);
    const nextPhoneError = validatePhone(nextPhone);
    const nextAddressError = validateAddress(address);
    const nextDobError = validateDob(dateOfBirth);
    setNameError(nextNameError);
    setPhoneError(nextPhoneError);
    setAddressError(nextAddressError);
    setDobError(nextDobError);
    if (nextNameError || nextPhoneError || nextAddressError || nextDobError) return;
    setErrorMessage('');
    setSaving(true);
    try {
      const updatedProfile = await updateMyProfile(token, {
        full_name: nextFullName || null,
        phone: nextPhone || null,
        address: address.trim() || null,
        date_of_birth: dateOfBirth.trim() || null,
        profile_image: profileImage,
      });
      setProfile(updatedProfile);
      router.back();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : t.settingsSaveError);
    } finally {
      setSaving(false);
    }
  }

  async function handleChangePassword() {
    if (!token) return;
    if (!currentPassword || newPassword.length < 8) {
      setPasswordError(t.authPasswordTooShort);
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError(t.authPasswordMismatch);
      return;
    }
    setPasswordError('');
    setPasswordSaving(true);
    try {
      await changePassword(token, { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      router.back();
    } catch (error) {
      setPasswordError(error instanceof Error ? error.message : t.settingsChangePasswordError);
    } finally {
      setPasswordSaving(false);
    }
  }

  async function handleDownload(document: MemberDocument) {
    if (!token) return;
    setDownloadingDocumentId(document.id);
    setDocumentError('');
    try {
      const filename = `${document.id}-${document.original_filename.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const file = new File(Paths.cache, filename);
      await file.write(await downloadMyDocument(token, document.id));
      setDownloadedDocumentIds((current) => new Set(current).add(document.id));
      try {
        await file.preview({ title: document.title, mimeType: document.content_type });
      } catch {
        if (!(await Sharing.isAvailableAsync())) {
          throw new Error(t.settingsDocumentPreviewError);
        }
        await Sharing.shareAsync(file.uri, {
          dialogTitle: document.title,
          mimeType: document.content_type,
        });
      }
    } catch (error) {
      setDocumentError(error instanceof Error ? error.message : t.settingsDocumentDownloadError);
    } finally {
      setDownloadingDocumentId(null);
    }
  }

  const hasLoadedProfile = Boolean(token && (storedProfile || profileResult?.token === token));
  const profile = storedProfile ?? (hasLoadedProfile ? profileResult?.profile ?? null : null);
  const hasRegistrationData = Boolean(registrationName || registrationEmail || registrationPhone);
  const isVerified = Boolean(profile?.is_verified || profile?.identity_status === 'verified');
  const loading = Boolean(
    token
    && ['personal', 'edit-profile', 'identity'].includes(activeSection)
    && !hasLoadedProfile
    && !hasRegistrationData,
  );
  const documentsLoading = Boolean(token && activeSection === 'documents' && documentsResultToken !== token);
  const pageBackground = darkMode ? '#000000' : '#F8FAFC';

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: pageBackground }}>
      <View className="flex-row items-center gap-3 px-5 pb-3 pt-3">
        <Pressable accessibilityRole="button" accessibilityLabel={t.close} onPress={() => router.back()} className="h-9 w-9 items-center justify-center rounded-full bg-white">
          <MaterialCommunityIcons name="arrow-left" size={20} color="#344054" />
        </Pressable>
        <Text className="font-khmer text-[18px] text-slate-900">{t[content.title]}</Text>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 28 }} keyboardShouldPersistTaps="handled">
        <Text className="mb-4 mt-2 font-khmer text-[16px] leading-5 text-slate-500">{t[content.description]}</Text>
        {loading ? <ActivityIndicator className="mt-8" color="#1769AA" /> : null}
        {activeSection === 'personal' && (profile || hasRegistrationData) ? (
          <View className="rounded-2xl bg-white px-3">
            <SettingsRow
              label={t.settingsName}
              icon="account-outline"
              trailing={<Text className="font-khmer text-[13px] text-slate-500">{isVerified ? (profile?.full_name || '—') : (registrationName || profile?.full_name || '—')}</Text>}
            />
            <View className="mx-3 border-t border-slate-100" />
            <SettingsRow label={t.settingsEmail} icon="email-outline" trailing={<Text className="font-jakarta text-[13px] text-slate-500">{profile?.email || registrationEmail || '—'}</Text>} />
            <View className="mx-3 border-t border-slate-100" />
            {isVerified && profile ? (
              <>
                <SettingsRow label={t.phone} icon="phone-outline" trailing={<Text className="font-jakarta text-[16px] text-slate-500">{profile.phone || '—'}</Text>} />
                <View className="mx-3 border-t border-slate-100" />
                <SettingsRow label={t.settingsDateOfBirth} icon="calendar-blank-outline" trailing={<Text className="font-jakarta text-[16px] text-slate-500">{profile.date_of_birth || '—'}</Text>} />
                <View className="mx-3 border-t border-slate-100" />
                <SettingsRow label={t.settingsBirthAddress} icon="map-marker-outline" trailing={<Text className="font-khmer text-[16px] text-slate-500">{profile.date_of_birth_address || '—'}</Text>} />
                <View className="mx-3 border-t border-slate-100" />
                <SettingsRow label={t.settingsCurrentAddress} icon="home-map-marker" trailing={<Text className="font-khmer text-[16px] text-slate-500">{profile.current_address || profile.address || '—'}</Text>} />
              </>
            ) : (
              <>
                <SettingsRow label={t.phone} icon="phone-outline" trailing={<Text className="font-jakarta text-[13px] text-slate-500">{registrationPhone || profile?.phone || '—'}</Text>} />
                <View className="mx-3 border-t border-slate-100" />
                <Text className="px-3 py-4 font-khmer text-[16px] text-slate-500">{t.settingsIdentityNotVerified}</Text>
              </>
            )}
          </View>
        ) : null}
        {activeSection === 'identity' && profile ? (
          <View className="gap-4 overflow-hidden rounded-3xl bg-white p-5 shadow-sm">
            <View className="mb-4 flex-row items-start gap-3 rounded-2xl border border-[#DCEAF6] bg-[#F5F9FD] p-4">
              <View className="h-11 w-11 items-center justify-center rounded-full bg-[#1769AA]/10">
                <MaterialCommunityIcons
                  name={profile.is_verified || profile.identity_status === 'verified' ? 'shield-check-outline' : profile.identity_status === 'pending' ? 'clock-outline' : 'shield-account-outline'}
                  size={24}
                  color={profile.identity_status === 'rejected' ? '#DC2626' : '#1769AA'}
                />
              </View>
              <View className="flex-1">
                <Text className="font-khmer text-[16px] font-semibold text-slate-900">{t.settingsIdentityVerification}</Text>
                <Text className="mt-1 font-khmer text-[16px] leading-5 text-slate-600">
                  {profile.is_verified || profile.identity_status === 'verified'
                    ? t.settingsIdentityVerified
                    : profile.identity_status === 'pending'
                      ? t.settingsIdentityPending
                      : profile.identity_status === 'rejected'
                        ? t.settingsIdentityRejected
                        : t.settingsIdentityDescription}
                </Text>
              </View>
            </View>
            {profile.identity_status !== 'verified' && profile.identity_status !== 'pending' ? (
              <>
                <ProfileInput label={t.settingsName} value={identityName || registrationName || profile.full_name || ''} onChangeText={setIdentityName} placeholder={t.settingsNamePlaceholder} />
                <ProfileInput label={t.phone} value={identityPhone || registrationPhone || profile.phone || ''} onChangeText={(value) => setIdentityPhone(value.replace(/[^0-9]/g, '').slice(0, 11))} keyboardType="phone-pad" placeholder={t.settingsPhonePlaceholder} />
                <ProfileInput label={t.settingsDateOfBirth} value={identityDateOfBirth} onChangeText={(value) => {
                  const digits = value.replace(/[^0-9]/g, '').slice(0, 8);
                  const formatted = digits.length > 4
                    ? `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4)}`
                    : digits.length > 2
                      ? `${digits.slice(0, 2)}-${digits.slice(2)}`
                      : digits;
                  setIdentityDateOfBirth(formatted);
                }} keyboardType="number-pad" placeholder={t.settingsDobPlaceholder} />
                <ProfileInput label={t.settingsBirthAddress} value={identityDateOfBirthAddress} onChangeText={setIdentityDateOfBirthAddress} placeholder={t.settingsBirthAddressPlaceholder} />
                <ProfileInput label={t.settingsCurrentAddress} value={identityCurrentAddress} onChangeText={setIdentityCurrentAddress} placeholder={t.settingsCurrentAddressPlaceholder} />
                <View className="gap-2">
                  {identityAssets.length ? (
                    <View className="gap-2">
                      {identityAssets.map((asset, index) => (
                        <View key={`${asset.uri}-${index}`} className="flex-row items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                          {asset.mimeType.startsWith('image/') ? (
                            <Image source={{ uri: asset.uri }} className="h-12 w-12 rounded-lg" resizeMode="cover" />
                          ) : (
                            <View className="h-12 w-12 items-center justify-center rounded-lg bg-red-50">
                              <MaterialCommunityIcons name="file-pdf-box" size={30} color="#DC2626" />
                            </View>
                          )}
                          <Text numberOfLines={1} className="flex-1 font-khmer text-[16px] text-slate-700">{asset.name}</Text>
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={t.close}
                            onPress={() => setIdentityAssets((current) => current.filter((_, currentIndex) => currentIndex !== index))}
                            className="h-8 w-8 items-center justify-center"
                          >
                            <MaterialCommunityIcons name="close-circle-outline" size={20} color="#64748B" />
                          </Pressable>
                        </View>
                      ))}
                    </View>
                  ) : (
                    <Text className="font-khmer text-[16px] text-slate-500">{t.settingsIdentityUpload}</Text>
                  )}
                  <View className="flex-row gap-2">
                    <Pressable onPress={() => void pickIdentityDocument('camera')} className="min-h-11 flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-[#EAF3FC] px-2"><MaterialCommunityIcons name="camera-outline" size={18} color="#1769AA" /><Text className="font-khmer text-[16px] text-[#1769AA]">{t.settingsTakePhoto}</Text></Pressable>
                    <Pressable onPress={() => void pickIdentityDocument('library')} className="min-h-11 flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-[#EAF3FC] px-2"><MaterialCommunityIcons name="image-multiple-outline" size={18} color="#1769AA" /><Text className="font-khmer text-[16px] text-[#1769AA]">{t.settingsChoosePhoto}</Text></Pressable>
                  </View>
                </View>
                {errorMessage ? <Text className="font-khmer text-[16px] text-red-600">{errorMessage}</Text> : null}
                <Pressable disabled={saving} onPress={() => void submitIdentity()} className={`h-11 items-center justify-center rounded-xl ${saving ? 'bg-slate-300' : 'bg-[#1186C9]'}`}>
                  <Text className="font-khmer text-[16px] text-white">{saving ? t.loading : t.settingsIdentitySubmit}</Text>
                </Pressable>
              </>
            ) : null}
          </View>
        ) : null}
        {activeSection === 'personal' && profile ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/(tabs)/settings/[section]', params: { section: 'identity' } })}
            className="mt-4 flex-row items-center rounded-2xl border border-[#DCEAF6] bg-white px-4 py-4"
          >
            <View className="h-11 w-11 items-center justify-center rounded-full bg-[#EAF3FC]">
              <MaterialCommunityIcons name="card-account-details-outline" size={22} color="#1769AA" />
            </View>
            <View className="ml-3 flex-1">
              <Text className="font-khmer text-[16px] text-slate-800">{t.settingsIdentityVerification}</Text>
              <Text className="mt-1 font-khmer text-[16px] text-slate-500">
                {profile.is_verified || profile.identity_status === 'verified'
                  ? t.settingsIdentityVerified
                  : profile.identity_status === 'pending'
                    ? t.settingsIdentityPending
                    : profile.identity_status === 'rejected'
                      ? t.settingsIdentityRejected
                      : t.settingsIdentityNotVerified}
              </Text>
            </View>
            <View className="ml-2 h-8 w-8 items-center justify-center">
              <MaterialCommunityIcons name="chevron-right" size={20} color="#98A2B3" />
            </View>
          </Pressable>
        ) : null}
        {activeSection === 'edit-profile' && !loading ? (
          <View className="gap-4 rounded-2xl bg-white p-4">
            <>
              <View className="items-center">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.settingsProfileImage}
                  onPress={() => void pickProfileImage('library')}
                  className="h-[96px] w-[96px] items-center justify-center overflow-hidden rounded-full border-2 border-[#C5D0DC] bg-[#EAF3FC]"
                >
                  {profileImage ? (
                    <Image source={{ uri: profileImage }} className="h-full w-full" resizeMode="cover" />
                  ) : (
                    <MaterialCommunityIcons name="account-outline" size={42} color="#1769AA" />
                  )}
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void pickProfileImage()}
                  className="mt-3 min-h-10 items-center justify-center rounded-xl bg-[#EAF3FC] px-4"
                >
                  <Text className="font-khmer text-[16px] text-[#1769AA]">{t.settingsChangeProfilePhoto}</Text>
                </Pressable>
              </View>
              <ProfileInput label={t.settingsName} value={fullName || registrationName || profile?.full_name || ''} onChangeText={updateName} placeholder={t.settingsNamePlaceholder} error={nameError} />
              <ProfileInput label={t.phone} value={phone || registrationPhone || profile?.phone || ''} onChangeText={updatePhone} keyboardType="phone-pad" placeholder={t.settingsPhonePlaceholder} error={phoneError} />
              <ProfileInput label={t.settingsAddress} value={address} onChangeText={updateAddress} placeholder={t.settingsCurrentAddressPlaceholder} error={addressError} />
              <DatePickerField label={t.settingsDateOfBirth} value={dateOfBirthForPicker(dateOfBirth)} onChange={updateDob} placeholder={t.settingsDobPlaceholder} error={dobError} />
              {errorMessage ? <Text className="font-khmer text-[16px] text-red-600">{errorMessage}</Text> : null}
              <Pressable
                disabled={saving || Boolean(nameError || phoneError || addressError || dobError)}
                onPress={() => void saveProfile()}
                className={`h-11 items-center justify-center rounded-xl ${saving || nameError || phoneError || addressError || dobError ? 'bg-slate-300' : 'bg-[#1186C9]'}`}
              >
                <Text className="font-khmer text-[16px] text-white">{saving ? t.loading : t.settingsSave}</Text>
              </Pressable>
            </>
          </View>
        ) : null}
        {activeSection === 'academic' ? <EmptyState text={t.settingsEmptyAcademic} /> : null}
        {activeSection === 'documents' ? (
          documentsLoading ? <ActivityIndicator className="mt-8" color="#1769AA" /> : (
            <View className="gap-3">
              {documentError ? <Text className="rounded-2xl bg-white p-4 font-khmer text-[16px] text-red-600">{documentError}</Text> : null}
              {documents.length ? documents.map((document) => (
                <View key={document.id} className="rounded-2xl bg-white p-4">
                  <View className="flex-row items-start gap-3">
                    <MaterialCommunityIcons name="file-document-outline" size={23} color="#1769AA" />
                    <View className="flex-1">
                      <Text className="font-khmer text-[16px] text-slate-800">{document.title}</Text>
                      <Text className="mt-1 font-jakarta text-[16px] text-slate-500">{document.original_filename}</Text>
                      {downloadedDocumentIds.has(document.id) ? (
                        <View className="mt-1 flex-row items-center gap-1">
                          <MaterialCommunityIcons name="check-circle" size={13} color="#12A150" />
                          <Text className="font-khmer text-[16px] text-green-700">{t.settingsDocumentDownloaded}</Text>
                        </View>
                      ) : null}
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={downloadedDocumentIds.has(document.id) ? t.settingsDocumentDownloaded : t.settingsDownloadDocument}
                      disabled={downloadingDocumentId === document.id}
                      onPress={() => void handleDownload(document)}
                      className="h-9 w-9 items-center justify-center rounded-full bg-[#EAF3FC]"
                    >
                      {downloadingDocumentId === document.id
                        ? <ActivityIndicator size="small" color="#1769AA" />
                        : downloadedDocumentIds.has(document.id)
                          ? <MaterialCommunityIcons name="check-circle" size={20} color="#12A150" />
                          : <MaterialCommunityIcons name="download-outline" size={19} color="#1769AA" />}
                    </Pressable>
                  </View>
                </View>
              )) : <EmptyState text={t.settingsEmptyDocuments} />}
            </View>
          )
        ) : null}
        {activeSection === 'change-password' ? (
          <View className="gap-4 rounded-2xl bg-white p-4">
            <PasswordInput label={t.settingsCurrentPassword} value={currentPassword} onChangeText={setCurrentPassword} />
            <PasswordInput
              label={t.settingsNewPassword}
              value={newPassword}
              onChangeText={(value) => {
                setNewPassword(value);
                setPasswordError(value && value.length < 8 ? t.authPasswordTooShort : '');
              }}
            />
            <PasswordInput
              label={t.settingsConfirmPassword}
              value={confirmPassword}
              onChangeText={(value) => {
                setConfirmPassword(value);
                setPasswordError(value && value !== newPassword ? t.authPasswordMismatch : '');
              }}
            />
            {passwordError ? <Text className="font-khmer text-[16px] text-red-600">{passwordError}</Text> : null}
            <Pressable
              disabled={passwordSaving}
              onPress={() => void handleChangePassword()}
              className="h-11 items-center justify-center rounded-xl bg-[#1186C9]"
            >
              <Text className="font-khmer text-[16px] text-white">
                {passwordSaving ? t.loading : t.settingsChangePassword}
              </Text>
            </Pressable>
          </View>
        ) : null}
        {activeSection === 'terms' ? (
          <View className="rounded-2xl bg-white p-4">
            <Text className="font-khmer text-[16px] leading-6 text-slate-600">{t.settingsTermsBody}</Text>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function ProfileInput({
  label,
  value,
  onChangeText,
  keyboardType,
  placeholder,
  error,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  keyboardType?: 'default' | 'phone-pad' | 'number-pad';
  placeholder?: string;
  error?: string;
}) {
  const darkMode = useAppStore((state) => state.darkMode);

  return (
    <View>
      <Text className="mb-1 font-khmer text-[16px] text-slate-600">{label}</Text>
      <TextInput className={`h-11 rounded-lg border border-slate-200 px-3 font-khmer text-[16px] text-slate-800 ${darkMode ? 'bg-[#111827]' : 'bg-[#F8FAFC]'}`} value={value} onChangeText={onChangeText} keyboardType={keyboardType} placeholder={placeholder} />
      {error ? <Text className="mt-1 font-khmer text-[16px] text-red-600">{error}</Text> : null}
    </View>
  );
}

function PasswordInput({
  label,
  value,
  onChangeText,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
}) {
  const darkMode = useAppStore((state) => state.darkMode);

  return (
    <View>
      <Text className="mb-1 font-khmer text-[16px] text-slate-600">{label}</Text>
      <TextInput
        secureTextEntry
        autoCapitalize="none"
        className={`h-11 rounded-lg border border-slate-200 px-3 font-khmer text-[16px] text-slate-800 ${darkMode ? 'bg-[#111827]' : 'bg-[#F8FAFC]'}`}
        value={value}
        onChangeText={onChangeText}
      />
    </View>
  );
}

function normalizeDobForInput(value: string | null) {
  if (!value) return '';
  const isoMatch = /^([0-9]{4})-([0-9]{2})-([0-9]{2})/.exec(value);
  return isoMatch ? `${isoMatch[3]}-${isoMatch[2]}-${isoMatch[1]}` : value;
}

function dateOfBirthForPicker(value: string) {
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(value);
  return match ? `${match[3]}-${match[2]}-${match[1]}` : '';
}

function EmptyState({ text }: { text: string }) {
  return <View className="rounded-2xl bg-white p-4"><Text className="font-khmer text-[16px] leading-5 text-slate-600">{text}</Text></View>;
}
